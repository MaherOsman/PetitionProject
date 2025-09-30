#!/usr/bin/env python3
import os
import json
import glob
import requests
import hashlib
from pathlib import Path

class DocSyncer:
    def __init__(self):
        self.token = os.getenv('DISCORD_TOKEN')
        
        # Better error handling for channel mapping
        mapping_str = os.getenv('DISCORD_CHANNEL_MAP', '{}')
        print(f"Raw channel mapping: {mapping_str[:100]}...")
        
        try:
            self.channel_mapping = json.loads(mapping_str)
            print(f"Parsed {len(self.channel_mapping)} channel mappings")
        except json.JSONDecodeError as e:
            print(f"Error parsing DISCORD_CHANNEL_MAP: {e}")
            print(f"Raw content: {mapping_str}")
            raise ValueError(f"DISCORD_CHANNEL_MAP is not valid JSON: {e}")
        
        self.repository = os.getenv('GITHUB_REPOSITORY')
        self.commit_sha = os.getenv('GITHUB_SHA', '')[:7]
        
        if not self.token:
            raise ValueError("DISCORD_TOKEN environment variable is required")
        
        if not self.channel_mapping:
            raise ValueError("DISCORD_CHANNEL_MAP is empty or not provided")
        
        # Discord API headers
        self.headers = {
            'Authorization': f'Bot {self.token}',
            'Content-Type': 'application/json'
        }
        
    def find_markdown_files(self):
        """Find all markdown files in the repository"""
        patterns = [
            '02-docs/**/*.md',
            '02-docs/*.md'
        ]
        
        markdown_files = []
        for pattern in patterns:
            files = glob.glob(pattern, recursive=True)
            markdown_files.extend(files)
        
        # Remove duplicates and sort
        markdown_files = list(set(markdown_files))
        markdown_files.sort()
        
        print(f"Found {len(markdown_files)} markdown files:")
        for file in markdown_files:
            print(f"  - {file}")
            # Show which channel it would map to
            channel_id = self.get_channel_for_file(file)
            if channel_id:
                print(f"    → Channel: {channel_id}")
            else:
                print(f"    → No channel mapping found")
        
        return markdown_files
    
    def get_channel_for_file(self, filepath):
        """Determine which Discord channel to use for a given file"""
        filename = Path(filepath).name  # Get full filename with extension
        
        # Check exact filename matches first (including .md extension)
        if filename in self.channel_mapping:
            return self.channel_mapping[filename]
        
        # Check without extension
        filename_stem = Path(filepath).stem
        if filename_stem in self.channel_mapping:
            return self.channel_mapping[filename_stem]
        
        # Check for partial matches or patterns (for any files not in your numbered docs)
        for key, channel_id in self.channel_mapping.items():
            # Remove .md from mapping key for comparison
            mapping_key = key.replace('.md', '').lower()
            if mapping_key in filename.lower() or filename_stem.lower().startswith(mapping_key):
                return channel_id
        
        # Default channel (you can specify this in your mapping as 'default')
        return self.channel_mapping.get('default', None)
    
    def split_content_intelligently(self, content, max_length=1800):
        """Split content into chunks at logical breaks (paragraphs, headers)"""
        lines = content.split('\n')
        chunks = []
        current_chunk = []
        current_length = 0
        
        for line in lines:
            line_length = len(line) + 1  # +1 for newline
            
            # If adding this line would exceed limit, start new chunk
            if current_length + line_length > max_length and current_chunk:
                chunks.append('\n'.join(current_chunk))
                current_chunk = [line]
                current_length = line_length
            else:
                current_chunk.append(line)
                current_length += line_length
        
        # Add remaining content
        if current_chunk:
            chunks.append('\n'.join(current_chunk))
        
        return chunks
    
    def process_markdown_content(self, content, filepath):
        """Process markdown content and split into chunks if needed"""
        # Split content into manageable chunks
        chunks = self.split_content_intelligently(content, max_length=1800)
        return chunks
    

    
    def test_discord_connection(self):
        """Test if Discord token is valid"""
        url = "https://discord.com/api/v10/users/@me"
        try:
            response = requests.get(url, headers=self.headers, timeout=5)
            response.raise_for_status()
            user_data = response.json()
            print(f"✅ Connected to Discord as {user_data.get('username', 'Unknown')}")
            self.bot_user_id = user_data.get('id')
            return True
        except requests.exceptions.RequestException as e:
            print(f"❌ Failed to connect to Discord: {e}")
            return False
    
    def send_to_discord(self, channel_id, filepath, content):
        """Send content to Discord channel using HTTP API, splitting if necessary"""
        # Check if content has changed
        if not self.has_content_changed(channel_id, content):
            print(f"⏭️  No changes detected for {filepath}, skipping")
            return True
        
        print(f"  🔄 Changes detected for {filepath}, updating...")
        
        # Delete old bot messages first
        if hasattr(self, 'bot_user_id') and self.bot_user_id:
            self.delete_bot_messages(channel_id, self.bot_user_id)
        
        url = f"https://discord.com/api/v10/channels/{channel_id}/messages"
        
        # Process content and split into chunks
        content_chunks = self.process_markdown_content(content, filepath)
        total_chunks = len(content_chunks)
        
        print(f"  📄 Sending {total_chunks} message(s) for {filepath}")
        
        # Send each chunk
        for i, chunk in enumerate(content_chunks, 1):
            # Create the message payload with code block for markdown formatting
            payload = {
                "content": f"```markdown\n{chunk}\n```"
            }
            
            try:
                response = requests.post(url, json=payload, headers=self.headers, timeout=10)
                response.raise_for_status()
                
                # Rate limit protection - wait between messages
                if i < total_chunks:
                    import time
                    time.sleep(0.5)  # Wait 500ms between messages
                    
            except requests.exceptions.RequestException as e:
                print(f"❌ Error syncing part {i} of {filepath} to channel {channel_id}: {e}")
                if hasattr(e, 'response') and e.response:
                    print(f"Response status: {e.response.status_code}")
                    print(f"Response body: {e.response.text}")
                return False
        
        print(f"✅ Successfully synced {filepath} to channel {channel_id}")
        return True
    
    def get_content_hash(self, content):
        """Generate a hash of the content for comparison"""
        return hashlib.md5(content.encode('utf-8')).hexdigest()
    
    def get_last_message_content(self, channel_id, bot_user_id):
        """Get the last message content from the bot in this channel"""
        url = f"https://discord.com/api/v10/channels/{channel_id}/messages"
        
        try:
            response = requests.get(url, headers=self.headers, params={'limit': 100}, timeout=10)
            response.raise_for_status()
            messages = response.json()
            
            # Collect all bot messages and reconstruct the full content
            bot_messages = []
            for message in messages:
                if message.get('author', {}).get('id') == bot_user_id:
                    content = message.get('content', '')
                    # Remove markdown code block formatting
                    if content.startswith('```markdown\n') and content.endswith('\n```'):
                        content = content[12:-4]
                    elif content.startswith('```') and content.endswith('```'):
                        content = content[3:-3]
                    bot_messages.append(content.strip())
            
            if not bot_messages:
                return None
            
            # Reverse to get chronological order (oldest first) and join
            bot_messages.reverse()
            full_content = '\n'.join(bot_messages)
            return full_content
            
        except requests.exceptions.RequestException as e:
            print(f"  ⚠️  Could not fetch previous messages: {e}")
            return None
    
    def has_content_changed(self, channel_id, new_content):
        """Check if content has changed compared to what's in Discord"""
        if not hasattr(self, 'bot_user_id') or not self.bot_user_id:
            return True  # If we can't check, assume it changed
        
        # Get the last posted content
        old_content = self.get_last_message_content(channel_id, self.bot_user_id)
        
        if old_content is None:
            return True  # No previous content, so it's new
        
        # Compare hashes for efficiency
        old_hash = self.get_content_hash(old_content)
        new_hash = self.get_content_hash(new_content)
        
        return old_hash != new_hash
        """Get the bot's user ID"""
        url = "https://discord.com/api/v10/users/@me"
        try:
            response = requests.get(url, headers=self.headers, timeout=5)
            response.raise_for_status()
            user_data = response.json()
            return user_data.get('id')
        except requests.exceptions.RequestException:
            return None
    
    def delete_bot_messages(self, channel_id, bot_user_id):
        """Delete all previous messages from the bot in this channel"""
        url = f"https://discord.com/api/v10/channels/{channel_id}/messages"
        
        try:
            # Fetch recent messages (limit 100)
            response = requests.get(url, headers=self.headers, params={'limit': 100}, timeout=10)
            response.raise_for_status()
            messages = response.json()
            
            deleted_count = 0
            for message in messages:
                # Only delete messages from this bot
                if message.get('author', {}).get('id') == bot_user_id:
                    delete_url = f"https://discord.com/api/v10/channels/{channel_id}/messages/{message['id']}"
                    delete_response = requests.delete(delete_url, headers=self.headers, timeout=5)
                    if delete_response.status_code == 204:
                        deleted_count += 1
            
            if deleted_count > 0:
                print(f"  🗑️  Deleted {deleted_count} old message(s) from channel {channel_id}")
            return True
            
        except requests.exceptions.RequestException as e:
            print(f"  ⚠️  Warning: Could not delete old messages: {e}")
            return False
    
    def sync_all_docs(self):
        """Main function to sync all documentation"""
        # Test connection first
        if not self.test_discord_connection():
            print("Failed to connect to Discord. Check your bot token.")
            return False
        
        markdown_files = self.find_markdown_files()
        
        if not markdown_files:
            print("No markdown files found")
            return True
        
        success_count = 0
        skipped_count = 0
        
        for filepath in markdown_files:
            channel_id = self.get_channel_for_file(filepath)
            
            if not channel_id:
                print(f"No channel mapping found for {filepath}, skipping")
                continue
            
            # Read the file content
            try:
                with open(filepath, 'r', encoding='utf-8') as f:
                    content = f.read()
                
                if not content.strip():
                    print(f"⏭️  File {filepath} is empty, skipping")
                    skipped_count += 1
                    continue
                
                success = self.send_to_discord(channel_id, filepath, content)
                if success:
                    # Check if it was actually sent or skipped
                    if "skipping" not in str(success).lower():
                        success_count += 1
                    else:
                        skipped_count += 1
                    
            except Exception as e:
                print(f"❌ Error reading file {filepath}: {e}")
        
        print(f"\n🎉 Sync completed: {success_count} updated, {skipped_count} unchanged, {len(markdown_files)} total")
        return success_count > 0 or skipped_count > 0

def main():
    """Main entry point"""
    try:
        syncer = DocSyncer()
        success = syncer.sync_all_docs()
        
        if not success:
            exit(1)
            
    except Exception as e:
        print(f"Error: {e}")
        exit(1)

if __name__ == "__main__":
    main()

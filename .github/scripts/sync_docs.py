#!/usr/bin/env python3
import os
import json
import asyncio
import glob
import re
from pathlib import Path
import discord
from discord.ext import commands

class DocSyncer:
    def __init__(self):
        self.token = os.getenv('DISCORD_TOKEN')
        
        # Better error handling for channel mapping
        mapping_str = os.getenv('DISCORD_CHANNEL_MAP', '{}')  # Changed to match your secret name
        print(f"Raw channel mapping: {mapping_str[:100]}...")  # Debug output
        
        try:
            self.channel_mapping = json.loads(mapping_str)
            print(f"Parsed {len(self.channel_mapping)} channel mappings")
        except json.JSONDecodeError as e:
            print(f"Error parsing DISCORD_CHANNEL_MAPPING: {e}")
            print(f"Raw content: {mapping_str}")
            raise ValueError(f"DISCORD_CHANNEL_MAP is not valid JSON: {e}")
        
        self.repository = os.getenv('GITHUB_REPOSITORY')
        self.commit_sha = os.getenv('GITHUB_SHA', '')[:7]
        
        if not self.token:
            raise ValueError("DISCORD_TOKEN environment variable is required")
        
        if not self.channel_mapping:
            raise ValueError("DISCORD_CHANNEL_MAP is empty or not provided")
        
        # Discord client setup
        intents = discord.Intents.default()
        intents.message_content = True
        self.client = discord.Client(intents=intents)
        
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
    
    def process_markdown_content(self, content, filepath):
        """Process markdown content for Discord formatting"""
        # Limit content length (Discord has a 2000 character limit per message)
        max_length = 1900  # Leave some room for headers/footers
        
        if len(content) > max_length:
            content = content[:max_length] + "\n... (content truncated)"
        
        # Clean up the content for Discord
        # Convert markdown headers to bold text
        content = re.sub(r'^# (.+)$', r'**\1**', content, flags=re.MULTILINE)
        content = re.sub(r'^## (.+)$', r'**\1**', content, flags=re.MULTILINE)
        content = re.sub(r'^### (.+)$', r'**\1**', content, flags=re.MULTILINE)
        
        return content
    
    def create_embed(self, filepath, content):
        """Create a Discord embed for the documentation"""
        embed = discord.Embed(
            title=f"📝 {Path(filepath).name}",
            description=content[:4096],  # Discord embed description limit
            color=0x5865F2  # Discord blurple
        )
        
        embed.add_field(
            name="Repository", 
            value=f"[{self.repository}](https://github.com/{self.repository})", 
            inline=True
        )
        
        embed.add_field(
            name="File Path", 
            value=f"`{filepath}`", 
            inline=True
        )
        
        if self.commit_sha:
            embed.add_field(
                name="Commit", 
                value=f"`{self.commit_sha}`", 
                inline=True
            )
        
        embed.set_footer(text="Updated via GitHub Actions")
        return embed
    
    async def sync_file_to_channel(self, filepath, channel_id):
        """Sync a single file to its designated Discord channel"""
        try:
            channel = self.client.get_channel(int(channel_id))
            if not channel:
                print(f"Channel {channel_id} not found for file {filepath}")
                return False
            
            # Read the file content
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            if not content.strip():
                print(f"File {filepath} is empty, skipping")
                return True
            
            # Process content for Discord
            processed_content = self.process_markdown_content(content, filepath)
            
            # Create embed
            embed = self.create_embed(filepath, processed_content)
            
            # Send to Discord
            message = f"**Documentation Update: {Path(filepath).name}**\n```md\n{processed_content}\n```"
            
            # If message is too long, use embed instead
            if len(message) > 2000:
                await channel.send(embed=embed)
            else:
                await channel.send(message)
            
            print(f"Successfully synced {filepath} to channel {channel_id}")
            return True
            
        except Exception as e:
            print(f"Error syncing {filepath} to channel {channel_id}: {e}")
            return False
    
    async def sync_all_docs(self):
        """Main function to sync all documentation"""
        markdown_files = self.find_markdown_files()
        
        if not markdown_files:
            print("No markdown files found")
            return
        
        success_count = 0
        
        for filepath in markdown_files:
            channel_id = self.get_channel_for_file(filepath)
            
            if not channel_id:
                print(f"No channel mapping found for {filepath}, skipping")
                continue
            
            success = await self.sync_file_to_channel(filepath, channel_id)
            if success:
                success_count += 1
        
        print(f"\nSync completed: {success_count}/{len(markdown_files)} files synced successfully")

async def main():
    """Main entry point"""
    try:
        syncer = DocSyncer()
        
        @syncer.client.event
        async def on_ready():
            print(f"Connected to Discord as {syncer.client.user}")
            await syncer.sync_all_docs()
            await syncer.client.close()
        
        await syncer.client.start(syncer.token)
        
    except Exception as e:
        print(f"Error: {e}")
        exit(1)

if __name__ == "__main__":
    asyncio.run(main())

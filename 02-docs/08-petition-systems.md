
## Petition Lifecycle Management

### Petition States & Transitions

```
draft → under_review → active → (closed | successful)
  ↓                                      ↓
rejected ←──────────────────────────── rejected
```

**State Definitions**:

- **draft**: Creator is still editing, not visible to public
- **under_review**: Submitted by community user, awaiting moderation
- **active**: Published and accepting signatures
- **closed**: Deadline passed or manually closed by creator
- **successful**: Reached goal or achieved objective
- **rejected**: Failed moderation review or removed for violations

## Petition Creation System

### Multi-Role Creation Flows

#### Role: Citizen (Community Proposals)

**Pre-requisites**:

- Must have verified identity
- Must be authenticated
- Account in good standing (not suspended)

**Creation Flow**:

##### Step 1: Choose Petition Scope

- Select geographic scope:
    - Local (city/town)
    - County
    - State
    - Federal
    - Multiple jurisdictions
- System auto-detects user's verified location
- Shows relevant examples of past petitions at that level

##### Step 2: Basic Information

**Required Fields**:

- **Title**: Max 120 characters
    - Real-time character counter
    - Suggestions based on keywords (ML-powered)
    - Examples: "Install Speed Bumps on Main Street" vs "Main Street Needs Speed Bumps"
- **Category**: Dropdown selection
    - Environment
    - Justice & Human Rights
    - Healthcare
    - Education
    - Transportation
    - Housing
    - Economic Policy
    - Community Development
    - Other
- **Target**: Who should receive this petition?
    - Auto-populated suggestions based on scope
    - Free text if not found
    - Examples: "City Council", "Governor", "U.S. Senate"
##### Step 3: Detailed Description

**Rich Text Editor** with:

- Formatting: Bold, italic, lists, links
- Character limit: x characters
- **Template prompts** to help structure:
    - "What's the problem?"
    - "What's your proposed solution?"
    - "Why does this matter?"
    - "What happens if nothing changes?"
- **AI Writing Assistant** (optional):
    - Improve clarity
    - Check tone (professional vs casual)
    - Suggest supporting data
    - Flag potentially inflammatory language
##### Step 4: Goals & Timeline

- **Signature goal**: Suggested based on scope
- **Deadline** (optional): Calendar picker
	- Recommendation: 60-90 days
	- Warning if too short (<30 days)
##### Step 5: Supporting Materials (optional)

- **Attachments**:
    - Images 
    - PDFs )
    - Links to external resources
- **Data sources**:
    - Field to cite studies, reports, news articles
    - Automated link preview generation
##### Step 6: Review & Submit

- Preview of petition as it will appear
- Checklist:
    - ✓ Title is clear and specific
    - ✓ Description explains problem and solution
    - ✓ Category is correct
    - ✓ Target is appropriate
    - ✓ No personal attacks or misinformation
- **Terms acknowledgment**:
    - "I certify this petition contains accurate information"
    - "I understand it will be reviewed before publication"
    - "I agree to Community Guidelines"
- Submit button → Petition enters **under_review** status

**Post-Submission**:

- Confirmation screen with estimated review time
- Email confirmation sent
- Can edit draft while under review
- Notification when moderation complete
#### Role: Verified Organization

**Differences from Citizen Flow**:

- **Auto-publish**: Petitions go directly to **active** status (skip moderation)
- **Organization branding**:
    - Organization logo displayed
    - "Verified Organization" badge
    - Organization description shown
- **Advanced settings**:
    - Multi-user collaboration (assign editors)
    - Custom styling (within guidelines)
    - Priority support
- **Analytics access**: Real-time dashboard from launch

**Additional Fields**:

- **Internal campaign code**: For tracking across org's systems
- **Custom thank-you message**: Shown after user signs
- **Call-to-action links**: Direct users to org's advocacy actions

#### Role: Government Liaison

**Purpose**: Allow government officials to create "response petitions" or official feedback requests

**Differences**:

- **Special badge**: "Official Government Response"
- **No moderation**: Instant publish (trusted source)
- **Linked to original petition**: If responding to existing petition
- **Analytics access**: Constituent sentiment dashboard
- **Response tools**:
    - Mark petition status: "Under Review", "Accepted", "Rejected", "Partially Accepted"
    - Attach official documents
    - Post updates visible to all signers
## Moderation System

### Automated Content Screening (Pre-Review)

**OCaml-based Text Analysis Engine** checks for:

1. **Prohibited Content** (Auto-reject):
    - Hate speech / slurs
    - Violent threats
    - Doxxing (personal information)
    - Spam patterns
    - Known scam phrases
    - Copyrighted material
2. **Flagged Content** (Human review required):
    - Potentially misleading claims
    - Partisan political language (during election cycles)
    - Medical/health claims without sources
    - Legal claims without context
    - Financial solicitation
3. **Quality Checks**:
    - Title too vague ("Fix this problem!")
    - Description too short (<100 chars)
    - No clear call to action
    - Target not specified

**AI Confidence Scoring**:

- Green (90%+ safe): Fast-track to human reviewer
- Yellow (70-90%): Standard review queue
- Red (<70%): Senior moderator review + possible auto-reject

### Human Moderation Queue

**Moderator Dashboard**:

- Petitions sorted by AI confidence (lowest first)
- Side-by-side view:
    - Petition content
    - AI flagging reasons
    - User history (past petitions, account age)
    - Similar petitions (check for duplicates)

**Moderator Actions**:

1. **Approve**: Publish to active
2. **Reject with feedback**:
    - Select reason from checklist
    - Write custom explanation
    - User receives actionable feedback
    - Can resubmit after edits
3. **Request changes**:
    - Flag specific sections needing revision
    - User gets notification with inline comments
    - Resubmit returns to same moderator
4. **Escalate**:
    - Senior moderator review
    - Legal team review (for high-risk content)

**Moderator Guidelines**:

- Neutral stance: Don't reject based on political views
- Factual accuracy: Verify major claims when possible
- Community standards: Apply rules consistently
- Response time: <24 hours for 90% of petitions

**Quality Assurance**:

- Random sampling of approved petitions
- Inter-moderator agreement scoring
- User appeal process for rejections
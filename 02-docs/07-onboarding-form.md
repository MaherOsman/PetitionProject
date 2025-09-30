## Identity Verification Onboarding Flow

### Overview

The onboarding process is designed to be as frictionless as possible while collecting the necessary information for legal petition signing. We aim for a **3-5 minute completion time** with a **>80% completion rate**.

### User Journey

#### Step 1: Welcome & Value Proposition

**Goal**: Set expectations and build trust

**Screen Content**:

- Hero message: "Sign Petitions That Matter in One Click"
- Three key benefits (icons + text):
    - ✓ Verified signatures with legal weight
    - ✓ Direct routing to government officials
    - ✓ One-click signing after verification
- Trust indicators: SSL badge, privacy policy link, user testimonials
- CTA: "Get Started" button

#### Step 2: Account Creation

**Goal**: Create basic account

**Form Fields**:

- Email address (validated format)
- Password (min 8 chars, strength indicator)
- Optional: Continue with Google/Apple OAuth

**UX Elements**:

- Progress indicator: "Step 1 of 4"
- Clear privacy note: "We'll never share your email"
- Link to Terms of Service and Privacy Policy

**Validation**:

- Email not already registered
- Password meets complexity requirements
- reCAPTCHA to prevent bot signups

**Exit Strategy**:

- Save progress to localStorage
- Resume link sent to email

#### Step 3: Personal Information

**Goal**: Collect required information for identity verification

**Form Fields** (all required):

- Legal first name
- Legal last name
- Date of birth (MM/DD/YYYY with date picker)
- Address:
    - Street address line 1
    - Street address line 2 (optional)
    - City
    - State (dropdown)
    - ZIP code (auto-formatted)
#### Step 4: Identity Verification

**Goal**: Verify government-issued ID and liveness

**Sub-steps**:

##### 4A: ID Upload

- **Instructions**: "Upload a photo of your government-issued ID"
- **Accepted documents**:
    - Driver's License
    - State ID
    - Passport
    - Military ID
- **Camera or file upload**: Mobile users can use camera directly
- **Image requirements**:
    - Clear, well-lit photo
    - All four corners visible
    - Text readable
- **Privacy note**: "Your ID is processed securely and not permanently stored"

##### 4B: Selfie / Liveness Check

- **Instructions**: "Take a selfie to verify it's really you"
- **Process**:
    - Face detection overlay
    - Liveness challenge (blink, turn head)
    - Captured automatically when positioned correctly
**Possible Outcomes**:

1. **Success**: Proceed to Step 5
2. **Manual Review Required**:
    - Message: "We need to manually review your verification. This usually takes 1-2 hours."
    - Email notification sent when complete
    - Can still browse petitions, but can't sign yet
3. **Rejection**:
    - Clear explanation of why (blurry image, info mismatch, etc.)
    - Option to retry with different document
    - Support contact information

##### Step 5: Success & Preferences
**Goal**: Celebrate success and set preferences

**Screen Content**:

- Success animation/confetti
- "You're all set! You can now sign petitions in one click"
- Quick preference settings:
    - Email notifications (on/off toggles):
        - Petition updates
        - Weekly digest
        - Success stories
    - Ad preferences:
        - Ad frequency (normal/reduced)
        - Opt-out categories (checkboxes)
- CTA buttons:
    - "Browse Petitions" (primary)
    - "Find Petitions Near Me"
    - "Skip for now"
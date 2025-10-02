***ALL SUBJECT TO CHANGE/REVISION***
### 1. User Authentication & Verification

#### Identity Verification (One-Time)

- **Government ID Upload**: Driver's license, passport, or state ID
- **Liveness Check**: Selfie verification to prevent spoofing
- **Data Extraction**: Parse name, DOB, address, ID number
- **Verification Status**: Pending → Verified → Active
- **Storage**: Only encrypted attestation stored, documents deleted after verification
- **Re-verification**: Periodic re-verification for high-value petitions

#### Authentication Flow

- **Primary**: Email/password + 2FA
- **OAuth**: Google, Apple, GitHub sign-in
- **Passkey Support**: Future enhancement for passwordless auth
- **Session Management**: JWT with refresh tokens
- **Device Fingerprinting**: Detect suspicious login patterns

phil: auth flow: I think starting off with SMS 2 factor might be chill (https://www.twilio.com/docs/messaging/quickstart) but not SUPER secure
### 2. Petition Discovery & Browsing

#### Discovery Mechanisms

- **Trending Petitions**: Algorithm based on velocity + recency
- **Geographic Feed**: Petitions relevant to user's verified location
- **Category Browse**: Environment, justice, healthcare, education, etc.
- **Full-Text Search**: PostgreSQL full-text with GraphQL
- **AI Recommendations**: Similar petitions based on signing history

#### Petition Display

- **Signature Progress**: Visual progress bar toward goal
- **Real-time Updates**: Live signature count via GraphQL subscriptions
- **Geographic Distribution**: Map showing signature concentrations
- **Timeline**: Key milestones and official responses
- **Related Petitions**: Similar active petitions

### 3. One-Click Signing

#### Pre-Requisites

- User must have verified identity
- User must be authenticated
- User's jurisdiction must match petition scope

#### Signing Flow

1. User clicks "Sign Petition" button
2. System validates:
    - User hasn't already signed
    - User meets jurisdiction requirements
    - User is verified
3. Generate cryptographic signature:
    - Combine petition_id + user_id + timestamp
    - Sign with Ed25519 private key
    - Store signature + public key reference
4. Increment signature count (cached)
5. Send confirmation to user
6. Add to Merkle tree for batch verification

#### Post-Signature

- **Confirmation Email**: Receipt with cryptographic proof
- **Share Prompt**: Encourage social sharing
- **Related Actions**: Suggest similar petitions or direct advocacy actions

### 4. Petition Creation

#### Potential Multi-Role System

**Role: Citizen (Community Proposals)**

- Can create petitions with lower trust level
- Requires moderation review before publication
- Must meet minimum signature threshold for official routing
- Limited to specific categories

**Role: Verified Organization**

- Pre-approved nonprofit or advocacy group
- Petitions auto-published without moderation
- Can be routed directly to government
- Access to analytics dashboard
- Can have multiple admins with granular permissions

**Role: Government Liaison**

- Government employee or official
- Can create official response petitions
- Can view detailed analytics for their jurisdiction
- Can mark petitions as "Under Review" or "Responded"

#### Creation Workflow

1. **Petition Details**:
    - Title (max x chars)
    - Description (rich text, max x chars)
    - Category selection
    - Target government body/official
    - Signature goal
    - Deadline (optional)
    - Supporting documents/links
2. **Jurisdiction Settings**:
    - Geographic scope (city, county, state, federal)
    - Automatic routing rules
    - Required signer qualifications
3. **Moderation (Community Proposals only)**:
    - AI content screening for violations
    - Human review queue
    - Feedback loop for rejected petitions

### 5. Routing System

#### Intelligent Petition Routing

**Geographic Routing**

- Use PostGIS to match petition scope to government jurisdictions
- Support multi-jurisdiction petitions (e.g., state + federal)
- Handle special districts (school boards, water districts, etc.)

**Contact Discovery**

- Maintain database of government official contacts
- Scrape official government sites for current information
- Community-contributed contact updates (verified)
- API integrations with government systems where available

**Routing Rules Engine**

- Keyword-based routing (e.g., "zoning" → Planning Commission)
- Category-based routing (e.g., Environment → EPA)
- Signature threshold triggers (e.g., 10k signatures → escalate)
- OCaml-based rules engine for complex routing logic

**Delivery Methods**

- Email with PDF compilation
- API submission to government systems
- Printed mail for governments without digital systems
- Certified delivery tracking

### 6. Pattern Recognition & Fraud Detection

#### Suspicious Activity Detection (OCaml Engine)

**Signature Pattern Analysis**

- Velocity anomalies (too many signatures too fast from single IP)
- Geographic clustering (all signatures from same location)
- Temporal patterns (bulk signatures at identical timestamps)
- Bot detection (signature patterns inconsistent with human behavior)

**Identity Verification Analysis**

- Duplicate ID detection (same document used multiple times)
- Synthetic ID detection (ML model for fake IDs)
- Address validation (cross-reference with USPS database)
- Age verification (ensure signer meets minimum age)

**Account Behavior Analysis**

- Newly created accounts signing immediately
- Accounts signing only one petition (throwaway accounts)
- Coordinated signing patterns across accounts
- VPN/proxy detection for location spoofing

**Response Actions**

- Flag signatures for manual review
- Temporarily hold suspicious signatures from count
- Require additional verification
- Ban malicious accounts
- Generate fraud reports for administrators

### 7. Security Layers

#### Application Security

**API Layer**

- Rate limiting per user/IP (Redis-backed)
- JWT validation on every request
- Input sanitization and validation
- CORS policies
- API versioning for backward compatibility

**Database Layer**

- Row Level Security (RLS) policies on all tables
- Encrypted columns for PII
- Prepared statements (SQL injection prevention)
- Connection pooling with PgBouncer
- Read replicas for analytics queries

**Binary Layered Security**

```
Layer 1: Network (Cloudflare DDoS protection)
Layer 2: Application (Elysia middleware, rate limiting)
Layer 3: Authentication (JWT validation)
Layer 4: Authorization (Role-based access control)
Layer 5: Data (RLS policies + column encryption)
Layer 6: Audit (Comprehensive logging)
```

#### Data Protection

**Encryption**

- At-rest: AES-256 for all PII
- In-transit: TLS 1.3 for all communications
- Key management: HashiCorp Vault or AWS KMS
- Field-level encryption for sensitive data

**Data Minimization**

- Collect only necessary identity information
- Delete verification documents after processing
- Store only encrypted verification attestation
- Automatic data retention policies

**User Rights**

- Right to access personal data
- Right to deletion (while maintaining signature validity)
- Right to data portability
- Opt-out of non-essential data collection

### 8. Analytics Dashboard

#### For Users

- Petitions signed history
- Impact metrics (signatures contributed to victories)
- Geographic heatmap of activity
- Ad-free dashboard available in premium tier

#### For Organizations

- Real-time signature metrics
- Geographic distribution of signatures
- Demographic insights (aggregate only)
- Conversion funnels (views → signs)
- Social sharing analytics
- Export capabilities (CSV, PDF reports)
- Ad performance data (if running sponsored content)

#### For Government Liaisons

- Petitions pending in their jurisdiction
- Constituent engagement metrics
- Response time tracking
- Public sentiment analysis
- Ad-free interface (maintains institutional trust)

### 9. Advertising & Monetization Features

#### Ad Delivery System

- **Contextual Ad Engine**: Serves relevant ads based on petition category and content (not user identity)
- **Native Ad Formats**: Sponsored petition cards in discovery feed, clearly labeled
- **Non-Blocking Interstitials**: Optional post-signature ad (skippable, frequency-capped)
- **Email Sponsorships**: Sponsored content in petition update emails (opt-out available)

#### User Ad Controls

- **Category Filtering**: Opt-out of specific ad categories in settings
- **Ad Feedback**: "Why am I seeing this?" and "Don't show again" options
- **Frequency Preferences**: Control how often you see ads (within limits)
- **Premium Upgrade**: One-click upgrade to ad-free experience
- **Privacy Dashboard**: Transparency into what data powers ad targeting (only on-platform behavior)

#### Ad Privacy & Security

- **Identity Separation**: Ad targeting profile completely isolated from identity verification data
- **No Cross-Site Tracking**: Zero data sharing with ad networks beyond anonymized context
- **GDPR/CCPA Compliant**: Full consent management and right to opt-out
- **No Political Ads**: Banned during election cycles to maintain platform neutrality
- **Mission Alignment**: Ads must align with platform values (enforced through review process)

#### Organization Sponsorships

- **Sponsored Petitions**: Organizations can boost petition visibility (clearly labeled)
- **Native Promotion**: Appear higher in discovery feed, trending section
- **Targeted Reach**: Show to users interested in specific categories/geographic areas
- **Analytics**: Detailed performance metrics for sponsored content
- **Ethical Restrictions**: Must be verified organization, content cannot be misleading




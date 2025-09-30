### User

**Purpose**: Represents an individual user account with identity verification status.

**Relationships**:

- Has many: Signatures, CreatedPetitions, Organizations (through membership), AdInteractions
- Belongs to: None

**RLS Policies**:

- Users can read only their own data
- Updates restricted to non-critical fields (email, preferences, ad_preferences)
- Admin role can read verification status (not encrypted fields)

### Petition

**Purpose**: Core petition entity containing all petition metadata.

**Relationships**:

- Belongs to: User (creator), Organization (optional)
- Has many: Signatures, Updates, Attachments, Routings

**RLS Policies**:

- Anyone can read active petitions
- Only creator or org admins can update (within limits)
- Admins can update status and moderation fields

### Signature

**Purpose**: Represents a user's signature on a petition with cryptographic proof.
**Unique Constraint**: (petition_id, user_id) - prevents duplicate signatures

**Relationships**:

- Belongs to: Petition, User

**RLS Policies**:

- Users can read their own signatures
- Petition creators can read aggregated signature data (not individual user PII)
- Public can read signature count only

### Organization

**Purpose**: Represents a verified nonprofit, advocacy group, or government body.

**Relationships**:

- Has many: Petitions, Members (OrganizationMember)

**RLS Policies**:

- Anyone can read verified organizations
- Only members can update (based on role)

### OrganizationMember

**Purpose**: Join table for Users and Organizations with role-based permissions.

**Unique Constraint**: (organization_id, user_id)

**Permissions by Role**:

- **Owner**: Full control, can delete org, manage billing
- **Admin**: Create/edit petitions, manage members, view analytics
- **Editor**: Create/edit petitions, view analytics
- **Viewer**: View analytics only

### PetitionUpdate

**Purpose**: Timeline updates posted by petition creators (e.g., milestones, official responses).

### Routing

**Purpose**: Tracks routing and delivery of petitions to government bodies.

### FraudAlert

**Purpose**: Logs suspicious activity flagged by pattern recognition engine.

## Supporting Models

### AuditLog
Comprehensive logging of all significant actions for compliance and debugging.
### UserSession
Track active user sessions for security monitoring.
### ApiKey
For organizations with API access.
### GovernmentContact
Database of government officials and bodies for routing.
### AdImpression
Tracks ad views for billing and analytics (anonymized).
### AdInteraction
Tracks user interactions with ads for frequency capping and preferences.
### SponsoredContent
For organizations paying to promote petitions.


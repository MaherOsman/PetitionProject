### Tables

users
```
CREATE TABLE users ( 
id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
email TEXT UNIQUE NOT NULL, 
created_at TIMESTAMPTZ DEFAULT NOW(), 
updated_at TIMESTAMPTZ DEFAULT NOW(), 

-- Identity Verification (use pgcrypto for encryption) 
verification_status TEXT CHECK (verification_status IN ('pending', 'verified', 'rejected', 'expired')) DEFAULT 'pending', 
verification_provider TEXT, 
verification_external_id TEXT, -- encrypted 
verified_at TIMESTAMPTZ, 
verification_expires_at TIMESTAMPTZ, 

-- Personal Info (encrypted at application level) 
first_name_encrypted TEXT, 
last_name_encrypted TEXT, 
date_of_birth_encrypted TEXT, 

-- Address 
address_line1_encrypted TEXT, 
address_line2_encrypted TEXT, 
city TEXT, state TEXT, 
zip_code TEXT, 
country TEXT DEFAULT 'US', 
lat DECIMAL(10, 8), 
lng DECIMAL(11, 8), 

-- Preferences 
email_notifications BOOLEAN DEFAULT TRUE, 
public_profile BOOLEAN DEFAULT FALSE,

-- Security 
last_login_at TIMESTAMPTZ, 
failed_login_attempts INTEGER DEFAULT 0, 
account_locked_until TIMESTAMPTZ

-- Premium & Ads (possibly?????)

CREATE INDEX idx_users_email ON users(email); 
CREATE INDEX idx_users_verification_status ON users(verification_status); 
CREATE INDEX idx_users_location ON users USING GIST(ll_to_earth(lat, lng));
```
petitions

signatures

organizations

organization_members

petition_updates

routings

fraud_alerts

ad_impressions

ad_interactions

sponsored_content

government_contacts

audit_logs

### Row Level Security Policies




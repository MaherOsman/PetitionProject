-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "cube";
CREATE EXTENSION IF NOT EXISTS "earthdistance";

-- ============================================
-- USERS TABLE (Enhanced from your existing)
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  email_verified BOOLEAN DEFAULT FALSE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Identity Verification
  verification_status TEXT CHECK (verification_status IN ('pending', 'in_review', 'verified', 'rejected', 'expired')) DEFAULT 'pending',
  verification_provider TEXT, -- 'stripe_identity', 'persona', etc.
  verification_external_id TEXT, -- KYC provider's ID
  verification_session_id TEXT, -- For resuming verification
  verified_at TIMESTAMPTZ,
  verification_expires_at TIMESTAMPTZ,
  rejection_reason TEXT,
  
  -- Personal Info (encrypted at application level before storage)
  first_name_encrypted TEXT,
  last_name_encrypted TEXT,
  date_of_birth_encrypted TEXT,
  
  -- Address
  address_line1_encrypted TEXT,
  address_line2_encrypted TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  country TEXT DEFAULT 'US',
  location GEOGRAPHY(POINT, 4326), -- PostGIS for spatial queries
  
  -- Preferences
  email_notifications JSONB DEFAULT '{"petition_updates": true, "weekly_digest": true, "success_stories": true}'::jsonb,
  ad_preferences JSONB DEFAULT '{"frequency": "normal", "opted_out_categories": []}'::jsonb,
  public_profile BOOLEAN DEFAULT FALSE,
  
  -- Security
  last_login_at TIMESTAMPTZ,
  failed_login_attempts INTEGER DEFAULT 0,
  account_locked_until TIMESTAMPTZ,
  two_factor_enabled BOOLEAN DEFAULT FALSE,
  two_factor_secret TEXT,
  
  -- Premium (future)
  is_premium BOOLEAN DEFAULT FALSE,
  premium_expires_at TIMESTAMPTZ,
  
  -- Soft delete
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_verification_status ON users(verification_status);
CREATE INDEX idx_users_location ON users USING GIST(location);
CREATE INDEX idx_users_state ON users(state);
CREATE INDEX idx_users_zip ON users(zip_code);

-- ============================================
-- ONBOARDING_PROGRESS TABLE
-- ============================================
CREATE TABLE onboarding_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  current_step INTEGER DEFAULT 1, -- 1-5
  step_1_completed BOOLEAN DEFAULT FALSE, -- Welcome
  step_2_completed BOOLEAN DEFAULT FALSE, -- Account creation
  step_3_completed BOOLEAN DEFAULT FALSE, -- Personal info
  step_4_completed BOOLEAN DEFAULT FALSE, -- ID verification
  step_5_completed BOOLEAN DEFAULT FALSE, -- Preferences
  form_data JSONB, -- Temporary storage for incomplete forms
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  last_active_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_onboarding_user ON onboarding_progress(user_id);

-- ============================================
-- VERIFICATION_ATTEMPTS TABLE
-- ============================================
CREATE TABLE verification_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  external_session_id TEXT,
  status TEXT CHECK (status IN ('started', 'submitted', 'success', 'failed', 'expired')),
  failure_reason TEXT,
  document_type TEXT, -- 'drivers_license', 'passport', etc.
  attempt_number INTEGER DEFAULT 1,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_verification_attempts_user ON verification_attempts(user_id);
CREATE INDEX idx_verification_attempts_status ON verification_attempts(status);

-- ============================================
-- PETITIONS TABLE
-- ============================================
CREATE TABLE petitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  short_description TEXT, -- For cards/previews
  slug TEXT UNIQUE NOT NULL, -- URL-friendly identifier
  
  -- Petition metadata
  target_signatures INTEGER NOT NULL DEFAULT 1000,
  current_signatures INTEGER DEFAULT 0,
  status TEXT CHECK (status IN ('draft', 'active', 'closed', 'submitted', 'archived')) DEFAULT 'draft',
  
  -- Ownership
  created_by UUID REFERENCES users(id) NOT NULL,
  organization_id UUID, -- References organizations
  
  -- Geographic targeting
  jurisdiction TEXT, -- 'federal', 'state', 'county', 'city'
  jurisdiction_name TEXT, -- e.g., 'California', 'San Francisco'
  location GEOGRAPHY(POINT, 4326),
  radius_miles INTEGER, -- Geographic scope
  
  -- Routing
  primary_government_contact_id UUID, -- References government_contacts
  
  -- Media
  image_url TEXT,
  video_url TEXT,
  
  -- Categorization
  category TEXT, -- 'environment', 'healthcare', 'education', etc.
  tags TEXT[],
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  
  -- Analytics
  views_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  
  -- Moderation
  is_flagged BOOLEAN DEFAULT FALSE,
  flagged_reason TEXT,
  moderation_status TEXT CHECK (moderation_status IN ('pending', 'approved', 'rejected')) DEFAULT 'approved'
);

CREATE INDEX idx_petitions_status ON petitions(status);
CREATE INDEX idx_petitions_created_by ON petitions(created_by);
CREATE INDEX idx_petitions_organization ON petitions(organization_id);
CREATE INDEX idx_petitions_location ON petitions USING GIST(location);
CREATE INDEX idx_petitions_slug ON petitions(slug);
CREATE INDEX idx_petitions_category ON petitions(category);
CREATE INDEX idx_petitions_published ON petitions(published_at);

-- ============================================
-- SIGNATURES TABLE
-- ============================================
CREATE TABLE signatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  petition_id UUID REFERENCES petitions(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  
  -- Cryptographic proof
  cryptographic_signature TEXT NOT NULL, -- Ed25519 signature
  signature_payload JSONB NOT NULL, -- What was signed: {petition_id, user_id, timestamp}
  merkle_tree_leaf_hash TEXT, -- For batch verification
  
  -- Metadata
  signed_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT,
  geolocation GEOGRAPHY(POINT, 4326),
  
  -- Privacy
  is_public BOOLEAN DEFAULT TRUE, -- User can choose to hide name
  display_name TEXT, -- If not public, show as "Anonymous" or custom
  
  -- Status
  is_verified BOOLEAN DEFAULT TRUE,
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  
  UNIQUE(petition_id, user_id) -- One signature per user per petition
);

CREATE INDEX idx_signatures_petition ON signatures(petition_id);
CREATE INDEX idx_signatures_user ON signatures(user_id);
CREATE INDEX idx_signatures_signed_at ON signatures(signed_at);
CREATE INDEX idx_signatures_verified ON signatures(is_verified);

-- ============================================
-- ORGANIZATIONS TABLE
-- ============================================
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  website_url TEXT,
  logo_url TEXT,
  
  -- Verification
  is_verified BOOLEAN DEFAULT FALSE,
  verification_badge_type TEXT, -- 'nonprofit', 'government', 'advocacy_group'
  verified_at TIMESTAMPTZ,
  
  -- Contact
  contact_email TEXT,
  contact_phone TEXT,
  
  -- Address
  address_line1 TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  country TEXT DEFAULT 'US',
  
  -- Stats
  petitions_count INTEGER DEFAULT 0,
  total_signatures INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_verified ON organizations(is_verified);

-- ============================================
-- ORGANIZATION_MEMBERS TABLE
-- ============================================
CREATE TABLE organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('owner', 'admin', 'editor', 'viewer')) DEFAULT 'viewer',
  
  -- Permissions
  can_create_petitions BOOLEAN DEFAULT FALSE,
  can_edit_petitions BOOLEAN DEFAULT FALSE,
  can_view_analytics BOOLEAN DEFAULT TRUE,
  can_manage_members BOOLEAN DEFAULT FALSE,
  
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  invited_by UUID REFERENCES users(id),
  
  UNIQUE(organization_id, user_id)
);

CREATE INDEX idx_org_members_org ON organization_members(organization_id);
CREATE INDEX idx_org_members_user ON organization_members(user_id);

-- ============================================
-- PETITION_UPDATES TABLE
-- ============================================
CREATE TABLE petition_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  petition_id UUID REFERENCES petitions(id) ON DELETE CASCADE,
  author_id UUID REFERENCES users(id),
  
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  update_type TEXT CHECK (update_type IN ('milestone', 'victory', 'response', 'general')) DEFAULT 'general',
  
  -- Media
  image_url TEXT,
  video_url TEXT,
  
  -- Notifications
  notify_signers BOOLEAN DEFAULT TRUE,
  notification_sent_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_petition_updates_petition ON petition_updates(petition_id);
CREATE INDEX idx_petition_updates_created ON petition_updates(created_at DESC);

-- ============================================
-- ROUTINGS TABLE
-- ============================================
CREATE TABLE routings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  petition_id UUID REFERENCES petitions(id) ON DELETE CASCADE,
  government_contact_id UUID, -- References government_contacts
  
  status TEXT CHECK (status IN ('pending', 'sent', 'delivered', 'bounced', 'responded')) DEFAULT 'pending',
  routing_method TEXT, -- 'email', 'api', 'manual_delivery'
  
  -- Tracking
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  response_received_at TIMESTAMPTZ,
  response_text TEXT,
  
  -- Metadata
  delivery_confirmation_id TEXT,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_routings_petition ON routings(petition_id);
CREATE INDEX idx_routings_status ON routings(status);
CREATE INDEX idx_routings_government_contact ON routings(government_contact_id);

-- ============================================
-- GOVERNMENT_CONTACTS TABLE
-- ============================================
CREATE TABLE government_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Official info
  full_name TEXT NOT NULL,
  title TEXT, -- 'Governor', 'Senator', 'Mayor', etc.
  office_name TEXT, -- 'Office of the Governor'
  
  -- Contact
  email TEXT,
  phone TEXT,
  fax TEXT,
  mailing_address TEXT,
  
  -- Jurisdiction
  jurisdiction_type TEXT, -- 'federal', 'state', 'county', 'city'
  jurisdiction_name TEXT,
  district TEXT, -- For legislators
  
  -- Geographic
  state TEXT,
  county TEXT,
  city TEXT,
  location GEOGRAPHY(POINT, 4326),
  
  -- Categories (what issues they handle)
  issue_categories TEXT[], -- ['environment', 'healthcare', etc.]
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  term_start DATE,
  term_end DATE,
  
  -- API integration
  api_endpoint TEXT, -- If they have a petition submission API
  api_key_encrypted TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_gov_contacts_jurisdiction ON government_contacts(jurisdiction_type, jurisdiction_name);
CREATE INDEX idx_gov_contacts_state ON government_contacts(state);
CREATE INDEX idx_gov_contacts_location ON government_contacts USING GIST(location);
CREATE INDEX idx_gov_contacts_active ON government_contacts(is_active);

-- ============================================
-- FRAUD_ALERTS TABLE
-- ============================================
CREATE TABLE fraud_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Target
  user_id UUID REFERENCES users(id),
  petition_id UUID REFERENCES petitions(id),
  signature_id UUID REFERENCES signatures(id),
  
  alert_type TEXT CHECK (alert_type IN ('bot_detection', 'duplicate_signature', 'velocity_anomaly', 'location_mismatch', 'suspicious_pattern')) NOT NULL,
  severity TEXT CHECK (severity IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
  
  -- Details
  description TEXT,
  detection_method TEXT, -- 'ml_model', 'rule_based', 'manual_review'
  confidence_score DECIMAL(3, 2), -- 0.00 to 1.00
  
  -- Context
  ip_address INET,
  user_agent TEXT,
  metadata JSONB, -- Additional context
  
  -- Resolution
  status TEXT CHECK (status IN ('open', 'investigating', 'resolved', 'false_positive')) DEFAULT 'open',
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES users(id),
  resolution_notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_fraud_alerts_user ON fraud_alerts(user_id);
CREATE INDEX idx_fraud_alerts_petition ON fraud_alerts(petition_id);
CREATE INDEX idx_fraud_alerts_status ON fraud_alerts(status);
CREATE INDEX idx_fraud_alerts_severity ON fraud_alerts(severity);
CREATE INDEX idx_fraud_alerts_type ON fraud_alerts(alert_type);

-- ============================================
-- AD_IMPRESSIONS TABLE
-- ============================================
CREATE TABLE ad_impressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Ad details
  ad_campaign_id TEXT NOT NULL,
  ad_content_id TEXT NOT NULL,
  ad_placement TEXT CHECK (ad_placement IN ('feed', 'sidebar', 'post_signature', 'email')) NOT NULL,
  
  -- Targeting
  user_id UUID REFERENCES users(id),
  petition_category TEXT,
  
  -- Context
  page_url TEXT,
  referrer TEXT,
  device_type TEXT, -- 'desktop', 'mobile', 'tablet'
  
  -- Timestamp
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Privacy (anonymized after 90 days)
  is_anonymized BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_ad_impressions_campaign ON ad_impressions(ad_campaign_id);
CREATE INDEX idx_ad_impressions_user ON ad_impressions(user_id);
CREATE INDEX idx_ad_impressions_viewed ON ad_impressions(viewed_at);

-- ============================================
-- AD_INTERACTIONS TABLE
-- ============================================
CREATE TABLE ad_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_impression_id UUID REFERENCES ad_impressions(id),
  
  interaction_type TEXT CHECK (interaction_type IN ('click', 'close', 'report', 'skip')) NOT NULL,
  
  -- Metadata
  clicked_at TIMESTAMPTZ DEFAULT NOW(),
  time_to_interaction_seconds INTEGER, -- How long before click/close
  
  -- Conversion tracking (if applicable)
  led_to_conversion BOOLEAN DEFAULT FALSE,
  conversion_value DECIMAL(10, 2)
);

CREATE INDEX idx_ad_interactions_impression ON ad_interactions(ad_impression_id);
CREATE INDEX idx_ad_interactions_type ON ad_interactions(interaction_type);

-- ============================================
-- SPONSORED_CONTENT TABLE
-- ============================================
CREATE TABLE sponsored_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Content
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT,
  destination_url TEXT NOT NULL,
  call_to_action TEXT, -- 'Learn More', 'Sign Now', etc.
  
  -- Campaign
  campaign_name TEXT NOT NULL,
  advertiser_name TEXT NOT NULL,
  
  -- Targeting
  target_categories TEXT[], -- Which petition categories to show on
  target_states TEXT[], -- Geographic targeting
  target_user_segments TEXT[], -- 'new_users', 'active_signers', etc.
  
  -- Budget & Bidding
  daily_budget DECIMAL(10, 2),
  cost_per_impression DECIMAL(6, 4),
  cost_per_click DECIMAL(6, 2),
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  
  -- Performance
  total_impressions INTEGER DEFAULT 0,
  total_clicks INTEGER DEFAULT 0,
  total_spend DECIMAL(10, 2) DEFAULT 0,
  
  -- Compliance
  is_political BOOLEAN DEFAULT FALSE, -- Political ads have restrictions
  requires_disclaimer BOOLEAN DEFAULT FALSE,
  disclaimer_text TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sponsored_content_active ON sponsored_content(is_active);
CREATE INDEX idx_sponsored_content_dates ON sponsored_content(start_date, end_date);

-- ============================================
-- AUDIT_LOGS TABLE
-- ============================================
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Actor
  user_id UUID REFERENCES users(id),
  actor_type TEXT, -- 'user', 'system', 'admin'
  
  -- Action
  action TEXT NOT NULL, -- 'created', 'updated', 'deleted', 'signed', 'verified'
  resource_type TEXT NOT NULL, -- 'petition', 'signature', 'user', etc.
  resource_id UUID,
  
  -- Details
  changes JSONB, -- Old and new values
  metadata JSONB, -- Additional context
  
  -- Context
  ip_address INET,
  user_agent TEXT,
  
  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

-- ============================================
-- ADDITIONAL USEFUL TABLES
-- ============================================

-- User sessions (for security tracking)
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  last_activity_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_user_sessions_expires ON user_sessions(expires_at);

-- Email notifications queue
CREATE TABLE email_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  email_type TEXT NOT NULL, -- 'petition_update', 'verification_complete', etc.
  recipient_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  body_text TEXT NOT NULL,
  
  -- Status
  status TEXT CHECK (status IN ('queued', 'sending', 'sent', 'failed', 'bounced')) DEFAULT 'queued',
  sent_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  
  -- Metadata
  template_data JSONB,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_email_queue_status ON email_queue(status);
CREATE INDEX idx_email_queue_user ON email_queue(user_id);
CREATE INDEX idx_email_queue_created ON email_queue(created_at);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE petitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE petition_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Users: Can only view/edit their own data
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Onboarding: Users can only see their own progress
CREATE POLICY "Users can view own onboarding" ON onboarding_progress
  FOR ALL USING (user_id = auth.uid());

-- Petitions: Public petitions visible to all, drafts only to creator
CREATE POLICY "Anyone can view active petitions" ON petitions
  FOR SELECT USING (
    status = 'active' OR 
    created_by = auth.uid()
  );

CREATE POLICY "Users can create petitions" ON petitions
  FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update own petitions" ON petitions
  FOR UPDATE USING (created_by = auth.uid());

-- Signatures: Users can view their own, public signatures visible to all
CREATE POLICY "Users can view own signatures" ON signatures
  FOR SELECT USING (
    user_id = auth.uid() OR 
    is_public = true
  );

CREATE POLICY "Verified users can sign petitions" ON signatures
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND verification_status = 'verified'
    )
  );

-- Organizations: Public info visible to all, admin functions restricted
CREATE POLICY "Anyone can view organizations" ON organizations
  FOR SELECT USING (true);

-- Audit logs: Users can view logs about their own actions
CREATE POLICY "Users can view own audit logs" ON audit_logs
  FOR SELECT USING (user_id = auth.uid());

-- ============================================
-- TRIGGERS
-- ============================================

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_petitions_updated_at BEFORE UPDATE ON petitions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Increment petition signature count on new signature
CREATE OR REPLACE FUNCTION increment_petition_signatures()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE petitions 
  SET current_signatures = current_signatures + 1 
  WHERE id = NEW.petition_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_signature_created
  AFTER INSERT ON signatures
  FOR EACH ROW
  EXECUTE FUNCTION increment_petition_signatures();

-- Decrement on signature revocation
CREATE OR REPLACE FUNCTION decrement_petition_signatures()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.revoked_at IS NOT NULL AND OLD.revoked_at IS NULL THEN
    UPDATE petitions 
    SET current_signatures = current_signatures - 1 
    WHERE id = NEW.petition_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_signature_revoked
  AFTER UPDATE ON signatures
  FOR EACH ROW
  EXECUTE FUNCTION decrement_petition_signatures();

-- ============================================
-- SEED DATA (Optional - for development)
-- ============================================

-- Insert sample government contacts
INSERT INTO government_contacts (full_name, title, office_name, email, jurisdiction_type, jurisdiction_name, state, is_active) VALUES
('Gavin Newsom', 'Governor', 'Office of the Governor', 'governor@gov.ca.gov', 'state', 'California', 'CA', true),
('London Breed', 'Mayor', 'Office of the Mayor', 'mayor@sfgov.org', 'city', 'San Francisco', 'CA', true);


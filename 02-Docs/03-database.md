-- potential layout for schema PostgreSQL method
--each user would be stored like so
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v2(),
    email TEXT UNIQUE,
    display_name TEXT,
    created_at TIMESTAMP DEFAULT NOW()

);

-- we could store petitions in this way
CREATE TABLE petitions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v2(),
    title TEXT NOT NULL,
    description TEXT,
    official_pdf_s3_key TEXT,  -- the identifier for each petition in object storage ts :)// matt can we buy AWS S3
    location JSONB,
    required_id_type TEXT,
    status TEXT DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT NOW()
);




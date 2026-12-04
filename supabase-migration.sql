-- Create applicants table
CREATE TABLE IF NOT EXISTS applicants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_number TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  supermarket TEXT NOT NULL,
  position TEXT NOT NULL,
  id_front_url TEXT NOT NULL,
  id_back_url TEXT NOT NULL,
  is_used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index on id_number for fast duplicate checks
CREATE INDEX IF NOT EXISTS idx_applicants_id_number ON applicants(id_number);

-- Create index on is_used for filtering
CREATE INDEX IF NOT EXISTS idx_applicants_is_used ON applicants(is_used);

-- Enable Row Level Security
ALTER TABLE applicants ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public inserts (for applications)
CREATE POLICY "Allow public inserts" ON applicants
  FOR INSERT WITH CHECK (true);

-- Policy: Allow public selects (for duplicate checks and admin view)
CREATE POLICY "Allow public selects" ON applicants
  FOR SELECT USING (true);

-- Policy: Allow public updates (for marking as used)
CREATE POLICY "Allow public updates" ON applicants
  FOR UPDATE USING (true);

-- Create storage bucket for ID photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('applicant-ids', 'applicant-ids', true)
ON CONFLICT (id) DO NOTHING;

-- Policy: Allow public uploads
CREATE POLICY "Allow public uploads" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'applicant-ids');

-- Policy: Allow public reads
CREATE POLICY "Allow public reads" ON storage.objects
  FOR SELECT USING (bucket_id = 'applicant-ids');

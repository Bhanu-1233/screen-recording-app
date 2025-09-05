-- Create storage bucket for video recordings
INSERT INTO storage.buckets (id, name, public) VALUES ('recordings', 'recordings', true);

-- Create recordings table for metadata
CREATE TABLE public.recordings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  filename TEXT NOT NULL,
  size BIGINT NOT NULL,
  duration INTEGER, -- in seconds
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  file_path TEXT NOT NULL,
  file_url TEXT -- will be populated after upload
);

-- Enable Row Level Security
ALTER TABLE public.recordings ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (since no auth required)
CREATE POLICY "Recordings are publicly readable" 
ON public.recordings 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert recordings" 
ON public.recordings 
FOR INSERT 
WITH CHECK (true);

-- Storage policies for public access
CREATE POLICY "Recording files are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'recordings');

CREATE POLICY "Anyone can upload recordings" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'recordings');

CREATE POLICY "Anyone can update recordings" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'recordings');
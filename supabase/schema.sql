-- ============================================================
-- StudyVault — Complete Supabase Schema
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- 0. Extensions
-- ─────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;  -- enables fast ILIKE / text search

-- ─────────────────────────────────────────────────────────────
-- 1. PROFILES table (mirrors auth.users)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username      TEXT UNIQUE,
  full_name     TEXT,
  avatar_url    TEXT,
  role          TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'contributor', 'admin')),
  bio           TEXT,
  university    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create a profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, username)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.raw_user_meta_data->>'username'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Keep updated_at fresh
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 2. RESOURCES table
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.resources (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           TEXT NOT NULL,
  description     TEXT,
  file_path       TEXT NOT NULL,             -- path inside the 'ebooks' storage bucket
  file_size       BIGINT,                    -- bytes
  file_type       TEXT,                      -- 'pdf' | 'epub'
  cover_url       TEXT,                      -- optional cover image URL
  category        TEXT NOT NULL CHECK (category IN ('notes', 'textbook', 'past_paper', 'summary')),
  subject         TEXT,
  course_code     TEXT,
  department      TEXT,
  university      TEXT,
  tags            TEXT[] DEFAULT '{}',
  download_count  INTEGER NOT NULL DEFAULT 0,
  view_count      INTEGER NOT NULL DEFAULT 0,
  uploader_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_approved     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER resources_updated_at
  BEFORE UPDATE ON public.resources
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- Full-text search index
CREATE INDEX IF NOT EXISTS resources_fts_idx
  ON public.resources
  USING GIN (
    to_tsvector('english',
      COALESCE(title, '') || ' ' ||
      COALESCE(description, '') || ' ' ||
      COALESCE(subject, '') || ' ' ||
      COALESCE(course_code, '') || ' ' ||
      COALESCE(department, '')
    )
  );

-- Trigram indexes for ILIKE search
CREATE INDEX IF NOT EXISTS resources_title_trgm ON public.resources USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS resources_course_code_trgm ON public.resources USING GIN (course_code gin_trgm_ops);

-- ─────────────────────────────────────────────────────────────
-- 3. DOWNLOAD LOGS table
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.download_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_id   UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  user_id       UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_hash       TEXT  -- anonymised IP for analytics
);

-- Trigger to increment download_count on resources
CREATE OR REPLACE FUNCTION public.increment_download_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.resources
  SET download_count = download_count + 1
  WHERE id = NEW.resource_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_download_logged
  AFTER INSERT ON public.download_logs
  FOR EACH ROW EXECUTE PROCEDURE public.increment_download_count();

-- ─────────────────────────────────────────────────────────────
-- 4. RATINGS table
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ratings (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_id UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  score       SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  review      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (resource_id, user_id)
);

CREATE TRIGGER ratings_updated_at
  BEFORE UPDATE ON public.ratings
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- View: average rating per resource
CREATE OR REPLACE VIEW public.resource_ratings AS
SELECT
  resource_id,
  ROUND(AVG(score)::NUMERIC, 1) AS avg_score,
  COUNT(*) AS rating_count
FROM public.ratings
GROUP BY resource_id;

-- ─────────────────────────────────────────────────────────────
-- 5. BOOKMARKS table
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, resource_id)
);

-- ─────────────────────────────────────────────────────────────
-- 6. ROW LEVEL SECURITY
-- ─────────────────────────────────────────────────────────────

-- PROFILES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone"
  ON public.profiles FOR SELECT
  USING (TRUE);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- RESOURCES
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved resources are viewable by everyone"
  ON public.resources FOR SELECT
  USING (is_approved = TRUE);

CREATE POLICY "Authenticated users can upload resources"
  ON public.resources FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = uploader_id);

CREATE POLICY "Users can update their own resources"
  ON public.resources FOR UPDATE
  TO authenticated
  USING (auth.uid() = uploader_id);

CREATE POLICY "Users can delete their own resources"
  ON public.resources FOR DELETE
  TO authenticated
  USING (auth.uid() = uploader_id);

-- DOWNLOAD_LOGS
ALTER TABLE public.download_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can log a download"
  ON public.download_logs FOR INSERT
  WITH CHECK (TRUE);

CREATE POLICY "Users can view their own download history"
  ON public.download_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- RATINGS
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ratings are viewable by everyone"
  ON public.ratings FOR SELECT
  USING (TRUE);

CREATE POLICY "Authenticated users can submit a rating"
  ON public.ratings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own rating"
  ON public.ratings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own rating"
  ON public.ratings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- BOOKMARKS
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own bookmarks"
  ON public.bookmarks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create bookmarks"
  ON public.bookmarks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own bookmarks"
  ON public.bookmarks FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- 7. STORAGE BUCKET CONFIGURATION
-- Run these via the Supabase SQL editor OR configure
-- manually in Storage > New Bucket
-- ─────────────────────────────────────────────────────────────

-- Create the public 'ebooks' bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ebooks',
  'ebooks',
  TRUE,
  52428800,  -- 50 MB limit per file
  ARRAY['application/pdf', 'application/epub+zip', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: anyone can read files in the ebooks bucket
CREATE POLICY "Public read access on ebooks bucket"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'ebooks');

-- Only authenticated users can upload to ebooks bucket
CREATE POLICY "Authenticated users can upload to ebooks bucket"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'ebooks' AND
    (storage.foldername(name))[1] = auth.uid()::TEXT
  );

-- Users can only update/delete their own files
CREATE POLICY "Users can update their own files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'ebooks' AND
    (storage.foldername(name))[1] = auth.uid()::TEXT
  );

CREATE POLICY "Users can delete their own files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'ebooks' AND
    (storage.foldername(name))[1] = auth.uid()::TEXT
  );

-- ─────────────────────────────────────────────────────────────
-- 8. SEED DATA (optional demo data — remove for production)
-- ─────────────────────────────────────────────────────────────

-- Uncomment and adapt to seed demo resources after creating real user accounts:
/*
INSERT INTO public.resources
  (title, description, file_path, file_type, category, subject, course_code, department, university, tags, uploader_id)
VALUES
  (
    'Introduction to Calculus — Complete Notes',
    'Comprehensive lecture notes covering limits, derivatives, and integrals for first-year students.',
    'demo/calculus-notes.pdf',
    'pdf',
    'notes',
    'Mathematics',
    'MAT101',
    'Science & Engineering',
    'University of Cape Town',
    ARRAY['calculus', 'maths', 'first year'],
    '<your-user-uuid>'
  );
*/

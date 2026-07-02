/*
# Create blogs table

## Summary
Creates a full-featured `blogs` table for the Content Publishing and Blog Management System.
Authenticated users can create, read, update, and delete their own blog posts. Published blogs
are publicly readable by anyone (including unauthenticated visitors).

## New Tables

### `blogs`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key, auto-generated |
| title | text | Required, max 255 chars |
| content | text | Full blog body, required |
| author_id | uuid | FK to auth.users, defaults to auth.uid() |
| author_name | text | Denormalized display name for public reads |
| category | text | Single category string |
| tags | text[] | Array of tag strings |
| cover_image | text | URL to cover image |
| status | text | 'draft' or 'published', default 'draft' |
| created_at | timestamptz | Auto-set on insert |
| updated_at | timestamptz | Auto-updated via trigger |

## Security

- RLS enabled on `blogs`
- SELECT: published blogs are readable by anyone (anon + authenticated); own drafts visible only to owner
- INSERT: authenticated users only, owner defaults to auth.uid()
- UPDATE: owner can update their own blogs
- DELETE: owner can delete their own blogs

## Additional

- Trigger: `set_blogs_updated_at` — updates `updated_at` on every row update
- Index on `author_id` for dashboard queries
- Index on `status` for public listing queries
*/

-- Create blogs table
CREATE TABLE IF NOT EXISTS blogs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  cover_image text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS blogs_author_id_idx ON blogs(author_id);
CREATE INDEX IF NOT EXISTS blogs_status_idx ON blogs(status);
CREATE INDEX IF NOT EXISTS blogs_created_at_idx ON blogs(created_at DESC);

-- updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_blogs_updated_at ON blogs;
CREATE TRIGGER set_blogs_updated_at
  BEFORE UPDATE ON blogs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Enable RLS
ALTER TABLE blogs ENABLE ROW LEVEL SECURITY;

-- SELECT: published posts visible to everyone; drafts visible only to owner
DROP POLICY IF EXISTS "blogs_select_published" ON blogs;
CREATE POLICY "blogs_select_published" ON blogs FOR SELECT
TO anon, authenticated
USING (status = 'published' OR (auth.uid() IS NOT NULL AND auth.uid() = author_id));

-- INSERT: authenticated users, owner = auth.uid() (enforced by default)
DROP POLICY IF EXISTS "blogs_insert_own" ON blogs;
CREATE POLICY "blogs_insert_own" ON blogs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = author_id);

-- UPDATE: owner only
DROP POLICY IF EXISTS "blogs_update_own" ON blogs;
CREATE POLICY "blogs_update_own" ON blogs FOR UPDATE
TO authenticated
USING (auth.uid() = author_id)
WITH CHECK (auth.uid() = author_id);

-- DELETE: owner only
DROP POLICY IF EXISTS "blogs_delete_own" ON blogs;
CREATE POLICY "blogs_delete_own" ON blogs FOR DELETE
TO authenticated
USING (auth.uid() = author_id);

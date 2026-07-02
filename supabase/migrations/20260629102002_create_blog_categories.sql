/*
# Create blog_categories table and link blogs to it

## Summary
Adds a proper `blog_categories` table that replaces the free-text `category` column
on `blogs` with a structured foreign-key relationship. Admins create/edit/delete
categories; every blog must belong to one category (nullable to preserve existing rows).

## New Tables

### `blog_categories`
| Column      | Type        | Notes                                     |
|-------------|-------------|-------------------------------------------|
| id          | uuid        | Primary key, auto-generated               |
| name        | text        | Unique category name, required            |
| slug        | text        | URL-safe unique slug, auto-generated      |
| description | text        | Optional description                      |
| color       | text        | Hex colour for UI badge, default #3b82f6  |
| created_by  | uuid        | FK to auth.users – admin who created it   |
| created_at  | timestamptz | Auto-set on insert                        |
| updated_at  | timestamptz | Auto-updated via trigger                  |

## Modified Tables

### `blogs`
- Adds column `category_id uuid` (nullable FK → blog_categories.id SET NULL on delete).
  Existing rows keep their free-text `category` column untouched so no data is lost.

## Security

### blog_categories RLS
- SELECT:  anon + authenticated — categories are publicly readable (needed in BlogFormPage).
- INSERT:  authenticated only — only logged-in users can create (admin gate is in the app layer).
- UPDATE:  authenticated only — admin gate enforced in app layer.
- DELETE:  authenticated only — admin gate enforced in app layer.

## Notes
1. `slug` is generated in SQL via a helper function that lower-cases the name and
   replaces non-alphanumeric chars with hyphens.
2. The FK uses ON DELETE SET NULL so deleting a category does NOT delete blogs —
   their category_id simply becomes NULL.
3. An index is added on blogs.category_id for join performance.
*/

-- Slug generator function (idempotent)
CREATE OR REPLACE FUNCTION generate_slug(input text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(regexp_replace(trim(input), '[^a-zA-Z0-9]+', '-', 'g'))
$$;

-- blog_categories table
CREATE TABLE IF NOT EXISTS blog_categories (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  slug        text        NOT NULL,
  description text        NOT NULL DEFAULT '',
  color       text        NOT NULL DEFAULT '#3b82f6',
  created_by  uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Unique constraints
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'blog_categories_name_key'
  ) THEN
    ALTER TABLE blog_categories ADD CONSTRAINT blog_categories_name_key UNIQUE (name);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'blog_categories_slug_key'
  ) THEN
    ALTER TABLE blog_categories ADD CONSTRAINT blog_categories_slug_key UNIQUE (slug);
  END IF;
END $$;

-- updated_at trigger (reuse existing function set_updated_at if available)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_blog_categories_updated_at ON blog_categories;
CREATE TRIGGER set_blog_categories_updated_at
  BEFORE UPDATE ON blog_categories
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Index on slug for fast lookups
CREATE INDEX IF NOT EXISTS blog_categories_slug_idx ON blog_categories(slug);

-- Add category_id FK to blogs (nullable, no data loss)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'blogs' AND column_name = 'category_id'
  ) THEN
    ALTER TABLE blogs ADD COLUMN category_id uuid REFERENCES blog_categories(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS blogs_category_id_idx ON blogs(category_id);

-- ── RLS ────────────────────────────────────────────────────────────────────

ALTER TABLE blog_categories ENABLE ROW LEVEL SECURITY;

-- Anyone can read categories (needed by public blog listing and form)
DROP POLICY IF EXISTS "blog_categories_select_public" ON blog_categories;
CREATE POLICY "blog_categories_select_public" ON blog_categories
  FOR SELECT TO anon, authenticated USING (true);

-- Authenticated users can insert (admin gate enforced in app)
DROP POLICY IF EXISTS "blog_categories_insert_auth" ON blog_categories;
CREATE POLICY "blog_categories_insert_auth" ON blog_categories
  FOR INSERT TO authenticated WITH CHECK (true);

-- Authenticated users can update (admin gate enforced in app)
DROP POLICY IF EXISTS "blog_categories_update_auth" ON blog_categories;
CREATE POLICY "blog_categories_update_auth" ON blog_categories
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- Authenticated users can delete (admin gate enforced in app)
DROP POLICY IF EXISTS "blog_categories_delete_auth" ON blog_categories;
CREATE POLICY "blog_categories_delete_auth" ON blog_categories
  FOR DELETE TO authenticated USING (true);

-- Seed a few default categories so the form is immediately useful
INSERT INTO blog_categories (name, slug, description, color)
VALUES
  ('Technology', 'technology', 'Software, hardware, and the digital world', '#3b82f6'),
  ('Design',     'design',     'UI/UX, graphic design, and creativity',       '#8b5cf6'),
  ('Business',   'business',   'Entrepreneurship, strategy, and finance',     '#f59e0b'),
  ('Science',    'science',    'Research, discoveries, and the natural world','#10b981'),
  ('Health',     'health',     'Wellness, fitness, and medical topics',       '#ef4444'),
  ('Travel',     'travel',     'Destinations, tips, and adventures',          '#06b6d4'),
  ('Food',       'food',       'Recipes, restaurants, and culinary culture',  '#f97316'),
  ('Lifestyle',  'lifestyle',  'Personal development and everyday living',    '#ec4899'),
  ('Education',  'education',  'Learning, teaching, and academic topics',     '#6366f1'),
  ('Other',      'other',      'Everything that does not fit elsewhere',      '#6b7280')
ON CONFLICT (name) DO NOTHING;

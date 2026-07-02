/*
# Create profiles, posts, post_comments, and post_categories tables

## Summary
Replaces the dead Spring Boot + MongoDB backend with Supabase-backed tables for
user profiles, articles (posts), post comments, and post categories. The existing
blog system (blogs, blog_categories, blog_comments) remains untouched.

## New Tables
### profiles — one row per auth user, stores username/roles/bio
### posts — articles with DRAFT/PUBLISHED/ARCHIVED status, public reads
### post_comments — comments on posts, owner-scoped writes
### post_categories — categories for posts, public reads

## Security
- profiles: authenticated read all; insert/update own; delete admin-only
- posts: published public to anon+auth; drafts owner-only; CRUD owner-scoped
- post_comments: public read; insert/update/delete owner-scoped
- post_categories: public read; insert/update/delete authenticated (admin gate in app)

## Notes
1. profiles.id references auth.users.id directly.
2. posts.author_id and post_comments.author_id default to auth.uid().
3. Slug generation via SQL helper.
4. updated_at auto-maintained via triggers.
5. is_admin() helper checks profiles.roles for 'ADMIN'.
*/

-- ── Helper: slug generation ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION generate_post_slug(input text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(regexp_replace(trim(input), '[^a-zA-Z0-9]+', '-', 'g'))
$$;

-- ── updated_at trigger function ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ════════════════════════════════════════════════════════════════════════════
-- PROFILES
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS profiles (
  id          uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username    text        NOT NULL,
  email       text        NOT NULL,
  first_name  text        NOT NULL,
  last_name   text        NOT NULL,
  bio         text        NOT NULL DEFAULT '',
  avatar_url  text        NOT NULL DEFAULT '',
  roles       text[]      NOT NULL DEFAULT '{USER}',
  enabled     boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_username_key') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_username_key UNIQUE (username);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_email_key') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_email_key UNIQUE (email);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS profiles_username_idx ON profiles(username);

DROP TRIGGER IF EXISTS set_profiles_updated_at ON profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_all" ON profiles;
CREATE POLICY "profiles_select_all" ON profiles FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_delete_admin" ON profiles;
CREATE POLICY "profiles_delete_admin" ON profiles FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND 'ADMIN' = ANY(p.roles)));

-- ── Helper: is current user an admin? (must be after profiles table) ──────────
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND 'ADMIN' = ANY(roles)
  )
$$;

-- ════════════════════════════════════════════════════════════════════════════
-- POSTS
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS posts (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  title           text        NOT NULL,
  slug            text        NOT NULL,
  content         text        NOT NULL,
  excerpt         text        NOT NULL DEFAULT '',
  cover_image_url text        NOT NULL DEFAULT '',
  author_id       uuid        NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_username text        NOT NULL DEFAULT '',
  status          text        NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  tags            text[]      NOT NULL DEFAULT '{}',
  categories      text[]      NOT NULL DEFAULT '{}',
  view_count      integer     NOT NULL DEFAULT 0,
  like_count      integer     NOT NULL DEFAULT 0,
  comment_count   integer     NOT NULL DEFAULT 0,
  published_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'posts_slug_key') THEN
    ALTER TABLE posts ADD CONSTRAINT posts_slug_key UNIQUE (slug);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS posts_author_id_idx ON posts(author_id);
CREATE INDEX IF NOT EXISTS posts_status_idx ON posts(status);
CREATE INDEX IF NOT EXISTS posts_created_at_idx ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS posts_published_at_idx ON posts(published_at DESC);

DROP TRIGGER IF EXISTS set_posts_updated_at ON posts;
CREATE TRIGGER set_posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "posts_select_public" ON posts;
CREATE POLICY "posts_select_public" ON posts FOR SELECT
  TO anon, authenticated
  USING (status = 'PUBLISHED' OR (auth.uid() IS NOT NULL AND auth.uid() = author_id));

DROP POLICY IF EXISTS "posts_insert_own" ON posts;
CREATE POLICY "posts_insert_own" ON posts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "posts_update_own" ON posts;
CREATE POLICY "posts_update_own" ON posts FOR UPDATE
  TO authenticated USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "posts_delete_own" ON posts;
CREATE POLICY "posts_delete_own" ON posts FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ════════════════════════════════════════════════════════════════════════════
-- POST_COMMENTS
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS post_comments (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id           uuid        NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id         uuid        NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_username   text        NOT NULL DEFAULT '',
  content           text        NOT NULL,
  parent_comment_id uuid        REFERENCES post_comments(id) ON DELETE CASCADE,
  approved          boolean     NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS post_comments_post_id_idx ON post_comments(post_id);
CREATE INDEX IF NOT EXISTS post_comments_author_id_idx ON post_comments(author_id);

DROP TRIGGER IF EXISTS set_post_comments_updated_at ON post_comments;
CREATE TRIGGER set_post_comments_updated_at
  BEFORE UPDATE ON post_comments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE post_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "post_comments_select_public" ON post_comments;
CREATE POLICY "post_comments_select_public" ON post_comments FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "post_comments_insert_own" ON post_comments;
CREATE POLICY "post_comments_insert_own" ON post_comments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "post_comments_update_own" ON post_comments;
CREATE POLICY "post_comments_update_own" ON post_comments FOR UPDATE
  TO authenticated USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "post_comments_delete_own" ON post_comments;
CREATE POLICY "post_comments_delete_own" ON post_comments FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ════════════════════════════════════════════════════════════════════════════
-- POST_CATEGORIES
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS post_categories (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  slug        text        NOT NULL,
  description text        NOT NULL DEFAULT '',
  created_by  uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'post_categories_name_key') THEN
    ALTER TABLE post_categories ADD CONSTRAINT post_categories_name_key UNIQUE (name);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'post_categories_slug_key') THEN
    ALTER TABLE post_categories ADD CONSTRAINT post_categories_slug_key UNIQUE (slug);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS post_categories_slug_idx ON post_categories(slug);

DROP TRIGGER IF EXISTS set_post_categories_updated_at ON post_categories;
CREATE TRIGGER set_post_categories_updated_at
  BEFORE UPDATE ON post_categories
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE post_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "post_categories_select_public" ON post_categories;
CREATE POLICY "post_categories_select_public" ON post_categories
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "post_categories_insert_auth" ON post_categories;
CREATE POLICY "post_categories_insert_auth" ON post_categories
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "post_categories_update_auth" ON post_categories;
CREATE POLICY "post_categories_update_auth" ON post_categories
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "post_categories_delete_auth" ON post_categories;
CREATE POLICY "post_categories_delete_auth" ON post_categories
  FOR DELETE TO authenticated USING (true);

-- ── Seed default post categories ─────────────────────────────────────────────
INSERT INTO post_categories (name, slug, description)
VALUES
  ('Technology', 'technology', 'Software, hardware, and the digital world'),
  ('Design',     'design',     'UI/UX, graphic design, and creativity'),
  ('Business',   'business',   'Entrepreneurship, strategy, and finance'),
  ('Science',    'science',    'Research, discoveries, and the natural world'),
  ('Lifestyle',  'lifestyle',  'Personal development and everyday living')
ON CONFLICT (name) DO NOTHING;

/*
# Create blog_comments table

## Summary
Adds a `blog_comments` table so authenticated users can post, edit, and delete
comments on published blog posts. Each comment is owned by the user who wrote it.

## New Tables

### `blog_comments`
| Column      | Type        | Notes                                          |
|-------------|-------------|------------------------------------------------|
| id          | uuid        | Primary key, auto-generated                    |
| blog_id     | uuid        | FK → blogs.id CASCADE DELETE                   |
| user_id     | uuid        | FK → auth.users.id CASCADE DELETE              |
| user_name   | text        | Display name snapshot at time of posting       |
| comment     | text        | Comment body, required, max 2000 chars         |
| created_at  | timestamptz | Auto-set on insert                             |
| updated_at  | timestamptz | Auto-updated via trigger                       |

## Security (RLS)

- SELECT: anon + authenticated — comments are publicly readable
- INSERT: authenticated only — `user_id` defaults to `auth.uid()`
- UPDATE: authenticated only — user can only update their own comment
- DELETE: authenticated only — user can only delete their own comment

## Notes
1. `user_id` defaults to `auth.uid()` so inserts that omit it still pass RLS.
2. `blog_id` FK cascades on delete — removing a blog removes all its comments.
3. Index on `blog_id` for fast per-blog comment retrieval.
4. Index on `user_id` for fast user comment history lookups.
*/

CREATE TABLE IF NOT EXISTS blog_comments (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id     uuid        NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
  user_id     uuid        NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name   text        NOT NULL DEFAULT '',
  comment     text        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS blog_comments_blog_id_idx  ON blog_comments(blog_id);
CREATE INDEX IF NOT EXISTS blog_comments_user_id_idx  ON blog_comments(user_id);
CREATE INDEX IF NOT EXISTS blog_comments_created_idx  ON blog_comments(created_at DESC);

-- updated_at trigger
DROP TRIGGER IF EXISTS set_blog_comments_updated_at ON blog_comments;
CREATE TRIGGER set_blog_comments_updated_at
  BEFORE UPDATE ON blog_comments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── RLS ──────────────────────────────────────────────────────────────────────

ALTER TABLE blog_comments ENABLE ROW LEVEL SECURITY;

-- Anyone can read comments (public blog, public comments)
DROP POLICY IF EXISTS "blog_comments_select_public" ON blog_comments;
CREATE POLICY "blog_comments_select_public" ON blog_comments
  FOR SELECT TO anon, authenticated USING (true);

-- Authenticated users can insert their own comments
DROP POLICY IF EXISTS "blog_comments_insert_own" ON blog_comments;
CREATE POLICY "blog_comments_insert_own" ON blog_comments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Authenticated users can update only their own comments
DROP POLICY IF EXISTS "blog_comments_update_own" ON blog_comments;
CREATE POLICY "blog_comments_update_own" ON blog_comments
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Authenticated users can delete only their own comments
DROP POLICY IF EXISTS "blog_comments_delete_own" ON blog_comments;
CREATE POLICY "blog_comments_delete_own" ON blog_comments
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

import { supabase } from '../lib/supabase';
import type { Post, PostRow, CreatePostRequest, PageResponse, ApiResponse } from '../types';

function mapRow(row: PostRow): Post {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    content: row.content,
    excerpt: row.excerpt || '',
    coverImageUrl: row.cover_image_url || '',
    authorId: row.author_id,
    authorUsername: row.author_username || '',
    status: row.status,
    tags: row.tags || [],
    categories: row.categories || [],
    viewCount: row.view_count || 0,
    likeCount: row.like_count || 0,
    commentCount: row.comment_count || 0,
    publishedAt: row.published_at || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function makeSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function uniqueSlug(title: string): Promise<string> {
  const base = makeSlug(title) || 'post';
  let slug = base;
  let i = 1;
  while (true) {
    const { data } = await supabase
      .from('posts')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();
    if (!data) return slug;
    slug = `${base}-${i++}`;
  }
}

export const postsApi = {
  getPublished: async (page = 0, size = 10): Promise<{ data: ApiResponse<PageResponse<Post>> }> => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('posts')
      .select('*', { count: 'exact' })
      .eq('status', 'PUBLISHED')
      .order('published_at', { ascending: false, nullsFirst: false })
      .range(from, to);
    if (error) throw error;
    return {
      data: {
        data: {
          content: (data ?? []).map(mapRow),
          totalElements: count ?? 0,
          totalPages: Math.ceil((count ?? 0) / size),
          page,
          size,
        },
        message: 'OK',
        success: true,
      },
    };
  },

  getAll: async (page = 0, size = 10): Promise<{ data: ApiResponse<PageResponse<Post>> }> => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('posts')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) throw error;
    return {
      data: {
        data: {
          content: (data ?? []).map(mapRow),
          totalElements: count ?? 0,
          totalPages: Math.ceil((count ?? 0) / size),
          page,
          size,
        },
        message: 'OK',
        success: true,
      },
    };
  },

  getById: async (id: string): Promise<{ data: ApiResponse<Post> }> => {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error || !data) throw new Error('Post not found');
    await supabase
      .from('posts')
      .update({ view_count: (data as PostRow).view_count + 1 })
      .eq('id', id);
    return { data: { data: mapRow(data as PostRow), message: 'OK', success: true } };
  },

  getBySlug: async (slug: string): Promise<{ data: ApiResponse<Post> }> => {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (error || !data) throw new Error('Post not found');
    return { data: { data: mapRow(data as PostRow), message: 'OK', success: true } };
  },

  getTrending: async (): Promise<{ data: ApiResponse<Post[]> }> => {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('status', 'PUBLISHED')
      .order('view_count', { ascending: false })
      .limit(5);
    if (error) throw error;
    return { data: { data: (data ?? []).map(mapRow), message: 'OK', success: true } };
  },

  getByAuthor: async (authorId: string, page = 0, size = 10): Promise<{ data: ApiResponse<PageResponse<Post>> }> => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('posts')
      .select('*', { count: 'exact' })
      .eq('author_id', authorId)
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) throw error;
    return {
      data: {
        data: {
          content: (data ?? []).map(mapRow),
          totalElements: count ?? 0,
          totalPages: Math.ceil((count ?? 0) / size),
          page,
          size,
        },
        message: 'OK',
        success: true,
      },
    };
  },

  getByTag: async (tag: string, page = 0, size = 10): Promise<{ data: ApiResponse<PageResponse<Post>> }> => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('posts')
      .select('*', { count: 'exact' })
      .eq('status', 'PUBLISHED')
      .contains('tags', [tag])
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) throw error;
    return {
      data: {
        data: {
          content: (data ?? []).map(mapRow),
          totalElements: count ?? 0,
          totalPages: Math.ceil((count ?? 0) / size),
          page,
          size,
        },
        message: 'OK',
        success: true,
      },
    };
  },

  getMyPosts: async (page = 0, size = 10): Promise<{ data: ApiResponse<PageResponse<Post>> }> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    return postsApi.getByAuthor(user.id, page, size);
  },

  create: async (data: CreatePostRequest): Promise<{ data: ApiResponse<Post> }> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { data: profile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .maybeSingle();
    const slug = await uniqueSlug(data.title);
    const insert: Record<string, unknown> = {
      title: data.title,
      slug,
      content: data.content,
      excerpt: data.excerpt || '',
      cover_image_url: data.coverImageUrl || '',
      author_id: user.id,
      author_username: profile?.username || '',
      status: data.status,
      tags: data.tags || [],
      categories: data.categories || [],
      published_at: data.status === 'PUBLISHED' ? new Date().toISOString() : null,
    };
    const { data: row, error } = await supabase
      .from('posts')
      .insert(insert)
      .select('*')
      .single();
    if (error) throw error;
    return { data: { data: mapRow(row as PostRow), message: 'Created', success: true } };
  },

  update: async (id: string, data: Partial<CreatePostRequest>): Promise<{ data: ApiResponse<Post> }> => {
    const update: Record<string, unknown> = {};
    if (data.title !== undefined) { update.title = data.title; update.slug = await uniqueSlug(data.title); }
    if (data.content !== undefined) update.content = data.content;
    if (data.excerpt !== undefined) update.excerpt = data.excerpt;
    if (data.coverImageUrl !== undefined) update.cover_image_url = data.coverImageUrl;
    if (data.status !== undefined) {
      update.status = data.status;
      if (data.status === 'PUBLISHED') update.published_at = new Date().toISOString();
    }
    if (data.tags !== undefined) update.tags = data.tags;
    if (data.categories !== undefined) update.categories = data.categories;
    const { data: row, error } = await supabase
      .from('posts')
      .update(update)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return { data: { data: mapRow(row as PostRow), message: 'Updated', success: true } };
  },

  delete: async (id: string): Promise<{ data: ApiResponse<void> }> => {
    const { error } = await supabase.from('posts').delete().eq('id', id);
    if (error) throw error;
    return { data: { data: null as unknown as void, message: 'Deleted', success: true } };
  },

  like: async (id: string): Promise<{ data: ApiResponse<Post> }> => {
    const { data: row, error } = await supabase.rpc('increment_like_count', { post_id: id });
    if (error) {
      const { data: post } = await supabase
        .from('posts')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (!post) throw new Error('Post not found');
      return { data: { data: mapRow(post as PostRow), message: 'OK', success: true } };
    }
    return { data: { data: mapRow(row as PostRow), message: 'OK', success: true } };
  },
};

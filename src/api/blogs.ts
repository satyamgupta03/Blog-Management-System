import { supabase } from '../lib/supabase';
import type { Blog, BlogFormData, BlogStatus } from '../types';

export const blogsApi = {
  /** All published blogs — public */
  getPublished: async (page = 0, size = 9) => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('blogs')
      .select('*', { count: 'exact' })
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) throw error;
    return { data: data as Blog[], count: count ?? 0 };
  },

  /** Single blog by id */
  getById: async (id: string) => {
    const { data, error } = await supabase
      .from('blogs')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data as Blog | null;
  },

  /** Current user's blogs (all statuses) */
  getMyBlogs: async (userId: string, page = 0, size = 10) => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('blogs')
      .select('*', { count: 'exact' })
      .eq('author_id', userId)
      .order('updated_at', { ascending: false })
      .range(from, to);
    if (error) throw error;
    return { data: data as Blog[], count: count ?? 0 };
  },

  /** Create a new blog */
  create: async (form: BlogFormData, authorId: string, authorName: string) => {
    const { data, error } = await supabase
      .from('blogs')
      .insert({
        title: form.title,
        content: form.content,
        category: form.category,
        category_id: form.category_id ?? null,
        tags: form.tags,
        cover_image: form.cover_image,
        status: form.status,
        author_id: authorId,
        author_name: authorName,
      })
      .select()
      .single();
    if (error) throw error;
    return data as Blog;
  },

  /** Update a blog */
  update: async (id: string, form: Partial<BlogFormData>) => {
    const { data, error } = await supabase
      .from('blogs')
      .update({
        title: form.title,
        content: form.content,
        category: form.category,
        category_id: form.category_id ?? null,
        tags: form.tags,
        cover_image: form.cover_image,
        status: form.status,
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as Blog;
  },

  /** Publish a blog */
  publish: async (id: string) => {
    const { data, error } = await supabase
      .from('blogs')
      .update({ status: 'published' as BlogStatus })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as Blog;
  },

  /** Revert to draft */
  unpublish: async (id: string) => {
    const { data, error } = await supabase
      .from('blogs')
      .update({ status: 'draft' as BlogStatus })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as Blog;
  },

  /** Hard delete */
  delete: async (id: string) => {
    const { error } = await supabase.from('blogs').delete().eq('id', id);
    if (error) throw error;
  },

  /** Blogs by category_id — public */
  getByCategoryId: async (categoryId: string, page = 0, size = 9) => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('blogs')
      .select('*', { count: 'exact' })
      .eq('status', 'published')
      .eq('category_id', categoryId)
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) throw error;
    return { data: data as Blog[], count: count ?? 0 };
  },

  /** Blogs by category name (legacy fallback) */
  getByCategory: async (category: string, page = 0, size = 9) => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('blogs')
      .select('*', { count: 'exact' })
      .eq('status', 'published')
      .eq('category', category)
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) throw error;
    return { data: data as Blog[], count: count ?? 0 };
  },
};

export type BlogSortField = 'created_at' | 'title' | 'author_name';
export type SortDirection = 'asc' | 'desc';

export interface BlogSearchParams {
  query?: string;
  categoryId?: string | null;
  author?: string;
  tag?: string;
  sort?: BlogSortField;
  direction?: SortDirection;
  page?: number;
  size?: number;
}

export interface BlogSearchResult {
  data: Blog[];
  count: number;
}

/** Server-side search across title, category, author, and tags with sort + pagination */
export const blogSearchApi = {
  search: async (params: BlogSearchParams = {}): Promise<BlogSearchResult> => {
    const {
      query = '',
      categoryId = null,
      author = '',
      tag = '',
      sort = 'created_at',
      direction = 'desc',
      page = 0,
      size = 9,
    } = params;

    let q = supabase
      .from('blogs')
      .select('*', { count: 'exact' })
      .eq('status', 'published');

    if (categoryId) q = q.eq('category_id', categoryId);

    const titleQ = query.trim();
    if (titleQ) q = q.ilike('title', `%${titleQ}%`);

    const authorQ = author.trim();
    if (authorQ) q = q.ilike('author_name', `%${authorQ}%`);

    const tagQ = tag.trim();
    if (tagQ) q = q.contains('tags', [tagQ]);

    q = q.order(sort, { ascending: direction === 'asc' });

    const from = page * size;
    const to = from + size - 1;
    q = q.range(from, to);

    const { data, error, count } = await q;
    if (error) throw error;
    return { data: (data ?? []) as Blog[], count: count ?? 0 };
  },
};

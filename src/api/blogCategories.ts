import { supabase } from '../lib/supabase';
import type { BlogCategory, BlogCategoryFormData } from '../types';

export const blogCategoriesApi = {
  /** All categories — public */
  getAll: async (): Promise<BlogCategory[]> => {
    const { data, error } = await supabase
      .from('blog_categories')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return (data ?? []) as BlogCategory[];
  },

  /** Single category by id */
  getById: async (id: string): Promise<BlogCategory | null> => {
    const { data, error } = await supabase
      .from('blog_categories')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data as BlogCategory | null;
  },

  /** Single category by slug */
  getBySlug: async (slug: string): Promise<BlogCategory | null> => {
    const { data, error } = await supabase
      .from('blog_categories')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;
    return data as BlogCategory | null;
  },

  /** Create (admin only — enforced in app layer) */
  create: async (form: BlogCategoryFormData, createdBy: string): Promise<BlogCategory> => {
    const slug = form.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const { data, error } = await supabase
      .from('blog_categories')
      .insert({
        name: form.name.trim(),
        slug,
        description: form.description.trim(),
        color: form.color,
        created_by: createdBy,
      })
      .select()
      .single();
    if (error) throw error;
    return data as BlogCategory;
  },

  /** Update (admin only — enforced in app layer) */
  update: async (id: string, form: BlogCategoryFormData): Promise<BlogCategory> => {
    const slug = form.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const { data, error } = await supabase
      .from('blog_categories')
      .update({
        name: form.name.trim(),
        slug,
        description: form.description.trim(),
        color: form.color,
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as BlogCategory;
  },

  /** Delete (admin only — enforced in app layer) */
  delete: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('blog_categories')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  /** Count blogs per category */
  getBlogCounts: async (): Promise<Record<string, number>> => {
    const { data, error } = await supabase
      .from('blogs')
      .select('category_id')
      .not('category_id', 'is', null);
    if (error) return {};
    const counts: Record<string, number> = {};
    (data ?? []).forEach((row: { category_id: string | null }) => {
      if (row.category_id) {
        counts[row.category_id] = (counts[row.category_id] ?? 0) + 1;
      }
    });
    return counts;
  },
};

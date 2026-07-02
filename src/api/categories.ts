import { supabase } from '../lib/supabase';
import type { Category, PostCategoryRow, ApiResponse } from '../types';

function mapRow(row: PostCategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function makeSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const categoriesApi = {
  getAll: async (): Promise<{ data: ApiResponse<Category[]> }> => {
    const { data, error } = await supabase
      .from('post_categories')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return { data: { data: (data ?? []).map(mapRow), message: 'OK', success: true } };
  },

  getById: async (id: string): Promise<{ data: ApiResponse<Category> }> => {
    const { data, error } = await supabase
      .from('post_categories')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error || !data) throw new Error('Category not found');
    return { data: { data: mapRow(data as PostCategoryRow), message: 'OK', success: true } };
  },

  create: async (data: { name: string; description?: string }): Promise<{ data: ApiResponse<Category> }> => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: row, error } = await supabase
      .from('post_categories')
      .insert({
        name: data.name.trim(),
        slug: makeSlug(data.name),
        description: data.description?.trim() || '',
        created_by: user?.id || null,
      })
      .select('*')
      .single();
    if (error) throw error;
    return { data: { data: mapRow(row as PostCategoryRow), message: 'Created', success: true } };
  },

  delete: async (id: string): Promise<{ data: ApiResponse<void> }> => {
    const { error } = await supabase.from('post_categories').delete().eq('id', id);
    if (error) throw error;
    return { data: { data: null as unknown as void, message: 'Deleted', success: true } };
  },
};

import { supabase } from '../lib/supabase';
import type { BlogComment } from '../types';

export const blogCommentsApi = {
  /** All comments for a blog, ordered oldest-first */
  getByBlogId: async (blogId: string): Promise<BlogComment[]> => {
    const { data, error } = await supabase
      .from('blog_comments')
      .select('*')
      .eq('blog_id', blogId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []) as BlogComment[];
  },

  /** Post a new comment */
  create: async (blogId: string, userId: string, userName: string, comment: string): Promise<BlogComment> => {
    const { data, error } = await supabase
      .from('blog_comments')
      .insert({ blog_id: blogId, user_id: userId, user_name: userName, comment: comment.trim() })
      .select()
      .single();
    if (error) throw error;
    return data as BlogComment;
  },

  /** Edit own comment */
  update: async (id: string, comment: string): Promise<BlogComment> => {
    const { data, error } = await supabase
      .from('blog_comments')
      .update({ comment: comment.trim() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as BlogComment;
  },

  /** Delete own comment */
  delete: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('blog_comments')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  /** Count comments for a blog */
  countByBlogId: async (blogId: string): Promise<number> => {
    const { count, error } = await supabase
      .from('blog_comments')
      .select('id', { count: 'exact', head: true })
      .eq('blog_id', blogId);
    if (error) return 0;
    return count ?? 0;
  },
};

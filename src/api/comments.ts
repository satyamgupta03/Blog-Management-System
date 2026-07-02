import { supabase } from '../lib/supabase';
import type { Comment, PostCommentRow, PageResponse, ApiResponse } from '../types';

function mapRow(row: PostCommentRow): Comment {
  return {
    id: row.id,
    postId: row.post_id,
    authorId: row.author_id,
    authorUsername: row.author_username || '',
    content: row.content,
    parentCommentId: row.parent_comment_id || undefined,
    approved: row.approved,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const commentsApi = {
  getByPost: async (postId: string, page = 0, size = 20): Promise<{ data: ApiResponse<PageResponse<Comment>> }> => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('post_comments')
      .select('*', { count: 'exact' })
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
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

  create: async (postId: string, data: { content: string; parentCommentId?: string }): Promise<{ data: ApiResponse<Comment> }> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { data: profile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .maybeSingle();
    const { data: row, error } = await supabase
      .from('post_comments')
      .insert({
        post_id: postId,
        author_id: user.id,
        author_username: profile?.username || '',
        content: data.content,
        parent_comment_id: data.parentCommentId || null,
      })
      .select('*')
      .single();
    if (error) throw error;
    return { data: { data: mapRow(row as PostCommentRow), message: 'Created', success: true } };
  },

  delete: async (_postId: string, commentId: string): Promise<{ data: ApiResponse<void> }> => {
    const { error } = await supabase.from('post_comments').delete().eq('id', commentId);
    if (error) throw error;
    return { data: { data: null as unknown as void, message: 'Deleted', success: true } };
  },
};

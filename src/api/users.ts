import { supabase } from '../lib/supabase';
import type { User, UpdateProfileRequest, PageResponse } from '../types';

function mapRow(row: Record<string, unknown>): User {
  return {
    id: row.id as string,
    username: row.username as string,
    email: row.email as string,
    firstName: row.first_name as string,
    lastName: row.last_name as string,
    bio: (row.bio as string) || '',
    avatarUrl: (row.avatar_url as string) || '',
    roles: (row.roles as string[]) || ['USER'],
    enabled: row.enabled as boolean,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export const usersApi = {
  getMe: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();
    if (error || !data) throw new Error('Profile not found');
    return { data: { data: mapRow(data), message: 'OK', success: true } };
  },

  updateMe: async (data: UpdateProfileRequest) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const update: Record<string, unknown> = {};
    if (data.firstName !== undefined) update.first_name = data.firstName;
    if (data.lastName !== undefined) update.last_name = data.lastName;
    if (data.email !== undefined) update.email = data.email;
    if (data.bio !== undefined) update.bio = data.bio;
    if (data.avatarUrl !== undefined) update.avatar_url = data.avatarUrl;

    if (data.currentPassword && data.newPassword) {
      const { error: pwError } = await supabase.auth.updateUser({
        password: data.newPassword,
      });
      if (pwError) throw pwError;
    }

    if (Object.keys(update).length > 0) {
      const { data: updated, error } = await supabase
        .from('profiles')
        .update(update)
        .eq('id', user.id)
        .select('*')
        .maybeSingle();
      if (error || !updated) throw new Error('Failed to update profile');
      return { data: { data: mapRow(updated), message: 'OK', success: true } };
    }

    const { data: existing } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();
    return { data: { data: mapRow(existing!), message: 'OK', success: true } };
  },

  getById: async (id: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error || !data) throw new Error('User not found');
    return { data: { data: mapRow(data), message: 'OK', success: true } };
  },

  getAll: async (page = 0, size = 10): Promise<{ data: { data: PageResponse<User> } }> => {
    const from = page * size;
    const to = from + size - 1;
    const { data, error, count } = await supabase
      .from('profiles')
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
      },
    };
  },

  delete: async (id: string) => {
    const { error } = await supabase.from('profiles').delete().eq('id', id);
    if (error) throw error;
    return { data: { data: null, message: 'User deleted', success: true } };
  },

  assignRole: async (id: string, role: string) => {
    const { data: profile, error: fetchErr } = await supabase
      .from('profiles')
      .select('roles')
      .eq('id', id)
      .maybeSingle();
    if (fetchErr || !profile) throw new Error('User not found');
    const roles = (profile.roles as string[]) || ['USER'];
    if (!roles.includes(role)) roles.push(role);
    const { data, error } = await supabase
      .from('profiles')
      .update({ roles })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error || !data) throw new Error('Failed to assign role');
    return { data: { data: mapRow(data), message: 'OK', success: true } };
  },

  removeRole: async (id: string, role: string) => {
    const { data: profile, error: fetchErr } = await supabase
      .from('profiles')
      .select('roles')
      .eq('id', id)
      .maybeSingle();
    if (fetchErr || !profile) throw new Error('User not found');
    const roles = ((profile.roles as string[]) || ['USER']).filter(r => r !== role);
    if (roles.length === 0) roles.push('USER');
    const { data, error } = await supabase
      .from('profiles')
      .update({ roles })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error || !data) throw new Error('Failed to remove role');
    return { data: { data: mapRow(data), message: 'OK', success: true } };
  },
};

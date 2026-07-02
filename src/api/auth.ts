import { supabase } from '../lib/supabase';
import type { AuthResponse } from '../types';

function makeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const authApi = {
  register: async (data: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }): Promise<{ data: AuthResponse }> => {
    const { data: signUpData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
    });
    if (error) throw error;
    const su = signUpData.user;
    if (!su) throw new Error('Registration failed — no user returned');

    const { error: profileError } = await supabase.from('profiles').insert({
      id: su.id,
      username: data.username,
      email: data.email,
      first_name: data.firstName,
      last_name: data.lastName,
      roles: ['USER'],
      enabled: true,
    });
    if (profileError) throw profileError;

    const { data: sessionData } = await supabase.auth.getSession();
    return {
      data: {
        token: sessionData.session?.access_token ?? '',
        type: 'Bearer',
        id: su.id,
        username: data.username,
        email: data.email,
        roles: ['USER'],
      },
    };
  },

  login: async (data: {
    usernameOrEmail: string;
    password: string;
  }): Promise<{ data: AuthResponse }> => {
    const email = data.usernameOrEmail.includes('@')
      ? data.usernameOrEmail
      : await (async () => {
          const { data: profile, error } = await supabase
            .from('profiles')
            .select('email')
            .eq('username', data.usernameOrEmail)
            .maybeSingle();
          if (error || !profile) throw new Error('User not found');
          return profile.email;
        })();

    const { data: signInData, error } = await supabase.auth.signInWithPassword({
      email,
      password: data.password,
    });
    if (error) throw error;

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', signInData.user.id)
      .maybeSingle();
    if (profileError || !profile) throw new Error('Profile not found');

    return {
      data: {
        token: signInData.session?.access_token ?? '',
        type: 'Bearer',
        id: signInData.user.id,
        username: profile.username,
        email: profile.email,
        roles: profile.roles,
      },
    };
  },
};

export { makeSlug };

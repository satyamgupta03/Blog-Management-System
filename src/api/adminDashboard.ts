import { supabase } from '../lib/supabase';
import type { AdminDashboard, ApiResponse } from '../types';

export const adminDashboardApi = {
  getDashboard: async (): Promise<{ data: ApiResponse<AdminDashboard> }> => {
    const [usersRes, blogsRes, publishedBlogsRes, draftBlogsRes] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('blogs').select('id', { count: 'exact', head: true }),
      supabase.from('blogs').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('blogs').select('id', { count: 'exact', head: true }).eq('status', 'draft'),
    ]);

    const totalUsers = usersRes.count ?? 0;
    const totalBlogs = blogsRes.count ?? 0;
    const publishedBlogs = publishedBlogsRes.count ?? 0;
    const draftBlogs = draftBlogsRes.count ?? 0;

    const { data: blogRows } = await supabase
      .from('blogs')
      .select('category_id, author_id, author_name, created_at');

    const catCounts: Record<string, number> = {};
    const authorCounts: Record<string, { authorId: string; authorUsername: string; count: number }> = {};
    const monthlyCounts: Record<string, number> = {};

    (blogRows ?? []).forEach((row: Record<string, unknown>) => {
      const catId = row.category_id as string | null;
      if (catId) catCounts[catId] = (catCounts[catId] ?? 0) + 1;
      const aId = row.author_id as string;
      const aName = (row.author_name as string) || aId;
      if (!authorCounts[aId]) authorCounts[aId] = { authorId: aId, authorUsername: aName, count: 0 };
      authorCounts[aId].count++;
      const created = row.created_at as string;
      const ym = created.slice(0, 7);
      monthlyCounts[ym] = (monthlyCounts[ym] ?? 0) + 1;
    });

    const { data: userRows } = await supabase
      .from('profiles')
      .select('created_at');
    const monthlyUserCounts: Record<string, number> = {};
    (userRows ?? []).forEach((row: Record<string, unknown>) => {
      const ym = (row.created_at as string).slice(0, 7);
      monthlyUserCounts[ym] = (monthlyUserCounts[ym] ?? 0) + 1;
    });

    const { data: catRows } = await supabase
      .from('blog_categories')
      .select('id, name');
    const catNameMap: Record<string, string> = {};
    (catRows ?? []).forEach((c: Record<string, unknown>) => {
      catNameMap[c.id as string] = c.name as string;
    });

    const topCategories = Object.entries(catCounts)
      .map(([catId, count]) => ({ category: catNameMap[catId] || catId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const mostActiveAuthors = Object.values(authorCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const now = new Date();
    const months: string[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    const monthlyBlogPosts = months.map(m => ({ month: m, count: monthlyCounts[m] ?? 0 }));
    const monthlyUserRegistrations = months.map(m => ({ month: m, count: monthlyUserCounts[m] ?? 0 }));

    return {
      data: {
        data: {
          totalUsers,
          totalBlogs,
          publishedBlogs,
          draftBlogs,
          topCategories,
          mostActiveAuthors,
          monthlyBlogPosts,
          monthlyUserRegistrations,
        } as AdminDashboard,
        message: 'OK',
        success: true,
      },
    };
  },
};

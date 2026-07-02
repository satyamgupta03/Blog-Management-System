import { supabase } from '../lib/supabase';
import type {
  ApiResponse,
  ReportAuthorStats,
  ReportAverageComments,
  ReportActiveUser,
  ReportCategoryBlogCount,
  ReportCommentedBlog,
  ReportMonthlyBlogCount,
  ReportRecentBlog,
  ReportTrendingBlog,
  ReportsSummary,
} from '../types';

export const reportsApi = {
  getSummary: async (): Promise<{ data: ApiResponse<ReportsSummary> }> => {
    const { data: blogs } = await supabase
      .from('blogs')
      .select('id, title, author_id, author_name, category_id, status, view_count, like_count, created_at, published_at, cover_image');
    const { data: blogCats } = await supabase.from('blog_categories').select('id, name');
    const { data: comments } = await supabase.from('blog_comments').select('blog_id, user_id, created_at');
    const { data: profiles } = await supabase.from('profiles').select('id, username, created_at');

    const blogRows = (blogs ?? []) as Record<string, unknown>[];
    const catRows = (blogCats ?? []) as Record<string, unknown>[];
    const commentRows = (comments ?? []) as Record<string, unknown>[];
    const profileRows = (profiles ?? []) as Record<string, unknown>[];

    const catNameMap: Record<string, string> = {};
    catRows.forEach(c => { catNameMap[c.id as string] = c.name as string; });

    // 1. Blogs per category
    const catCounts: Record<string, number> = {};
    blogRows.forEach(b => {
      const catId = b.category_id as string | null;
      if (catId) catCounts[catId] = (catCounts[catId] ?? 0) + 1;
    });
    const blogsPerCategory: ReportCategoryBlogCount[] = Object.entries(catCounts)
      .map(([catId, count]) => ({ category: catNameMap[catId] || catId, count }))
      .sort((a, b) => b.count - a.count);

    // 2. Top authors
    const authorStats: Record<string, { authorId: string; authorUsername: string; blogCount: number; totalViews: number; totalLikes: number }> = {};
    blogRows.forEach(b => {
      const aId = b.author_id as string;
      const aName = (b.author_name as string) || aId;
      if (!authorStats[aId]) authorStats[aId] = { authorId: aId, authorUsername: aName, blogCount: 0, totalViews: 0, totalLikes: 0 };
      authorStats[aId].blogCount++;
      authorStats[aId].totalViews += (b.view_count as number) || 0;
      authorStats[aId].totalLikes += (b.like_count as number) || 0;
    });
    const topAuthors: ReportAuthorStats[] = Object.values(authorStats)
      .sort((a, b) => b.blogCount - a.blogCount)
      .slice(0, 10);

    // 3. Most commented blogs
    const commentCounts: Record<string, number> = {};
    commentRows.forEach(c => {
      const bid = c.blog_id as string;
      commentCounts[bid] = (commentCounts[bid] ?? 0) + 1;
    });
    const mostCommentedBlogs: ReportCommentedBlog[] = blogRows
      .map(b => ({
        postId: b.id as string,
        title: b.title as string,
        authorUsername: (b.author_name as string) || '',
        commentCount: commentCounts[b.id as string] ?? 0,
        viewCount: (b.view_count as number) || 0,
      }))
      .filter(b => b.commentCount > 0)
      .sort((a, b) => b.commentCount - a.commentCount)
      .slice(0, 10);

    // 4. Monthly published blogs
    const now = new Date();
    const months: string[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    const monthlyPubCounts: Record<string, number> = {};
    blogRows.forEach(b => {
      if (b.status === 'published' && b.published_at) {
        const ym = (b.published_at as string).slice(0, 7);
        monthlyPubCounts[ym] = (monthlyPubCounts[ym] ?? 0) + 1;
      }
    });
    const monthlyPublishedBlogs: ReportMonthlyBlogCount[] = months.map(m => ({ month: m, count: monthlyPubCounts[m] ?? 0 }));

    // 5. Active users (activity score = comments×2 + blogs×3)
    const userCommentCounts: Record<string, number> = {};
    commentRows.forEach(c => {
      const uid = c.user_id as string;
      userCommentCounts[uid] = (userCommentCounts[uid] ?? 0) + 1;
    });
    const userBlogCounts: Record<string, number> = {};
    blogRows.forEach(b => {
      const uid = b.author_id as string;
      userBlogCounts[uid] = (userBlogCounts[uid] ?? 0) + 1;
    });
    const activeUsers: ReportActiveUser[] = profileRows.map(p => {
      const uid = p.id as string;
      const score = (userCommentCounts[uid] ?? 0) * 2 + (userBlogCounts[uid] ?? 0) * 3;
      return { userId: uid, username: p.username as string, activityScore: score };
    }).filter(u => u.activityScore > 0).sort((a, b) => b.activityScore - a.activityScore).slice(0, 10);

    // 6. Average comments per blog
    const totalBlogs = blogRows.length;
    const totalComments = commentRows.length;
    const averageCommentsPerBlog: ReportAverageComments = {
      totalBlogs,
      totalComments,
      average: totalBlogs > 0 ? totalComments / totalBlogs : 0,
    };

    // 7. Trending blogs (views + likes×2 + comments×3)
    const trendingBlogs: ReportTrendingBlog[] = blogRows
      .filter(b => b.status === 'published')
      .map(b => ({
        postId: b.id as string,
        title: b.title as string,
        viewCount: (b.view_count as number) || 0,
        likeCount: (b.like_count as number) || 0,
        commentCount: commentCounts[b.id as string] ?? 0,
        trendingScore: ((b.view_count as number) || 0) + ((b.like_count as number) || 0) * 2 + (commentCounts[b.id as string] ?? 0) * 3,
      }))
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, 10);

    // 8. Recently published blogs
    const recentlyPublishedBlogs: ReportRecentBlog[] = blogRows
      .filter(b => b.status === 'published' && b.published_at)
      .sort((a, b) => new Date(b.published_at as string).getTime() - new Date(a.published_at as string).getTime())
      .slice(0, 10)
      .map(b => ({
        postId: b.id as string,
        title: b.title as string,
        authorUsername: (b.author_name as string) || '',
        publishedAt: b.published_at as string,
        viewCount: (b.view_count as number) || 0,
        coverImageUrl: (b.cover_image as string) || '',
      }));

    return {
      data: {
        data: {
          blogsPerCategory,
          topAuthors,
          mostCommentedBlogs,
          monthlyPublishedBlogs,
          activeUsers,
          averageCommentsPerBlog,
          trendingBlogs,
          recentlyPublishedBlogs,
        } as ReportsSummary,
        message: 'OK',
        success: true,
      },
    };
  },

  blogsPerCategory: () => supabase.from('blog_categories').select('*'),
  topAuthors: (_limit = 10) => supabase.from('profiles').select('*'),
  mostCommentedBlogs: (_limit = 10) => supabase.from('blogs').select('*'),
  monthlyPublishedBlogs: () => supabase.from('blogs').select('*'),
  activeUsers: (_limit = 10) => supabase.from('profiles').select('*'),
  averageCommentsPerBlog: () => supabase.from('blogs').select('*'),
  trendingBlogs: (_limit = 10) => supabase.from('blogs').select('*'),
  recentlyPublishedBlogs: (_limit = 10) => supabase.from('blogs').select('*'),
};

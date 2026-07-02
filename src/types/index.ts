export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  bio?: string;
  avatarUrl?: string;
  roles: string[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  type: string;
  id: string;
  username: string;
  email: string;
  roles: string[];
}

/** Raw row shape from the Supabase `profiles` table (snake_case) */
export interface ProfileRow {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  bio: string;
  avatar_url: string;
  roles: string[];
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

/** Raw row shape from the Supabase `posts` table (snake_case) */
export interface PostRow {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  cover_image_url: string;
  author_id: string;
  author_username: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  tags: string[];
  categories: string[];
  view_count: number;
  like_count: number;
  comment_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Raw row shape from the Supabase `post_comments` table (snake_case) */
export interface PostCommentRow {
  id: string;
  post_id: string;
  author_id: string;
  author_username: string;
  content: string;
  parent_comment_id: string | null;
  approved: boolean;
  created_at: string;
  updated_at: string;
}

/** Raw row shape from the Supabase `post_categories` table (snake_case) */
export interface PostCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  coverImageUrl?: string;
  authorId: string;
  authorUsername: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  tags: string[];
  categories: string[];
  viewCount: number;
  likeCount: number;
  commentCount: number;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  authorUsername: string;
  content: string;
  parentCommentId?: string;
  approved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first?: boolean;
  last?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}

export interface CreatePostRequest {
  title: string;
  content: string;
  excerpt?: string;
  coverImageUrl?: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  tags: string[];
  categories: string[];
}

// ─── Blog Categories (Supabase-backed) ──────────────────────────────────────

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlogCategoryFormData {
  name: string;
  description: string;
  color: string;
}

// ─── Blog (Supabase-backed) ─────────────────────────────────────────────────

export type BlogStatus = 'draft' | 'published';

export interface Blog {
  id: string;
  title: string;
  content: string;
  author_id: string;
  author_name: string;
  category: string;
  category_id: string | null;
  tags: string[];
  cover_image: string;
  status: BlogStatus;
  created_at: string;
  updated_at: string;
}

export interface BlogFormData {
  title: string;
  content: string;
  category: string;
  category_id: string | null;
  tags: string[];
  cover_image: string;
  status: BlogStatus;
}

// ─── Blog Comments (Supabase-backed) ────────────────────────────────────────

export interface BlogComment {
  id: string;
  blog_id: string;
  user_id: string;
  user_name: string;
  comment: string;
  created_at: string;
  updated_at: string;
}

// ────────────────────────────────────────────────────────────────────────────

// ─── Admin Dashboard (MongoDB-backed) ────────────────────────────────────────

export interface DashboardCategoryCount {
  category: string;
  count: number;
}

export interface DashboardAuthorCount {
  authorId: string;
  authorUsername: string;
  count: number;
}

export interface DashboardMonthlyCount {
  month: string;
  count: number;
}

export interface AdminDashboard {
  totalUsers: number;
  totalBlogs: number;
  publishedBlogs: number;
  draftBlogs: number;
  topCategories: DashboardCategoryCount[];
  mostActiveAuthors: DashboardAuthorCount[];
  monthlyBlogPosts: DashboardMonthlyCount[];
  monthlyUserRegistrations: DashboardMonthlyCount[];
}

// ────────────────────────────────────────────────────────────────────────────

// ─── Reports (MongoDB Aggregation) ───────────────────────────────────────────

export interface ReportCategoryBlogCount {
  category: string;
  count: number;
}

export interface ReportAuthorStats {
  authorId: string;
  authorUsername: string;
  blogCount: number;
  totalViews: number;
  totalLikes: number;
}

export interface ReportCommentedBlog {
  postId: string;
  title: string;
  slug?: string;
  authorUsername: string;
  commentCount: number;
  viewCount: number;
}

export interface ReportMonthlyBlogCount {
  month: string;
  count: number;
}

export interface ReportActiveUser {
  userId: string;
  username: string;
  commentCount?: number;
  blogCount?: number;
  activityScore: number;
}

export interface ReportAverageComments {
  totalBlogs: number;
  totalComments: number;
  average: number;
}

export interface ReportTrendingBlog {
  postId: string;
  title: string;
  slug?: string;
  authorUsername?: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  trendingScore: number;
}

export interface ReportRecentBlog {
  postId: string;
  title: string;
  slug?: string;
  authorUsername: string;
  coverImageUrl: string;
  publishedAt: string;
  viewCount: number;
}

export interface ReportsSummary {
  blogsPerCategory: ReportCategoryBlogCount[];
  topAuthors: ReportAuthorStats[];
  mostCommentedBlogs: ReportCommentedBlog[];
  monthlyPublishedBlogs: ReportMonthlyBlogCount[];
  activeUsers: ReportActiveUser[];
  averageCommentsPerBlog: ReportAverageComments;
  trendingBlogs: ReportTrendingBlog[];
  recentlyPublishedBlogs: ReportRecentBlog[];
}

// ────────────────────────────────────────────────────────────────────────────

export interface UpdateProfileRequest {
  email?: string;
  firstName?: string;
  lastName?: string;
  bio?: string;
  avatarUrl?: string;
  newPassword?: string;
  currentPassword?: string;
}

import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3, RefreshCw, ArrowLeft, Folder, Crown, MessageSquare,
  Calendar, Users, TrendingUp, FileText, Eye, ThumbsUp, Hash,
  Image, Award,
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, ArcElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { reportsApi } from '../api/reports';
import type { ReportsSummary } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

ChartJS.register(
  CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, ArcElement,
  Tooltip, Legend, Filler,
);

const MONTH_LABELS: Record<string, string> = {
  '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
  '05': 'May', '06': 'Jun', '07': 'Jul', '08': 'Aug',
  '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec',
};

function shortMonth(ym: string): string {
  const [, m] = ym.split('-');
  return MONTH_LABELS[m] ?? ym;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d === 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function SectionCard({
  title, icon: Icon, subtitle, children, action,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
            <Icon className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">{title}</h3>
            {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="h-56 flex flex-col items-center justify-center text-gray-300">
      <BarChart3 className="w-10 h-10 mb-2" />
      <p className="text-sm text-gray-400">{message}</p>
    </div>
  );
}

function RankBadge({ i }: { i: number }) {
  const cls = i === 0 ? 'bg-amber-100 text-amber-700'
    : i === 1 ? 'bg-gray-200 text-gray-600'
    : i === 2 ? 'bg-orange-100 text-orange-700'
    : 'bg-gray-100 text-gray-400';
  return (
    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${cls}`}>
      {i + 1}
    </span>
  );
}

function ProgressBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
      <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = () => {
    setLoading(true);
    setError(false);
    reportsApi.getSummary()
      .then(res => setData(res.data.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const categoryData = useMemo(() => {
    if (!data || data.blogsPerCategory.length === 0) return null;
    return {
      labels: data.blogsPerCategory.map(c => c.category),
      datasets: [{
        data: data.blogsPerCategory.map(c => c.count),
        backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1'],
        borderWidth: 1,
      }],
    };
  }, [data]);

  const authorData = useMemo(() => {
    if (!data || data.topAuthors.length === 0) return null;
    return {
      labels: data.topAuthors.map(a => a.authorUsername || a.authorId),
      datasets: [{
        label: 'Blogs',
        data: data.topAuthors.map(a => a.blogCount),
        backgroundColor: '#10b981',
        borderRadius: 6,
        barThickness: 18,
      }],
    };
  }, [data]);

  const commentedData = useMemo(() => {
    if (!data || data.mostCommentedBlogs.length === 0) return null;
    return {
      labels: data.mostCommentedBlogs.map(b => b.title.length > 24 ? b.title.slice(0, 24) + '…' : b.title),
      datasets: [{
        label: 'Comments',
        data: data.mostCommentedBlogs.map(b => b.commentCount),
        backgroundColor: '#8b5cf6',
        borderRadius: 6,
        barThickness: 18,
      }],
    };
  }, [data]);

  const monthlyData = useMemo(() => {
    if (!data) return null;
    return {
      labels: data.monthlyPublishedBlogs.map(m => shortMonth(m.month)),
      datasets: [{
        label: 'Published Blogs',
        data: data.monthlyPublishedBlogs.map(m => m.count),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.12)',
        fill: true,
        tension: 0.35,
        pointBackgroundColor: '#3b82f6',
        pointRadius: 3,
        pointHoverRadius: 5,
      }],
    };
  }, [data]);

  const activeUserData = useMemo(() => {
    if (!data || data.activeUsers.length === 0) return null;
    return {
      labels: data.activeUsers.map(u => u.username),
      datasets: [{
        label: 'Activity Score',
        data: data.activeUsers.map(u => u.activityScore),
        backgroundColor: '#f59e0b',
        borderRadius: 6,
        barThickness: 18,
      }],
    };
  }, [data]);

  const horizontalBarOptions = {
    indexAxis: 'y' as const,
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { beginAtZero: true, ticks: { precision: 0, color: '#6b7280' }, grid: { color: '#f3f4f6' } },
      y: { ticks: { color: '#374151', font: { size: 12 } }, grid: { display: false } },
    },
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: '#6b7280' }, grid: { display: false } },
      y: { beginAtZero: true, ticks: { precision: 0, color: '#6b7280' }, grid: { color: '#f3f4f6' } },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    plugins: { legend: { position: 'right' as const, labels: { color: '#374151', font: { size: 11 }, padding: 12, boxWidth: 12 } } },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold text-gray-900">Reports</h1>
            <p className="text-sm text-gray-500">MongoDB aggregation analytics across the platform</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/admin/dashboard" className="btn-secondary text-sm flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Dashboard
          </Link>
          <button onClick={load} disabled={loading} className="btn-secondary text-sm flex items-center gap-1.5">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner size="lg" />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-gray-500 mb-4">Failed to load reports. Make sure you're signed in as an admin.</p>
          <button onClick={load} className="btn-primary text-sm">Try again</button>
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Row 1: Blogs per category (doughnut) + Top authors (bar) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SectionCard title="1. Blogs Per Category" icon={Folder} subtitle="Distribution of posts across categories">
              {!categoryData ? (
                <EmptyState message="No categorized blogs yet" />
              ) : (
                <div className="h-72">
                  <Doughnut data={categoryData} options={doughnutOptions} />
                </div>
              )}
            </SectionCard>

            <SectionCard title="2. Top Authors" icon={Crown} subtitle="By number of blogs published">
              {!authorData ? (
                <EmptyState message="No authors yet" />
              ) : (
                <div className="h-72">
                  <Bar data={authorData} options={horizontalBarOptions} />
                </div>
              )}
            </SectionCard>
          </div>

          {/* Row 2: Most commented blogs (bar) + Monthly published (line) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SectionCard title="3. Most Commented Blogs" icon={MessageSquare} subtitle="Posts with the highest comment counts">
              {!commentedData ? (
                <EmptyState message="No comments yet" />
              ) : (
                <div className="h-72">
                  <Bar data={commentedData} options={horizontalBarOptions} />
                </div>
              )}
            </SectionCard>

            <SectionCard title="4. Monthly Published Blogs" icon={Calendar} subtitle="Last 12 months">
              <div className="h-72">
                <Line data={monthlyData!} options={lineOptions} />
              </div>
            </SectionCard>
          </div>

          {/* Row 3: Active users (bar) + Average comments (stat) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <SectionCard title="5. Active Users" icon={Users} subtitle="By activity score (comments×2 + blogs×3)">
              {!activeUserData ? (
                <EmptyState message="No active users yet" />
              ) : (
                <div className="h-72">
                  <Bar data={activeUserData} options={horizontalBarOptions} />
                </div>
              )}
            </SectionCard>

            <SectionCard title="6. Average Comments Per Blog" icon={Hash} subtitle="Engagement ratio across all blogs">
              <div className="flex flex-col items-center justify-center h-72 text-center">
                <div className="text-5xl font-bold text-blue-600 mb-2">
                  {data.averageCommentsPerBlog.average.toFixed(2)}
                </div>
                <p className="text-sm text-gray-500 mb-4">comments per blog</p>
                <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-lg font-bold text-gray-900">{data.averageCommentsPerBlog.totalBlogs}</p>
                    <p className="text-xs text-gray-500">Total Blogs</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-lg font-bold text-gray-900">{data.averageCommentsPerBlog.totalComments}</p>
                    <p className="text-xs text-gray-500">Total Comments</p>
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="7. Trending Blogs" icon={TrendingUp} subtitle="By views + likes×2 + comments×3">
              {data.trendingBlogs.length === 0 ? (
                <EmptyState message="No trending blogs yet" />
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {data.trendingBlogs.slice(0, 8).map((b, i) => (
                    <div key={b.postId} className="flex items-center gap-2">
                      <RankBadge i={i} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{b.title}</p>
                        <p className="text-xs text-gray-400">Score: {b.trendingScore.toFixed(1)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>

          {/* Row 4: Recently published blogs (table) */}
          <SectionCard title="8. Recently Published Blogs" icon={FileText} subtitle="Latest published posts">
            {data.recentlyPublishedBlogs.length === 0 ? (
              <EmptyState message="No published blogs yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wide">
                      <th className="py-2 pr-4 font-medium">#</th>
                      <th className="py-2 pr-4 font-medium">Blog</th>
                      <th className="py-2 pr-4 font-medium">Author</th>
                      <th className="py-2 pr-4 font-medium">Published</th>
                      <th className="py-2 pr-4 font-medium text-right">Views</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {data.recentlyPublishedBlogs.map((b, i) => (
                      <tr key={b.postId} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 pr-4"><RankBadge i={i} /></td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            {b.coverImageUrl ? (
                              <img src={b.coverImageUrl} alt="" className="w-9 h-9 rounded-lg object-cover flex-shrink-0" />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                                <Image className="w-4 h-4 text-blue-300" />
                              </div>
                            )}
                            <Link to={`/posts/${b.postId}`} className="font-medium text-gray-900 hover:text-blue-600 transition-colors line-clamp-1">
                              {b.title}
                            </Link>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-gray-600">@{b.authorUsername}</td>
                        <td className="py-3 pr-4 text-gray-500">{timeAgo(b.publishedAt)}</td>
                        <td className="py-3 pr-4 text-right text-gray-600 flex items-center justify-end gap-1">
                          <Eye className="w-3.5 h-3.5 text-gray-400" /> {b.viewCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          {/* Detailed leaderboards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top authors detailed */}
            <SectionCard title="Top Authors — Detailed" icon={Award} subtitle="With views and likes">
              {data.topAuthors.length === 0 ? (
                <EmptyState message="No authors yet" />
              ) : (
                <div className="space-y-3">
                  {data.topAuthors.map((a, i) => {
                    const maxBlogs = data.topAuthors[0].blogCount || 1;
                    return (
                      <div key={a.authorId} className="flex items-center gap-3">
                        <RankBadge i={i} />
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {a.authorUsername?.[0]?.toUpperCase() ?? '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-800 truncate">@{a.authorUsername || a.authorId}</span>
                            <span className="text-xs text-gray-500">{a.blogCount} blogs</span>
                          </div>
                          <ProgressBar value={a.blogCount} max={maxBlogs} color="bg-emerald-500" />
                          <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                            <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {a.totalViews}</span>
                            <span className="flex items-center gap-1"><ThumbsUp className="w-3 h-3" /> {a.totalLikes}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </SectionCard>

            {/* Most commented blogs detailed */}
            <SectionCard title="Most Commented Blogs — Detailed" icon={MessageSquare} subtitle="Full leaderboard">
              {data.mostCommentedBlogs.length === 0 ? (
                <EmptyState message="No comments yet" />
              ) : (
                <div className="space-y-3">
                  {data.mostCommentedBlogs.map((b, i) => {
                    const maxComments = data.mostCommentedBlogs[0].commentCount || 1;
                    return (
                      <div key={b.postId} className="flex items-center gap-3">
                        <RankBadge i={i} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <Link to={`/posts/${b.postId}`} className="text-sm font-medium text-gray-800 hover:text-blue-600 transition-colors truncate">
                              {b.title}
                            </Link>
                            <span className="text-xs text-gray-500 ml-2 flex-shrink-0">{b.commentCount} comments</span>
                          </div>
                          <ProgressBar value={b.commentCount} max={maxComments} color="bg-violet-500" />
                          <p className="text-xs text-gray-400 mt-1">@{b.authorUsername} · {b.viewCount} views</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </SectionCard>
          </div>
        </div>
      ) : null}
    </div>
  );
}

import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, BookOpen, Send, FileText, BarChart3, TrendingUp,
  RefreshCw, ArrowLeft, Crown, Folder, Calendar, FileBarChart,
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, ArcElement, Tooltip, Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { adminDashboardApi } from '../api/adminDashboard';
import type { AdminDashboard } from '../types';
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

function StatCard({
  icon: Icon, label, value, accent, hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number | string;
  accent: string;
  hint?: string;
}) {
  return (
    <div className="card p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${accent}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-gray-900 leading-tight">{value}</p>
        <p className="text-sm text-gray-500 truncate">{label}</p>
        {hint && <p className="text-xs text-gray-400 mt-0.5">{hint}</p>}
      </div>
    </div>
  );
}

function ChartCard({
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

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-64 flex flex-col items-center justify-center text-gray-300">
      <BarChart3 className="w-10 h-10 mb-2" />
      <p className="text-sm text-gray-400">{message}</p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = () => {
    setLoading(true);
    setError(false);
    adminDashboardApi.getDashboard()
      .then(res => setData(res.data.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const statusData = useMemo(() => {
    if (!data) return null;
    return {
      labels: ['Published', 'Draft'],
      datasets: [
        {
          data: [data.publishedBlogs, data.draftBlogs],
          backgroundColor: ['#3b82f6', '#e5e7eb'],
          borderColor: ['#2563eb', '#d1d5db'],
          borderWidth: 1,
          hoverOffset: 6,
        },
      ],
    };
  }, [data]);

  const categoryData = useMemo(() => {
    if (!data || data.topCategories.length === 0) return null;
    return {
      labels: data.topCategories.map(c => c.category),
      datasets: [
        {
          label: 'Blogs',
          data: data.topCategories.map(c => c.count),
          backgroundColor: '#3b82f6',
          borderRadius: 6,
          barThickness: 18,
        },
      ],
    };
  }, [data]);

  const authorData = useMemo(() => {
    if (!data || data.mostActiveAuthors.length === 0) return null;
    return {
      labels: data.mostActiveAuthors.map(a => a.authorUsername || a.authorId),
      datasets: [
        {
          label: 'Blogs',
          data: data.mostActiveAuthors.map(a => a.count),
          backgroundColor: '#10b981',
          borderRadius: 6,
          barThickness: 18,
        },
      ],
    };
  }, [data]);

  const monthlyBlogData = useMemo(() => {
    if (!data) return null;
    return {
      labels: data.monthlyBlogPosts.map(m => shortMonth(m.month)),
      datasets: [
        {
          label: 'Blog Posts',
          data: data.monthlyBlogPosts.map(m => m.count),
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.12)',
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#3b82f6',
          pointRadius: 3,
          pointHoverRadius: 5,
        },
      ],
    };
  }, [data]);

  const monthlyUserData = useMemo(() => {
    if (!data) return null;
    return {
      labels: data.monthlyUserRegistrations.map(m => shortMonth(m.month)),
      datasets: [
        {
          label: 'New Users',
          data: data.monthlyUserRegistrations.map(m => m.count),
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.12)',
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#10b981',
          pointRadius: 3,
          pointHoverRadius: 5,
        },
      ],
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
    cutout: '68%',
    plugins: { legend: { position: 'bottom' as const, labels: { color: '#374151', font: { size: 12 }, padding: 16 } } },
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
            <h1 className="font-serif text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-500">Platform overview and analytics</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/admin" className="btn-secondary text-sm flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Admin Panel
          </Link>
          <Link to="/admin/reports" className="btn-secondary text-sm flex items-center gap-1.5">
            <FileBarChart className="w-4 h-4" /> Reports
          </Link>
          <button
            onClick={load}
            disabled={loading}
            className="btn-secondary text-sm flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner size="lg" />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-gray-500 mb-4">Failed to load dashboard data.</p>
          <button onClick={load} className="btn-primary text-sm">Try again</button>
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Users}
              label="Total Users"
              value={data.totalUsers}
              accent="bg-emerald-50 text-emerald-600"
            />
            <StatCard
              icon={BookOpen}
              label="Total Blogs"
              value={data.totalBlogs}
              accent="bg-blue-50 text-blue-600"
              hint={`${data.publishedBlogs + data.draftBlogs} accounted`}
            />
            <StatCard
              icon={Send}
              label="Published Blogs"
              value={data.publishedBlogs}
              accent="bg-violet-50 text-violet-600"
            />
            <StatCard
              icon={FileText}
              label="Draft Blogs"
              value={data.draftBlogs}
              accent="bg-amber-50 text-amber-600"
            />
          </div>

          {/* Charts row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Blog status doughnut */}
            <ChartCard title="Blog Status" icon={BookOpen} subtitle="Published vs Draft">
              {data.totalBlogs === 0 ? (
                <EmptyChart message="No blogs yet" />
              ) : (
                <div className="h-64">
                  <Doughnut data={statusData!} options={doughnutOptions} />
                </div>
              )}
            </ChartCard>

            {/* Top categories */}
            <ChartCard
              title="Top Categories"
              icon={Folder}
              subtitle="Most used categories"
              action={data.topCategories.length > 0 ? (
                <Link to="/admin/categories" className="text-xs text-blue-600 hover:underline">Manage</Link>
              ) : undefined}
            >
              {!categoryData ? (
                <EmptyChart message="No categories used yet" />
              ) : (
                <div className="h-64">
                  <Bar data={categoryData} options={horizontalBarOptions} />
                </div>
              )}
            </ChartCard>

            {/* Most active authors */}
            <ChartCard
              title="Most Active Authors"
              icon={Crown}
              subtitle="Top contributors by blog count"
            >
              {!authorData ? (
                <EmptyChart message="No authors yet" />
              ) : (
                <div className="h-64">
                  <Bar data={authorData} options={horizontalBarOptions} />
                </div>
              )}
            </ChartCard>
          </div>

          {/* Charts row 2 — trends */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="Monthly Blog Posts"
              icon={TrendingUp}
              subtitle="Last 12 months"
            >
              <div className="h-64">
                <Line data={monthlyBlogData!} options={lineOptions} />
              </div>
            </ChartCard>

            <ChartCard
              title="Monthly User Registrations"
              icon={Calendar}
              subtitle="Last 12 months"
            >
              <div className="h-64">
                <Line data={monthlyUserData!} options={lineOptions} />
              </div>
            </ChartCard>
          </div>

          {/* Leaderboard tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top categories list */}
            <div className="card overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2">
                <Folder className="w-4 h-4 text-blue-600" />
                <h3 className="font-semibold text-gray-900 text-sm">Category Leaderboard</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {data.topCategories.length === 0 ? (
                  <p className="px-5 py-8 text-sm text-gray-400 text-center">No categories used yet.</p>
                ) : (
                  data.topCategories.map((c, i) => {
                    const max = data.topCategories[0].count || 1;
                    return (
                      <div key={c.category} className="flex items-center gap-3 px-5 py-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                          i === 0 ? 'bg-amber-100 text-amber-700'
                          : i === 1 ? 'bg-gray-200 text-gray-600'
                          : i === 2 ? 'bg-orange-100 text-orange-700'
                          : 'bg-gray-100 text-gray-400'
                        }`}>{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-800 truncate">{c.category}</span>
                            <span className="text-xs text-gray-500">{c.count}</span>
                          </div>
                          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full transition-all"
                              style={{ width: `${(c.count / max) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Active authors list */}
            <div className="card overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                <h3 className="font-semibold text-gray-900 text-sm">Author Leaderboard</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {data.mostActiveAuthors.length === 0 ? (
                  <p className="px-5 py-8 text-sm text-gray-400 text-center">No authors yet.</p>
                ) : (
                  data.mostActiveAuthors.map((a, i) => {
                    const max = data.mostActiveAuthors[0].count || 1;
                    return (
                      <div key={a.authorId} className="flex items-center gap-3 px-5 py-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                          i === 0 ? 'bg-amber-100 text-amber-700'
                          : i === 1 ? 'bg-gray-200 text-gray-600'
                          : i === 2 ? 'bg-orange-100 text-orange-700'
                          : 'bg-gray-100 text-gray-400'
                        }`}>{i + 1}</span>
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {a.authorUsername?.[0]?.toUpperCase() ?? '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-800 truncate">@{a.authorUsername || a.authorId}</span>
                            <span className="text-xs text-gray-500">{a.count} blog{a.count !== 1 ? 's' : ''}</span>
                          </div>
                          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full transition-all"
                              style={{ width: `${(a.count / max) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, BookOpen, Tag, Trash2, Plus, ShieldCheck,
  UserMinus, RefreshCw, ChevronRight, BarChart3,
} from 'lucide-react';
import { usersApi } from '../api/users';
import { postsApi } from '../api/posts';
import { blogCategoriesApi } from '../api/blogCategories';
import type { User, Post, BlogCategory, PageResponse } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const [tab, setTab] = useState<'users' | 'posts' | 'blog-categories'>('users');
  const [users, setUsers] = useState<PageResponse<User> | null>(null);
  const [posts, setPosts] = useState<PageResponse<Post> | null>(null);
  const [blogCats, setBlogCats] = useState<BlogCategory[]>([]);
  const [blogCounts, setBlogCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const loadUsers = () => usersApi.getAll(0, 20).then(r => setUsers(r.data.data));
  const loadPosts = () => postsApi.getAll(0, 20).then(r => setPosts(r.data.data));
  const loadBlogCats = async () => {
    const [cats, counts] = await Promise.all([
      blogCategoriesApi.getAll(),
      blogCategoriesApi.getBlogCounts(),
    ]);
    setBlogCats(cats);
    setBlogCounts(counts);
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([loadUsers(), loadPosts(), loadBlogCats()])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Delete this user?')) return;
    try { await usersApi.delete(id); await loadUsers(); toast.success('User deleted'); } catch {}
  };

  const handlePromoteUser = async (id: string) => {
    try { await usersApi.assignRole(id, 'ADMIN'); await loadUsers(); toast.success('User promoted to ADMIN'); } catch {}
  };

  const handleDemoteUser = async (id: string) => {
    try { await usersApi.removeRole(id, 'ADMIN'); await loadUsers(); toast.success('Admin role removed'); } catch {}
  };

  const handleDeletePost = async (id: string) => {
    if (!confirm('Delete this post?')) return;
    try { await postsApi.delete(id); await loadPosts(); toast.success('Post deleted'); } catch {}
  };

  const TABS = [
    { id: 'users' as const,           label: 'Users',            icon: Users,    count: users?.totalElements },
    { id: 'posts' as const,           label: 'Posts',            icon: BookOpen, count: posts?.totalElements },
    { id: 'blog-categories' as const, label: 'Blog Categories',  icon: Tag,      count: blogCats.length },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page header */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold text-gray-900">Admin Panel</h1>
            <p className="text-sm text-gray-500">Manage users, posts, and blog categories</p>
          </div>
        </div>
        <Link to="/admin/dashboard" className="btn-primary text-sm flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4" /> Dashboard
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {TABS.map(({ label, icon: Icon, count }) => (
          <div key={label} className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
              <Icon className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{count ?? '—'}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 w-fit flex-wrap">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
              tab === id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}>
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden">

          {/* ── USERS ── */}
          {tab === 'users' && (
            <div>
              <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">All Users</h2>
                <button onClick={() => { setLoading(true); loadUsers().finally(() => setLoading(false)); }}
                  className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                  <RefreshCw className="w-4 h-4 text-gray-500" />
                </button>
              </div>
              <div className="divide-y divide-gray-100">
                {users?.content.map(u => (
                  <div key={u.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors">
                    <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                      {u.firstName[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm">{u.firstName} {u.lastName}</p>
                      <p className="text-xs text-gray-500">@{u.username} · {u.email}</p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {u.roles.map(r => (
                        <span key={r} className={r === 'ADMIN' ? 'badge-blue' : 'badge-gray'}>{r}</span>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      {u.roles.includes('ADMIN') ? (
                        <button onClick={() => handleDemoteUser(u.id)} title="Remove admin"
                          className="p-1.5 text-yellow-500 hover:bg-yellow-50 rounded-lg transition-colors">
                          <UserMinus className="w-4 h-4" />
                        </button>
                      ) : (
                        <button onClick={() => handlePromoteUser(u.id)} title="Make admin"
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                          <ShieldCheck className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => handleDeleteUser(u.id)} title="Delete"
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── POSTS ── */}
          {tab === 'posts' && (
            <div>
              <div className="px-5 py-3 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">All Posts</h2>
              </div>
              <div className="divide-y divide-gray-100">
                {posts?.content.map(p => (
                  <div key={p.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm line-clamp-1">{p.title}</p>
                      <p className="text-xs text-gray-500">by @{p.authorUsername} · {p.viewCount} views</p>
                    </div>
                    <span className={p.status === 'PUBLISHED' ? 'badge-green' : p.status === 'DRAFT' ? 'badge-yellow' : 'badge-gray'}>
                      {p.status}
                    </span>
                    <button onClick={() => handleDeletePost(p.id)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── BLOG CATEGORIES ── */}
          {tab === 'blog-categories' && (
            <div>
              <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-gray-900">Blog Categories</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Categories used to organise blog posts</p>
                </div>
                <Link
                  to="/admin/categories"
                  className="btn-primary text-sm flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Manage Categories
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Quick summary */}
              <div className="divide-y divide-gray-100">
                {blogCats.map(cat => {
                  const count = blogCounts[cat.id] ?? 0;
                  return (
                    <div key={cat.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors">
                      <div
                        className="w-8 h-8 rounded-lg flex-shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 text-sm">{cat.name}</p>
                        {cat.description && (
                          <p className="text-xs text-gray-400 line-clamp-1">{cat.description}</p>
                        )}
                      </div>
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                        count > 0 ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-400'
                      }`}>
                        {count} blog{count !== 1 ? 's' : ''}
                      </span>
                    </div>
                  );
                })}
                {blogCats.length === 0 && (
                  <div className="text-center py-10 text-gray-400 text-sm">
                    No blog categories yet.{' '}
                    <Link to="/admin/categories" className="text-blue-600 underline">Create one</Link>
                  </div>
                )}
              </div>

              {blogCats.length > 0 && (
                <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
                  <Link
                    to="/admin/categories"
                    className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                  >
                    View full Category Manager <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
          )}

        </div>
      )}
    </div>
  );
}

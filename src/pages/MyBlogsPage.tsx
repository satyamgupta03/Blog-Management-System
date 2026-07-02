import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PenSquare, Eye, Edit3, Trash2, BookOpen,
  Send, EyeOff, Clock, Tag, Filter,
  CheckCircle, FileText, TrendingUp,
} from 'lucide-react';
import { blogsApi } from '../api/blogs';
import { useAuth } from '../context/AuthContext';
import type { Blog } from '../types';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

type StatusFilter = 'all' | 'published' | 'draft';

const STATUS_CONFIG = {
  published: { label: 'Published', cls: 'badge-green', icon: CheckCircle },
  draft: { label: 'Draft', cls: 'badge-yellow', icon: FileText },
};

export default function MyBlogsPage() {
  const { user } = useAuth();
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const PAGE_SIZE = 10;

  const load = useCallback((p: number) => {
    if (!user) return;
    setLoading(true);
    blogsApi.getMyBlogs(user.id, p, 50)
      .then(res => { setBlogs(res.data); setTotal(res.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => { load(page); }, [page, load]);

  const filtered = statusFilter === 'all'
    ? blogs
    : blogs.filter(b => b.status === statusFilter);

  const stats = {
    total: blogs.length,
    published: blogs.filter(b => b.status === 'published').length,
    drafts: blogs.filter(b => b.status === 'draft').length,
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this blog permanently?')) return;
    setActionId(id);
    try {
      await blogsApi.delete(id);
      toast.success('Blog deleted');
      load(page);
    } catch { toast.error('Delete failed'); }
    finally { setActionId(null); }
  };

  const handlePublish = async (id: string) => {
    setActionId(id);
    try {
      const updated = await blogsApi.publish(id);
      setBlogs(prev => prev.map(b => b.id === id ? updated : b));
      toast.success('Blog published!');
    } catch { toast.error('Publish failed'); }
    finally { setActionId(null); }
  };

  const handleUnpublish = async (id: string) => {
    setActionId(id);
    try {
      const updated = await blogsApi.unpublish(id);
      setBlogs(prev => prev.map(b => b.id === id ? updated : b));
      toast.success('Moved to draft');
    } catch { toast.error('Unpublish failed'); }
    finally { setActionId(null); }
  };

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-2xl font-bold text-gray-900">
            My Blogs
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage and publish your content</p>
        </div>
        <Link to="/blogs/create" className="btn-primary self-start flex items-center gap-2 text-sm">
          <PenSquare className="w-4 h-4" /> New Blog
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Total', value: stats.total, icon: BookOpen, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Published', value: stats.published, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Drafts', value: stats.drafts, icon: FileText, color: 'text-yellow-600', bg: 'bg-yellow-50' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="card p-4 flex items-center gap-3">
            <div className={`${bg} w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit mb-5">
        {(['all', 'published', 'draft'] as StatusFilter[]).map(f => (
          <button
            key={f}
            onClick={() => { setStatusFilter(f); setPage(0); }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${
              statusFilter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {f === 'all' ? `All (${stats.total})` : f === 'published' ? `Published (${stats.published})` : `Drafts (${stats.drafts})`}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : paginated.length === 0 ? (
          <div className="text-center py-16">
            <BookOpen className="w-12 h-12 mx-auto text-gray-200 mb-3" />
            <p className="font-medium text-gray-600 mb-1">
              {statusFilter === 'all' ? 'No blogs yet' : `No ${statusFilter} blogs`}
            </p>
            <p className="text-sm text-gray-400 mb-5">Start creating your first blog post</p>
            <Link to="/blogs/create" className="btn-primary text-sm">Write a Blog</Link>
          </div>
        ) : (
          <>
            {/* Column headers */}
            <div className="hidden sm:grid grid-cols-12 gap-3 px-5 py-2.5 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <div className="col-span-5">Blog</div>
              <div className="col-span-2">Category</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-2">Updated</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>

            <div className="divide-y divide-gray-100">
              {paginated.map(blog => {
                const cfg = STATUS_CONFIG[blog.status];
                const StatusIcon = cfg.icon;
                const busy = actionId === blog.id;
                return (
                  <div
                    key={blog.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 px-5 py-4 hover:bg-gray-50/70 transition-colors items-center"
                  >
                    {/* Title + cover */}
                    <div className="sm:col-span-5 flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-gradient-to-br from-blue-100 to-slate-200">
                        {blog.cover_image ? (
                          <img src={blog.cover_image} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="w-5 h-5 text-blue-300" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/blogs/${blog.id}`}
                          className="text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors line-clamp-1 block"
                        >
                          {blog.title}
                        </Link>
                        {blog.tags.length > 0 && (
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {blog.tags.slice(0, 2).map(t => (
                              <span key={t} className="text-xs text-gray-400">#{t}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Category */}
                    <div className="sm:col-span-2">
                      {blog.category ? (
                        <span className="badge-gray text-xs">{blog.category}</span>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </div>

                    {/* Status */}
                    <div className="sm:col-span-2">
                      <span className={`${cfg.cls} flex items-center gap-1 w-fit text-xs`}>
                        <StatusIcon className="w-3 h-3" /> {cfg.label}
                      </span>
                    </div>

                    {/* Updated */}
                    <div className="sm:col-span-2 text-xs text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(blog.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>

                    {/* Actions */}
                    <div className="sm:col-span-1 flex items-center justify-end gap-1">
                      <Link
                        to={`/blogs/${blog.id}`}
                        title="View"
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <Link
                        to={`/blogs/${blog.id}/edit`}
                        title="Edit"
                        className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </Link>
                      {blog.status === 'draft' ? (
                        <button
                          onClick={() => handlePublish(blog.id)}
                          disabled={busy}
                          title="Publish"
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-40"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleUnpublish(blog.id)}
                          disabled={busy}
                          title="Unpublish"
                          className="p-1.5 text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors disabled:opacity-40"
                        >
                          <EyeOff className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(blog.id)}
                        disabled={busy}
                        title="Delete"
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="px-5 py-4 border-t border-gray-100">
                <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

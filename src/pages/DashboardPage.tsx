import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PenSquare, Eye, Edit3, Trash2, BookOpen, TrendingUp, MessageCircle, Clock } from 'lucide-react';
import { postsApi } from '../api/posts';
import { useAuth } from '../context/AuthContext';
import type { Post, PageResponse } from '../types';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  PUBLISHED: 'badge-green',
  DRAFT: 'badge-yellow',
  ARCHIVED: 'badge-gray',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<PageResponse<Post> | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const loadPosts = (p: number) => {
    setLoading(true);
    postsApi.getMyPosts(p, 8)
      .then(res => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadPosts(page); }, [page]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this post permanently?')) return;
    setDeleting(id);
    try {
      await postsApi.delete(id);
      toast.success('Post deleted');
      loadPosts(page);
    } catch {} finally { setDeleting(null); }
  };

  const stats = data ? {
    total: data.totalElements,
    published: data.content.filter(p => p.status === 'PUBLISHED').length,
    views: data.content.reduce((a, p) => a + p.viewCount, 0),
    likes: data.content.reduce((a, p) => a + p.likeCount, 0),
  } : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-2xl font-bold text-gray-900">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-gray-500 text-sm mt-1">Manage your articles and track performance</p>
        </div>
        <Link to="/posts/create" className="btn-primary flex items-center gap-2 self-start">
          <PenSquare className="w-4 h-4" /> New Article
        </Link>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { icon: BookOpen, label: 'Total Posts', value: data?.totalElements ?? 0, color: 'text-blue-600', bg: 'bg-blue-50' },
            { icon: TrendingUp, label: 'Published', value: stats.published, color: 'text-green-600', bg: 'bg-green-50' },
            { icon: Eye, label: 'Total Views', value: stats.views, color: 'text-orange-600', bg: 'bg-orange-50' },
            { icon: MessageCircle, label: 'Total Likes', value: stats.likes, color: 'text-red-600', bg: 'bg-red-50' },
          ].map(({ icon: Icon, label, value, color, bg }) => (
            <div key={label} className="card p-4">
              <div className={`${bg} ${color} w-10 h-10 rounded-lg flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Posts list */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Your Articles</h2>
          {data && <span className="text-sm text-gray-500">{data.totalElements} total</span>}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : !data || data.content.length === 0 ? (
          <div className="text-center py-16">
            <BookOpen className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-600 font-medium mb-2">No articles yet</p>
            <p className="text-sm text-gray-500 mb-4">Start sharing your ideas with the world</p>
            <Link to="/posts/create" className="btn-primary text-sm">Write your first article</Link>
          </div>
        ) : (
          <>
            <div className="divide-y divide-gray-100">
              {data.content.map(post => (
                <div key={post.id} className="p-4 hover:bg-gray-50 transition-colors flex flex-col sm:flex-row sm:items-center gap-3">
                  {post.coverImageUrl && (
                    <img src={post.coverImageUrl} alt="" className="w-full sm:w-20 h-32 sm:h-14 object-cover rounded-lg flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 flex-wrap">
                      <Link to={`/posts/${post.id}`}
                        className="font-medium text-gray-900 hover:text-blue-600 transition-colors line-clamp-1 flex-1">
                        {post.title}
                      </Link>
                      <span className={STATUS_COLORS[post.status]}>{post.status}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 flex-wrap">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />
                        {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{post.viewCount} views</span>
                      <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" />{post.commentCount} comments</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Link to={`/posts/${post.id}`} title="View"
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                      <Eye className="w-4 h-4" />
                    </Link>
                    <Link to={`/posts/${post.id}/edit`} title="Edit"
                      className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors">
                      <Edit3 className="w-4 h-4" />
                    </Link>
                    <button onClick={() => handleDelete(post.id)} disabled={deleting === post.id}
                      title="Delete" className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-5 pb-4">
              <Pagination page={data.page} totalPages={data.totalPages} onPageChange={p => setPage(p)} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

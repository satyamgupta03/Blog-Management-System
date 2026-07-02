import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Calendar, Clock, Tag, Edit3, Trash2,
  Send, FileText, Eye, EyeOff, Share2,
} from 'lucide-react';
import { blogsApi } from '../api/blogs';
import { blogCategoriesApi } from '../api/blogCategories';
import { useAuth } from '../context/AuthContext';
import type { Blog, BlogCategory } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import BlogComments from '../components/BlogComments';
import toast from 'react-hot-toast';

export default function BlogDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [blog, setBlog] = useState<Blog | null>(null);
  const [category, setCategory] = useState<BlogCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!id) return;
    blogsApi.getById(id)
      .then(b => {
        if (!b) { navigate('/blogs'); return; }
        setBlog(b);
        if (b.category_id) {
          blogCategoriesApi.getById(b.category_id).then(setCategory).catch(() => {});
        }
      })
      .catch(() => navigate('/blogs'))
      .finally(() => setLoading(false));
  }, [id]);

  const isOwner = user?.id === blog?.author_id;

  const handlePublish = async () => {
    if (!blog) return;
    setPublishing(true);
    try {
      const updated = await blogsApi.publish(blog.id);
      setBlog(updated);
      toast.success('Blog published!');
    } catch { toast.error('Failed to publish'); }
    finally { setPublishing(false); }
  };

  const handleUnpublish = async () => {
    if (!blog) return;
    setPublishing(true);
    try {
      const updated = await blogsApi.unpublish(blog.id);
      setBlog(updated);
      toast.success('Moved back to draft');
    } catch { toast.error('Failed to unpublish'); }
    finally { setPublishing(false); }
  };

  const handleDelete = async () => {
    if (!blog || !confirm('Permanently delete this blog? This cannot be undone.')) return;
    try {
      await blogsApi.delete(blog.id);
      toast.success('Blog deleted');
      navigate('/my-blogs');
    } catch { toast.error('Failed to delete'); }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied to clipboard!');
  };

  if (loading) return <div className="py-20"><LoadingSpinner size="lg" /></div>;
  if (!blog) return null;

  const date = new Date(blog.created_at).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });
  const updatedDate = new Date(blog.updated_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
  const wordCount = blog.content.trim().split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6">
        <Link to="/blogs" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Blog
        </Link>
        {blog.category && (
          <>
            <span className="text-gray-300">/</span>
            <span className="text-sm text-gray-500">{blog.category}</span>
          </>
        )}
      </div>

      {/* Status banner for owner */}
      {isOwner && blog.status === 'draft' && (
        <div className="flex items-center gap-3 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 mb-6">
          <FileText className="w-4 h-4 text-yellow-600 flex-shrink-0" />
          <p className="text-sm text-yellow-800 flex-1">This blog is a <strong>draft</strong> and not visible to the public.</p>
          <button
            onClick={handlePublish}
            disabled={publishing}
            className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> Publish
          </button>
        </div>
      )}

      {/* Cover image */}
      {blog.cover_image && (
        <div className="rounded-2xl overflow-hidden mb-8 h-72 md:h-96 bg-gray-100">
          <img src={blog.cover_image} alt={blog.title} className="w-full h-full object-cover" />
        </div>
      )}

      {/* Category badge */}
      {blog.category && (
        <div className="mb-4">
          <span
            className="badge text-xs font-semibold text-white"
            style={{ backgroundColor: category?.color ?? '#3b82f6' }}
          >
            {blog.category}
          </span>
        </div>
      )}

      {/* Title */}
      <h1 className="font-serif text-3xl md:text-4xl font-bold text-gray-900 leading-tight mb-6">
        {blog.title}
      </h1>

      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-4 mb-8 pb-6 border-b border-gray-200">
        {/* Author */}
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
            {blog.author_name?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">{blog.author_name || 'Anonymous'}</p>
            <p className="text-xs text-gray-400">{date}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 ml-auto text-sm text-gray-500">
          <span className="flex items-center gap-1.5 text-xs">
            <Clock className="w-3.5 h-3.5" /> {readTime} min read
          </span>
          <span className="flex items-center gap-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5" /> Updated {updatedDate}
          </span>
          <button onClick={handleShare} className="hover:text-gray-700 transition-colors" title="Share">
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {/* Owner actions */}
        {isOwner && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Link to={`/blogs/${blog.id}/edit`} className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5">
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </Link>
            {blog.status === 'published' ? (
              <button
                onClick={handleUnpublish}
                disabled={publishing}
                className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5 text-yellow-700 border-yellow-300 hover:bg-yellow-50"
              >
                <EyeOff className="w-3.5 h-3.5" /> Unpublish
              </button>
            ) : (
              <button
                onClick={handlePublish}
                disabled={publishing}
                className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> Publish
              </button>
            )}
            <button
              onClick={handleDelete}
              className="btn-danger text-xs px-3 py-1.5 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div
        className="prose max-w-none text-gray-700 leading-relaxed text-base"
        style={{ whiteSpace: 'pre-wrap' }}
      >
        {blog.content}
      </div>

      {/* Tags */}
      {blog.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-10 pt-8 border-t border-gray-200">
          <span className="text-sm text-gray-400 mr-1 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5" /> Tags:
          </span>
          {blog.tags.map(t => (
            <span key={t} className="badge-gray text-xs">#{t}</span>
          ))}
        </div>
      )}

      {/* Comments section */}
      <BlogComments blogId={blog.id} />

      {/* Bottom nav */}
      <div className="mt-10 pt-6 border-t border-gray-200 flex items-center justify-between">
        <Link to="/blogs" className="btn-secondary text-sm flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Blog
        </Link>
        {isOwner && (
          <Link to="/my-blogs" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            <Eye className="w-4 h-4" /> My Blogs
          </Link>
        )}
      </div>
    </div>
  );
}

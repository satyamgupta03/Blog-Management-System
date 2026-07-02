import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Heart, Eye, Clock, Tag, MessageCircle, Trash2, ArrowLeft, Share2 } from 'lucide-react';
import { postsApi } from '../api/posts';
import { commentsApi } from '../api/comments';
import { useAuth } from '../context/AuthContext';
import type { Post, Comment, PageResponse } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

function timeAgo(dateStr: string) {
  const d = new Date(dateStr);
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    if (!id) return;
    postsApi.getById(id)
      .then(res => {
        setPost(res.data.data);
        return commentsApi.getByPost(id, 0, 50);
      })
      .then(res => setComments(res.data.data.content))
      .catch(() => navigate('/posts'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleLike = async () => {
    if (!post || liked) return;
    try {
      const res = await postsApi.like(post.id);
      setPost(res.data.data);
      setLiked(true);
      toast.success('Post liked!');
    } catch {}
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !post) return;
    setSubmitting(true);
    try {
      const res = await commentsApi.create(post.id, { content: commentText });
      setComments(prev => [...prev, res.data.data]);
      setCommentText('');
      toast.success('Comment posted');
    } catch {} finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!post) return;
    if (!confirm('Delete this comment?')) return;
    try {
      await commentsApi.delete(post.id, commentId);
      setComments(prev => prev.filter(c => c.id !== commentId));
      toast.success('Comment deleted');
    } catch {}
  };

  const handleDeletePost = async () => {
    if (!post || !confirm('Delete this post? This action cannot be undone.')) return;
    try {
      await postsApi.delete(post.id);
      toast.success('Post deleted');
      navigate('/dashboard');
    } catch {}
  };

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-16"><LoadingSpinner size="lg" /></div>;
  if (!post) return null;

  const isAuthor = user?.id === post.authorId;
  const canEdit = isAuthor || isAdmin;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      {/* Back */}
      <Link to="/posts" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to articles
      </Link>

      <article>
        {/* Cover */}
        {post.coverImageUrl && (
          <div className="rounded-2xl overflow-hidden mb-8 h-72 md:h-96">
            <img src={post.coverImageUrl} alt={post.title} className="w-full h-full object-cover" />
          </div>
        )}

        {/* Tags */}
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {post.tags.map(t => (
              <Link key={t} to={`/posts/tag/${t}`} className="badge-blue">
                <Tag className="w-3 h-3 mr-1" />{t}
              </Link>
            ))}
          </div>
        )}

        {/* Title */}
        <h1 className="font-serif text-3xl md:text-4xl font-bold text-gray-900 leading-tight mb-4">{post.title}</h1>

        {/* Meta */}
        <div className="flex flex-wrap items-center gap-4 mb-8 pb-6 border-b border-gray-200">
          <Link to={`/posts/author/${post.authorId}`} className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
              {post.authorUsername[0].toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition-colors">{post.authorUsername}</p>
              <p className="text-xs text-gray-500">{timeAgo(post.publishedAt || post.createdAt)}</p>
            </div>
          </Link>
          <div className="flex items-center gap-4 ml-auto text-sm text-gray-500">
            <span className="flex items-center gap-1.5"><Eye className="w-4 h-4" />{post.viewCount}</span>
            <span className="flex items-center gap-1.5"><MessageCircle className="w-4 h-4" />{comments.length}</span>
            <button onClick={handleLike} disabled={liked}
              className={`flex items-center gap-1.5 transition-colors ${liked ? 'text-red-500' : 'hover:text-red-500'}`}>
              <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />{post.likeCount}
            </button>
            <button onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success('Link copied!'); }}
              className="hover:text-gray-700 transition-colors">
              <Share2 className="w-4 h-4" />
            </button>
          </div>
          {canEdit && (
            <div className="flex items-center gap-2 ml-2">
              <Link to={`/posts/${post.id}/edit`} className="btn-secondary text-xs px-3 py-1.5">Edit</Link>
              <button onClick={handleDeletePost} className="btn-danger text-xs px-3 py-1.5">Delete</button>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="prose max-w-none mb-10" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.8', fontSize: '1.05rem', color: '#374151' }}>
          {post.content}
        </div>

        {/* Categories */}
        {post.categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-10 pt-6 border-t border-gray-200">
            <span className="text-sm text-gray-500">Categories:</span>
            {post.categories.map(c => <span key={c} className="badge-gray">{c}</span>)}
          </div>
        )}
      </article>

      {/* Comments */}
      <section className="mt-10">
        <h2 className="font-serif text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <MessageCircle className="w-5 h-5" /> Comments ({comments.length})
        </h2>

        {isAuthenticated ? (
          <form onSubmit={handleComment} className="mb-8 card p-4">
            <textarea
              className="form-input resize-none mb-3"
              rows={3}
              placeholder="Share your thoughts..."
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
            />
            <button type="submit" disabled={submitting || !commentText.trim()} className="btn-primary text-sm px-4 py-2">
              {submitting ? 'Posting...' : 'Post Comment'}
            </button>
          </form>
        ) : (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-sm text-blue-700">
            <Link to="/login" className="font-medium underline">Sign in</Link> to join the conversation.
          </div>
        )}

        <div className="space-y-4">
          {comments.map(comment => (
            <div key={comment.id} className="card p-4 animate-fade-in">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 rounded-full bg-gray-600 flex items-center justify-center text-white text-xs font-semibold">
                    {comment.authorUsername[0].toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-gray-900">{comment.authorUsername}</span>
                  <span className="text-xs text-gray-500">{timeAgo(comment.createdAt)}</span>
                </div>
                {(user?.id === comment.authorId || isAdmin) && (
                  <button onClick={() => handleDeleteComment(comment.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">{comment.content}</p>
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-center text-gray-500 py-8 text-sm">No comments yet. Be the first to comment!</p>
          )}
        </div>
      </section>
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import {
  MessageCircle, Send, Edit3, Trash2, X, Check,
  AlertCircle, LogIn, ChevronDown, ChevronUp,
} from 'lucide-react';
import { blogCommentsApi } from '../api/blogComments';
import { useAuth } from '../context/AuthContext';
import type { BlogComment } from '../types';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const MAX_LEN = 2000;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
  const colors = [
    'bg-blue-500', 'bg-emerald-500', 'bg-violet-500',
    'bg-rose-500', 'bg-amber-500', 'bg-cyan-500',
  ];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sz = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm';
  return (
    <div className={`${sz} ${color} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0`}>
      {initials || '?'}
    </div>
  );
}

interface Props {
  blogId: string;
}

export default function BlogComments({ blogId }: Props) {
  const { user, isAuthenticated } = useAuth();
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  // New comment
  const [newText, setNewText] = useState('');
  const [posting, setPosting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Edit state
  const [editId, setEditId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await blogCommentsApi.getByBlogId(blogId);
      setComments(data);
    } catch {
      // silently fail — comments are non-critical
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [blogId]);

  // ── Post ──────────────────────────────────────────────────────────────────
  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newText.trim();
    if (!text || !user) return;
    if (text.length > MAX_LEN) { toast.error(`Comment must be under ${MAX_LEN} characters`); return; }
    setPosting(true);
    try {
      const userName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
      const created = await blogCommentsApi.create(blogId, user.id, userName, text);
      setComments(prev => [...prev, created]);
      setNewText('');
      toast.success('Comment posted');
    } catch (err: any) {
      toast.error(err.message ?? 'Failed to post comment');
    } finally {
      setPosting(false);
    }
  };

  // ── Edit ──────────────────────────────────────────────────────────────────
  const openEdit = (c: BlogComment) => {
    setEditId(c.id);
    setEditText(c.comment);
  };

  const handleEditSave = async (id: string) => {
    const text = editText.trim();
    if (!text) return;
    if (text.length > MAX_LEN) { toast.error(`Comment must be under ${MAX_LEN} characters`); return; }
    setEditSaving(true);
    try {
      const updated = await blogCommentsApi.update(id, text);
      setComments(prev => prev.map(c => c.id === id ? updated : c));
      setEditId(null);
      toast.success('Comment updated');
    } catch {
      toast.error('Failed to update comment');
    } finally {
      setEditSaving(false);
    }
  };

  const cancelEdit = () => { setEditId(null); setEditText(''); };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!confirm('Delete this comment?')) return;
    setDeletingId(id);
    try {
      await blogCommentsApi.delete(id);
      setComments(prev => prev.filter(c => c.id !== id));
      toast.success('Comment deleted');
    } catch {
      toast.error('Failed to delete comment');
    } finally {
      setDeletingId(null);
    }
  };

  const count = comments.length;

  return (
    <section className="mt-12 pt-8 border-t border-gray-200">
      {/* Section header */}
      <button
        onClick={() => setCollapsed(v => !v)}
        className="w-full flex items-center justify-between group mb-6"
      >
        <div className="flex items-center gap-2.5">
          <MessageCircle className="w-5 h-5 text-blue-600" />
          <h2 className="font-serif text-xl font-bold text-gray-900">
            Comments
            {count > 0 && (
              <span className="ml-2 text-base font-normal text-gray-400">({count})</span>
            )}
          </h2>
        </div>
        {collapsed
          ? <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
          : <ChevronUp className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
        }
      </button>

      {!collapsed && (
        <div className="space-y-6">
          {/* ── Compose box ── */}
          {isAuthenticated ? (
            <div className="flex gap-3">
              <Avatar name={[user!.firstName, user!.lastName].filter(Boolean).join(' ') || user!.username} />
              <form onSubmit={handlePost} className="flex-1">
                <div className="relative">
                  <textarea
                    ref={textareaRef}
                    rows={3}
                    className="form-input resize-none pr-12 text-sm leading-relaxed"
                    placeholder="Share your thoughts…"
                    value={newText}
                    onChange={e => setNewText(e.target.value)}
                    maxLength={MAX_LEN}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                        e.preventDefault();
                        if (newText.trim()) handlePost(e as any);
                      }
                    }}
                  />
                  <button
                    type="submit"
                    disabled={posting || !newText.trim()}
                    className="absolute bottom-3 right-3 p-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white rounded-lg transition-all"
                    title="Post comment (Ctrl+Enter)"
                  >
                    {posting
                      ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin block" />
                      : <Send className="w-4 h-4" />
                    }
                  </button>
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <p className="text-xs text-gray-400">Ctrl+Enter to post</p>
                  <p className={`text-xs ${newText.length > MAX_LEN * 0.9 ? 'text-orange-500' : 'text-gray-400'}`}>
                    {newText.length}/{MAX_LEN}
                  </p>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
              <LogIn className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <p className="text-sm text-gray-600 flex-1">
                <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
                {' '}or{' '}
                <Link to="/register" className="text-blue-600 font-medium hover:underline">create an account</Link>
                {' '}to join the conversation.
              </p>
            </div>
          )}

          {/* ── Comment list ── */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="flex gap-3 animate-pulse">
                  <div className="w-9 h-9 rounded-full bg-gray-200 flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-gray-200 rounded w-1/4" />
                    <div className="h-3 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : count === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <MessageCircle className="w-10 h-10 mx-auto text-gray-200 mb-2" />
              <p className="text-sm font-medium text-gray-500">No comments yet</p>
              <p className="text-xs text-gray-400 mt-1">Be the first to share your thoughts!</p>
            </div>
          ) : (
            <div className="space-y-1">
              {comments.map((c, idx) => {
                const isOwn = user?.id === c.user_id;
                const isEditing = editId === c.id;
                const isDeleting = deletingId === c.id;
                const wasEdited = c.updated_at !== c.created_at;

                return (
                  <div
                    key={c.id}
                    className={`group flex gap-3 px-1 py-3 rounded-xl transition-colors hover:bg-gray-50/80 ${
                      idx < comments.length - 1 ? 'border-b border-gray-100' : ''
                    }`}
                  >
                    <Avatar name={c.user_name} />
                    <div className="flex-1 min-w-0">
                      {/* Header row */}
                      <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                        <span className="text-sm font-semibold text-gray-900 leading-none">{c.user_name}</span>
                        <span className="text-xs text-gray-400">{timeAgo(c.created_at)}</span>
                        {wasEdited && (
                          <span className="text-xs text-gray-400 italic">(edited)</span>
                        )}
                        {isOwn && !isEditing && (
                          <div className="ml-auto flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => openEdit(c)}
                              title="Edit"
                              className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(c.id)}
                              disabled={isDeleting}
                              title="Delete"
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                            >
                              {isDeleting
                                ? <span className="w-3.5 h-3.5 border-2 border-red-300 border-t-red-600 rounded-full animate-spin block" />
                                : <Trash2 className="w-3.5 h-3.5" />
                              }
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Body — view or edit */}
                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            autoFocus
                            rows={3}
                            className="form-input resize-none text-sm leading-relaxed"
                            value={editText}
                            onChange={e => setEditText(e.target.value)}
                            maxLength={MAX_LEN}
                          />
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEditSave(c.id)}
                              disabled={editSaving || !editText.trim()}
                              className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5"
                            >
                              {editSaving
                                ? <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin block" />
                                : <Check className="w-3.5 h-3.5" />
                              }
                              Save
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                            >
                              <X className="w-3.5 h-3.5" /> Cancel
                            </button>
                            <span className={`text-xs ml-auto ${editText.length > MAX_LEN * 0.9 ? 'text-orange-500' : 'text-gray-400'}`}>
                              {editText.length}/{MAX_LEN}
                            </span>
                          </div>
                          {!editText.trim() && (
                            <p className="text-xs text-red-500 flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" /> Comment cannot be empty
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words">
                          {c.comment}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Scroll-to-compose shortcut when there are comments */}
          {count > 3 && isAuthenticated && (
            <div className="text-center pt-2">
              <button
                onClick={() => textareaRef.current?.focus()}
                className="text-sm text-blue-600 hover:underline"
              >
                Add a comment
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

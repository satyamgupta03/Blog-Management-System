import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  X, Plus, AlertCircle, Image, ArrowLeft, Save,
  Send, FileText, Eye, Tag,
} from 'lucide-react';
import { blogsApi } from '../api/blogs';
import { blogCategoriesApi } from '../api/blogCategories';
import { useAuth } from '../context/AuthContext';
import type { BlogFormData, BlogStatus, BlogCategory } from '../types';
import toast from 'react-hot-toast';

interface Props { mode: 'create' | 'edit' }

export default function BlogFormPage({ mode }: Props) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [form, setForm] = useState<BlogFormData>({
    title: '',
    content: '',
    category: '',
    category_id: null,
    tags: [],
    cover_image: '',
    status: 'draft',
  });
  const [tagInput, setTagInput] = useState('');
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(mode === 'edit');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [wordCount, setWordCount] = useState(0);

  // Load categories from Supabase
  useEffect(() => {
    blogCategoriesApi.getAll()
      .then(setCategories)
      .catch(() => {});
  }, []);

  // Load existing blog for edit mode
  useEffect(() => {
    if (mode === 'edit' && id) {
      blogsApi.getById(id)
        .then(blog => {
          if (!blog) { navigate('/my-blogs'); return; }
          if (blog.author_id !== user?.id) { navigate('/my-blogs'); return; }
          setForm({
            title: blog.title,
            content: blog.content,
            category: blog.category,
            category_id: blog.category_id ?? null,
            tags: blog.tags,
            cover_image: blog.cover_image,
            status: blog.status,
          });
        })
        .catch(() => navigate('/my-blogs'))
        .finally(() => setFetching(false));
    }
  }, [id, mode, user?.id]);

  useEffect(() => {
    setWordCount(form.content.trim() ? form.content.trim().split(/\s+/).length : 0);
  }, [form.content]);

  const handleCategoryChange = (catId: string) => {
    if (!catId) {
      setForm(f => ({ ...f, category: '', category_id: null }));
      return;
    }
    const cat = categories.find(c => c.id === catId);
    setForm(f => ({ ...f, category: cat?.name ?? '', category_id: catId }));
  };

  const addTag = () => {
    const t = tagInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (t && !form.tags.includes(t) && form.tags.length < 10) {
      setForm(f => ({ ...f, tags: [...f.tags, t] }));
    }
    setTagInput('');
  };

  const removeTag = (tag: string) =>
    setForm(f => ({ ...f, tags: f.tags.filter(t => t !== tag) }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Title is required';
    else if (form.title.trim().length > 255) e.title = 'Title must be under 255 characters';
    if (!form.content.trim()) e.content = 'Content is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async (statusOverride?: BlogStatus) => {
    if (!validate()) return;
    if (!user) { toast.error('You must be logged in'); return; }
    setLoading(true);
    const payload = { ...form, status: statusOverride ?? form.status };
    try {
      if (mode === 'create') {
        const authorName = `${user.firstName} ${user.lastName}`.trim() || user.username;
        const blog = await blogsApi.create(payload, user.id, authorName);
        toast.success(payload.status === 'published' ? 'Blog published!' : 'Draft saved!');
        navigate(`/blogs/${blog.id}`);
      } else {
        const blog = await blogsApi.update(id!, payload);
        toast.success('Blog updated!');
        navigate(`/blogs/${blog.id}`);
      }
    } catch (err: any) {
      toast.error(err.message ?? 'Failed to save blog');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  const readTime = Math.max(1, Math.ceil(wordCount / 200));
  const selectedCat = categories.find(c => c.id === form.category_id);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sticky toolbar */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <Link to="/my-blogs" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">My Blogs</span>
          </Link>

          <div className="flex items-center gap-1.5 text-xs text-gray-400">
            <FileText className="w-3.5 h-3.5" />
            {wordCount} words · ~{readTime} min read
          </div>

          <div className="flex items-center gap-2">
            <span className={`hidden sm:inline badge text-xs ${form.status === 'published' ? 'badge-green' : 'badge-yellow'}`}>
              {form.status === 'published' ? 'Published' : 'Draft'}
            </span>
            <button
              type="button"
              onClick={() => save('draft')}
              disabled={loading}
              className="btn-secondary text-sm py-1.5 px-3 flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save Draft</span>
            </button>
            {form.status !== 'published' ? (
              <button
                type="button"
                onClick={() => save('published')}
                disabled={loading}
                className="btn-primary text-sm py-1.5 px-3 flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Publish</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => save('published')}
                disabled={loading}
                className="btn-primary text-sm py-1.5 px-3 flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Update</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Main editor ── */}
          <div className="lg:col-span-2 space-y-5">
            {/* Title */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <textarea
                className={`w-full text-3xl font-serif font-bold text-gray-900 resize-none border-none outline-none placeholder-gray-300 leading-tight bg-transparent ${errors.title ? 'border-b-2 border-red-400' : ''}`}
                rows={2}
                placeholder="Your blog title…"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                maxLength={255}
              />
              {errors.title && (
                <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
                  <AlertCircle className="w-3 h-3" /> {errors.title}
                </p>
              )}
              <div className="text-xs text-gray-400 text-right mt-1">{form.title.length}/255</div>
            </div>

            {/* Content */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <label className="form-label mb-2">Content *</label>
              <textarea
                className={`w-full form-input resize-none font-mono text-sm leading-relaxed ${errors.content ? 'border-red-400' : ''}`}
                rows={24}
                placeholder="Write your blog content here…"
                value={form.content}
                onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              />
              {errors.content && (
                <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
                  <AlertCircle className="w-3 h-3" /> {errors.content}
                </p>
              )}
            </div>
          </div>

          {/* ── Sidebar ── */}
          <div className="space-y-4">
            {/* Cover image */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-1.5">
                <Image className="w-4 h-4 text-gray-400" /> Cover Image
              </h3>
              <input
                type="url"
                className="form-input text-sm"
                placeholder="Paste a Pexels image URL…"
                value={form.cover_image}
                onChange={e => setForm(f => ({ ...f, cover_image: e.target.value }))}
              />
              {form.cover_image && (
                <div className="mt-3 relative rounded-xl overflow-hidden h-36 bg-gray-100 group">
                  <img
                    src={form.cover_image}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                  <button
                    type="button"
                    onClick={() => setForm(f => ({ ...f, cover_image: '' }))}
                    className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Category — loaded from Supabase */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-gray-400" /> Category
              </h3>
              <select
                className="form-input text-sm"
                value={form.category_id ?? ''}
                onChange={e => handleCategoryChange(e.target.value)}
              >
                <option value="">— Select category —</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              {selectedCat && (
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium text-white"
                    style={{ backgroundColor: selectedCat.color }}
                  >
                    {selectedCat.name}
                  </span>
                  {selectedCat.description && (
                    <span className="text-xs text-gray-400">{selectedCat.description}</span>
                  )}
                </div>
              )}
              {categories.length === 0 && (
                <p className="text-xs text-gray-400 mt-2">No categories yet — ask an admin to create some.</p>
              )}
            </div>

            {/* Tags */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Tags <span className="text-gray-400 font-normal">({form.tags.length}/10)</span>
              </h3>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  className="form-input text-sm flex-1"
                  placeholder="Add a tag…"
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                  maxLength={30}
                />
                <button type="button" onClick={addTag} className="btn-secondary px-3 py-2">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {form.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.tags.map(tag => (
                    <span key={tag} className="badge-blue flex items-center gap-1 text-xs">
                      #{tag}
                      <button type="button" onClick={() => removeTag(tag)} className="hover:text-blue-900">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Status */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Status</h3>
              <div className="grid grid-cols-2 gap-2">
                {(['draft', 'published'] as BlogStatus[]).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, status: s }))}
                    className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all ${
                      form.status === s
                        ? s === 'published'
                          ? 'bg-green-600 text-white border-green-600'
                          : 'bg-yellow-500 text-white border-yellow-500'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {s === 'draft' ? '📝 Draft' : '🚀 Published'}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick actions */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-2">
              <button
                type="button"
                onClick={() => save(form.status)}
                disabled={loading}
                className="btn-primary w-full text-sm py-2.5 flex items-center justify-center gap-2"
              >
                {loading
                  ? <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Saving…</>
                  : <><Save className="w-4 h-4" /> {mode === 'create' ? 'Save Blog' : 'Update Blog'}</>
                }
              </button>
              {mode === 'edit' && (
                <Link to={`/blogs/${id}`} className="btn-secondary w-full text-sm py-2.5 flex items-center justify-center gap-2">
                  <Eye className="w-4 h-4" /> Preview
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

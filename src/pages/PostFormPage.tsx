import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { X, Plus, AlertCircle, Image } from 'lucide-react';
import { postsApi } from '../api/posts';
import { categoriesApi } from '../api/categories';
import type { Category, Post } from '../types';
import toast from 'react-hot-toast';

interface Props { mode: 'create' | 'edit'; }

export default function PostFormPage({ mode }: Props) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState({
    title: '', content: '', excerpt: '', coverImageUrl: '',
    status: 'DRAFT' as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED',
    tags: [] as string[], categories: [] as string[],
  });
  const [tagInput, setTagInput] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(mode === 'edit');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    categoriesApi.getAll().then(r => setCategories(r.data.data)).catch(() => {});
    if (mode === 'edit' && id) {
      postsApi.getById(id).then(r => {
        const p = r.data.data;
        setForm({
          title: p.title, content: p.content, excerpt: p.excerpt || '',
          coverImageUrl: p.coverImageUrl || '', status: p.status,
          tags: p.tags, categories: p.categories,
        });
      }).catch(() => navigate('/dashboard')).finally(() => setFetching(false));
    }
  }, [id, mode]);

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !form.tags.includes(t)) {
      setForm(f => ({ ...f, tags: [...f.tags, t] }));
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => setForm(f => ({ ...f, tags: f.tags.filter(t => t !== tag) }));

  const toggleCategory = (cat: string) =>
    setForm(f => ({
      ...f,
      categories: f.categories.includes(cat) ? f.categories.filter(c => c !== cat) : [...f.categories, cat],
    }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.content.trim()) e.content = 'Content is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent, publishNow = false) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    const payload = { ...form, status: publishNow ? 'PUBLISHED' as const : form.status };
    try {
      if (mode === 'create') {
        const res = await postsApi.create(payload);
        toast.success('Post created!');
        navigate(`/posts/${res.data.data.id}`);
      } else {
        const res = await postsApi.update(id!, payload);
        toast.success('Post updated!');
        navigate(`/posts/${res.data.data.id}`);
      }
    } catch {} finally { setLoading(false); }
  };

  if (fetching) return <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-serif text-2xl font-bold text-gray-900 mb-6">
        {mode === 'create' ? 'Write a New Article' : 'Edit Article'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main */}
          <div className="lg:col-span-2 space-y-5">
            <div className="card p-5 space-y-4">
              <div>
                <label className="form-label">Title *</label>
                <input type="text" className={`form-input text-lg font-medium ${errors.title ? 'border-red-500' : ''}`}
                  placeholder="Give your article a compelling title..."
                  value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                {errors.title && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.title}</p>}
              </div>

              <div>
                <label className="form-label">Excerpt</label>
                <textarea className="form-input resize-none" rows={2}
                  placeholder="A brief summary of your article (optional)"
                  value={form.excerpt} onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))} />
              </div>

              <div>
                <label className="form-label">Content *</label>
                <textarea className={`form-input resize-none font-mono text-sm ${errors.content ? 'border-red-500' : ''}`}
                  rows={18} placeholder="Write your article content here..."
                  value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} />
                {errors.content && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.content}</p>}
                <p className="text-xs text-gray-400 mt-1">{form.content.length} characters</p>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Publish */}
            <div className="card p-4">
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">Publish Settings</h3>
              <div className="mb-3">
                <label className="form-label text-xs">Status</label>
                <select className="form-input text-sm" value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}>
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <button type="submit" disabled={loading} className="btn-primary text-sm py-2">
                  {loading ? 'Saving...' : mode === 'create' ? 'Save Post' : 'Update Post'}
                </button>
                {form.status !== 'PUBLISHED' && (
                  <button type="button" disabled={loading} onClick={e => handleSubmit(e, true)}
                    className="btn-secondary text-sm py-2">
                    Publish Now
                  </button>
                )}
              </div>
            </div>

            {/* Cover image */}
            <div className="card p-4">
              <h3 className="font-semibold text-gray-900 mb-3 text-sm flex items-center gap-1.5">
                <Image className="w-4 h-4" /> Cover Image
              </h3>
              <input type="url" className="form-input text-sm" placeholder="https://... (Pexels URL)"
                value={form.coverImageUrl} onChange={e => setForm(f => ({ ...f, coverImageUrl: e.target.value }))} />
              {form.coverImageUrl && (
                <div className="mt-2 rounded-lg overflow-hidden h-28 bg-gray-100">
                  <img src={form.coverImageUrl} alt="Cover preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            {/* Tags */}
            <div className="card p-4">
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">Tags</h3>
              <div className="flex gap-2 mb-2">
                <input type="text" className="form-input text-sm flex-1" placeholder="Add tag"
                  value={tagInput} onChange={e => setTagInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} />
                <button type="button" onClick={addTag} className="btn-secondary text-sm px-3"><Plus className="w-4 h-4" /></button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {form.tags.map(tag => (
                  <span key={tag} className="badge-blue flex items-center gap-1">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} className="hover:text-blue-900 ml-0.5">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Categories */}
            {categories.length > 0 && (
              <div className="card p-4">
                <h3 className="font-semibold text-gray-900 mb-3 text-sm">Categories</h3>
                <div className="space-y-1.5">
                  {categories.map(cat => (
                    <label key={cat.id} className="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" className="rounded border-gray-300 text-blue-600 cursor-pointer"
                        checked={form.categories.includes(cat.name)}
                        onChange={() => toggleCategory(cat.name)} />
                      <span className="text-sm text-gray-700 group-hover:text-gray-900">{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

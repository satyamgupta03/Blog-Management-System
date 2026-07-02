import { useState, useEffect, useCallback } from 'react';
import {
  Tag, Plus, Edit3, Trash2, X, Check, AlertCircle,
  Palette, FileText, Hash, BookOpen, ChevronRight,
} from 'lucide-react';
import { blogCategoriesApi } from '../api/blogCategories';
import type { BlogCategory, BlogCategoryFormData } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const PRESET_COLORS = [
  '#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444',
  '#06b6d4', '#f97316', '#ec4899', '#6366f1', '#6b7280',
  '#14b8a6', '#a855f7', '#f43f5e', '#84cc16', '#0ea5e9',
];

interface FormState {
  name: string;
  description: string;
  color: string;
}

const EMPTY_FORM: FormState = { name: '', description: '', color: '#3b82f6' };

export default function AdminCategoriesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [blogCounts, setBlogCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Create modal state
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<FormState>(EMPTY_FORM);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  // Edit modal state
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<FormState>(EMPTY_FORM);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, counts] = await Promise.all([
        blogCategoriesApi.getAll(),
        blogCategoriesApi.getBlogCounts(),
      ]);
      setCategories(cats);
      setBlogCounts(counts);
    } catch {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = (form: FormState): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Name is required';
    else if (form.name.trim().length > 60) e.name = 'Name must be under 60 characters';
    if (!form.color) e.color = 'Color is required';
    return e;
  };

  // ── Create ────────────────────────────────────────────────────────────────
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(createForm);
    if (Object.keys(errs).length) { setCreateErrors(errs); return; }
    setCreating(true);
    try {
      await blogCategoriesApi.create(createForm as BlogCategoryFormData, user!.id);
      toast.success(`Category "${createForm.name}" created`);
      setShowCreate(false);
      setCreateForm(EMPTY_FORM);
      setCreateErrors({});
      load();
    } catch (err: any) {
      const msg = err.message?.includes('unique') ? 'A category with that name already exists' : err.message;
      toast.error(msg ?? 'Failed to create category');
    } finally {
      setCreating(false);
    }
  };

  // ── Edit ──────────────────────────────────────────────────────────────────
  const openEdit = (cat: BlogCategory) => {
    setEditId(cat.id);
    setEditForm({ name: cat.name, description: cat.description, color: cat.color });
    setEditErrors({});
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId) return;
    const errs = validate(editForm);
    if (Object.keys(errs).length) { setEditErrors(errs); return; }
    setSaving(true);
    try {
      await blogCategoriesApi.update(editId, editForm as BlogCategoryFormData);
      toast.success('Category updated');
      setEditId(null);
      load();
    } catch (err: any) {
      const msg = err.message?.includes('unique') ? 'A category with that name already exists' : err.message;
      toast.error(msg ?? 'Failed to update category');
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (cat: BlogCategory) => {
    const count = blogCounts[cat.id] ?? 0;
    const msg = count > 0
      ? `This category has ${count} blog${count > 1 ? 's' : ''}. Deleting it will unassign those blogs. Continue?`
      : `Delete category "${cat.name}"? This cannot be undone.`;
    if (!confirm(msg)) return;
    setDeletingId(cat.id);
    try {
      await blogCategoriesApi.delete(cat.id);
      toast.success('Category deleted');
      load();
    } catch {
      toast.error('Failed to delete category');
    } finally {
      setDeletingId(null);
    }
  };

  const CategoryForm = ({
    form, setForm, errors, onSubmit, submitting, submitLabel, onCancel,
  }: {
    form: FormState;
    setForm: (f: FormState) => void;
    errors: Record<string, string>;
    onSubmit: (e: React.FormEvent) => void;
    submitting: boolean;
    submitLabel: string;
    onCancel: () => void;
  }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Name */}
      <div>
        <label className="form-label flex items-center gap-1.5">
          <Hash className="w-3.5 h-3.5 text-gray-400" /> Name *
        </label>
        <input
          type="text"
          className={`form-input ${errors.name ? 'border-red-400' : ''}`}
          placeholder="e.g. Technology"
          maxLength={60}
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
          autoFocus
        />
        {errors.name && (
          <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> {errors.name}
          </p>
        )}
      </div>

      {/* Description */}
      <div>
        <label className="form-label flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-gray-400" /> Description
        </label>
        <textarea
          className="form-input resize-none"
          rows={2}
          placeholder="Short description (optional)"
          value={form.description}
          onChange={e => setForm({ ...form, description: e.target.value })}
        />
      </div>

      {/* Color */}
      <div>
        <label className="form-label flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-gray-400" /> Badge Color
        </label>
        <div className="flex items-center gap-3 flex-wrap">
          {PRESET_COLORS.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setForm({ ...form, color: c })}
              className={`w-7 h-7 rounded-full transition-all border-2 ${
                form.color === c ? 'border-gray-900 scale-110 shadow-md' : 'border-transparent hover:scale-105'
              }`}
              style={{ backgroundColor: c }}
              title={c}
            />
          ))}
          <div className="flex items-center gap-2 ml-1">
            <input
              type="color"
              value={form.color}
              onChange={e => setForm({ ...form, color: e.target.value })}
              className="w-8 h-8 rounded cursor-pointer border border-gray-200"
              title="Custom color"
            />
            <span className="text-xs text-gray-500 font-mono">{form.color}</span>
          </div>
        </div>
        {/* Preview badge */}
        <div className="mt-3">
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium text-white"
            style={{ backgroundColor: form.color }}
          >
            {form.name || 'Preview'}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary flex items-center gap-1.5"
        >
          {submitting
            ? <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Saving…</>
            : <><Check className="w-4 h-4" /> {submitLabel}</>
          }
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <Tag className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold text-gray-900">Blog Categories</h1>
            <p className="text-sm text-gray-500">Manage categories that blogs are organised into</p>
          </div>
        </div>
        <button
          onClick={() => { setShowCreate(true); setCreateForm(EMPTY_FORM); setCreateErrors({}); }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> New Category
        </button>
      </div>

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 relative">
            <button
              onClick={() => setShowCreate(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="font-serif text-xl font-bold text-gray-900 mb-5 flex items-center gap-2">
              <Plus className="w-5 h-5 text-blue-600" /> Create Category
            </h2>
            <CategoryForm
              form={createForm}
              setForm={setCreateForm}
              errors={createErrors}
              onSubmit={handleCreate}
              submitting={creating}
              submitLabel="Create Category"
              onCancel={() => setShowCreate(false)}
            />
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 relative">
            <button
              onClick={() => setEditId(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="font-serif text-xl font-bold text-gray-900 mb-5 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-blue-600" /> Edit Category
            </h2>
            <CategoryForm
              form={editForm}
              setForm={setEditForm}
              errors={editErrors}
              onSubmit={handleEdit}
              submitting={saving}
              submitLabel="Save Changes"
              onCancel={() => setEditId(null)}
            />
          </div>
        </div>
      )}

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
            <Tag className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">{categories.length}</p>
            <p className="text-xs text-gray-500">Total Categories</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">
              {Object.values(blogCounts).reduce((a, b) => a + b, 0)}
            </p>
            <p className="text-xs text-gray-500">Categorised Blogs</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3 sm:col-span-1 col-span-2">
          <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
            <Hash className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">
              {categories.filter(c => (blogCounts[c.id] ?? 0) > 0).length}
            </p>
            <p className="text-xs text-gray-500">Active Categories</p>
          </div>
        </div>
      </div>

      {/* Categories table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900 text-sm">All Categories</h2>
          <span className="text-xs text-gray-400">{categories.length} total</span>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : categories.length === 0 ? (
          <div className="text-center py-16">
            <Tag className="w-12 h-12 mx-auto text-gray-200 mb-3" />
            <p className="font-medium text-gray-600 mb-1">No categories yet</p>
            <button onClick={() => setShowCreate(true)} className="btn-primary text-sm mt-3">
              Create first category
            </button>
          </div>
        ) : (
          <>
            {/* Column headers */}
            <div className="hidden sm:grid grid-cols-12 gap-3 px-5 py-2.5 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <div className="col-span-1">Color</div>
              <div className="col-span-3">Name</div>
              <div className="col-span-4">Description</div>
              <div className="col-span-2">Slug</div>
              <div className="col-span-1 text-center">Blogs</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>

            <div className="divide-y divide-gray-100">
              {categories.map(cat => {
                const count = blogCounts[cat.id] ?? 0;
                const isDeleting = deletingId === cat.id;
                return (
                  <div
                    key={cat.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 px-5 py-4 hover:bg-gray-50/60 transition-colors items-center"
                  >
                    {/* Color swatch */}
                    <div className="sm:col-span-1 flex items-center">
                      <div
                        className="w-8 h-8 rounded-lg shadow-sm flex-shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                    </div>

                    {/* Name */}
                    <div className="sm:col-span-3">
                      <span
                        className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold text-white"
                        style={{ backgroundColor: cat.color }}
                      >
                        {cat.name}
                      </span>
                    </div>

                    {/* Description */}
                    <div className="sm:col-span-4">
                      <p className="text-sm text-gray-500 line-clamp-1">
                        {cat.description || <span className="italic text-gray-300">No description</span>}
                      </p>
                    </div>

                    {/* Slug */}
                    <div className="sm:col-span-2">
                      <code className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded font-mono">
                        /{cat.slug}
                      </code>
                    </div>

                    {/* Blog count */}
                    <div className="sm:col-span-1 flex justify-center">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                        count > 0 ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-400'
                      }`}>
                        <BookOpen className="w-3 h-3" /> {count}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="sm:col-span-1 flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEdit(cat)}
                        title="Edit"
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(cat)}
                        disabled={isDeleting}
                        title="Delete"
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                      >
                        {isDeleting
                          ? <span className="w-4 h-4 border-2 border-red-300 border-t-red-600 rounded-full animate-spin block" />
                          : <Trash2 className="w-4 h-4" />
                        }
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Help note */}
      <div className="mt-4 flex items-start gap-2 text-xs text-gray-400">
        <ChevronRight className="w-4 h-4 flex-shrink-0 mt-0.5" />
        Deleting a category unassigns it from blogs — the blogs themselves are not deleted.
        The category selector in the Blog editor pulls live from this list.
      </div>
    </div>
  );
}

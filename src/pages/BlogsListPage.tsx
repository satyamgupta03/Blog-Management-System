import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search, Calendar, ArrowRight, SlidersHorizontal } from 'lucide-react';
import { blogsApi } from '../api/blogs';
import { blogCategoriesApi } from '../api/blogCategories';
import type { Blog, BlogCategory } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import Pagination from '../components/Pagination';

function BlogCard({ blog, categoryColor }: { blog: Blog; categoryColor?: string }) {
  const date = new Date(blog.created_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
  const wordCount = blog.content.trim().split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <article className="card group hover:shadow-md transition-all duration-200 flex flex-col">
      {/* Cover */}
      <div className="overflow-hidden bg-gradient-to-br from-blue-50 to-slate-100 h-44 flex-shrink-0">
        {blog.cover_image ? (
          <img
            src={blog.cover_image}
            alt={blog.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-12 h-12 text-blue-200" />
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1">
        {/* Category + read time */}
        <div className="flex items-center justify-between mb-2">
          {blog.category ? (
            <span
              className="badge text-xs text-white font-medium"
              style={{ backgroundColor: categoryColor ?? '#3b82f6' }}
            >
              {blog.category}
            </span>
          ) : <span />}
          <span className="text-xs text-gray-400 ml-auto">{readTime} min read</span>
        </div>

        {/* Title */}
        <Link to={`/blogs/${blog.id}`}>
          <h2 className="font-serif font-bold text-gray-900 text-lg leading-snug group-hover:text-blue-600 transition-colors mb-2 line-clamp-2">
            {blog.title}
          </h2>
        </Link>

        {/* Excerpt */}
        <p className="text-sm text-gray-500 line-clamp-3 leading-relaxed flex-1">
          {blog.content.replace(/\n+/g, ' ').slice(0, 180)}{blog.content.length > 180 ? '…' : ''}
        </p>

        {/* Tags */}
        {blog.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {blog.tags.slice(0, 3).map(t => (
              <span key={t} className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">#{t}</span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
              {blog.author_name?.[0]?.toUpperCase() ?? '?'}
            </div>
            <span className="text-xs font-medium text-gray-700">{blog.author_name || 'Anonymous'}</span>
          </div>
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <Calendar className="w-3 h-3" />{date}
          </span>
        </div>
      </div>
    </article>
  );
}

export default function BlogsListPage() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const PAGE_SIZE = 9;

  // Load categories once
  useEffect(() => {
    blogCategoriesApi.getAll().then(setCategories).catch(() => {});
  }, []);

  // Reset page when filter changes
  useEffect(() => {
    setPage(0);
  }, [selectedCatId]);

  // Fetch blogs whenever page or category changes
  useEffect(() => {
    setLoading(true);
    const fetch = selectedCatId
      ? blogsApi.getByCategoryId(selectedCatId, page, PAGE_SIZE)
      : blogsApi.getPublished(page, PAGE_SIZE);

    fetch
      .then(res => { setBlogs(res.data); setTotal(res.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedCatId, page]);

  // Client-side search filter (applied on top of paginated results)
  const filtered = search.trim()
    ? blogs.filter(b =>
        b.title.toLowerCase().includes(search.toLowerCase()) ||
        b.author_name.toLowerCase().includes(search.toLowerCase()) ||
        b.tags.some(t => t.includes(search.toLowerCase()))
      )
    : blogs;

  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Build color lookup from categories
  const colorMap: Record<string, string> = {};
  categories.forEach(c => { colorMap[c.name] = c.color; });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-3xl font-bold text-gray-900">Blog</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {total > 0 ? `${total} published article${total > 1 ? 's' : ''}` : 'Explore stories from our community'}
          </p>
        </div>
        <Link to="/blogs/create" className="btn-primary self-start flex items-center gap-2 text-sm">
          Write a Blog <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by title, author, or tag…"
            className="form-input pl-10"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Link
          to="/blogs/search"
          className="btn-secondary text-sm flex items-center gap-2 self-start sm:self-auto"
          title="Advanced search with filters and sorting"
        >
          <SlidersHorizontal className="w-4 h-4" /> Advanced Search
        </Link>
      </div>

      {/* Category filter pills — from Supabase */}
      <div className="flex gap-2 flex-wrap mb-8">
        <button
          onClick={() => setSelectedCatId(null)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
            selectedCatId === null
              ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
              : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
          }`}
        >
          All
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCatId(cat.id === selectedCatId ? null : cat.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              selectedCatId === cat.id
                ? 'text-white border-transparent shadow-sm'
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
            }`}
            style={selectedCatId === cat.id ? { backgroundColor: cat.color, borderColor: cat.color } : {}}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner size="lg" />
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="w-14 h-14 mx-auto text-gray-200 mb-4" />
          <h2 className="text-lg font-semibold text-gray-700 mb-1">No blogs found</h2>
          <p className="text-sm text-gray-400 mb-5">
            {search ? 'Try a different search term' : 'Be the first to write one!'}
          </p>
          <Link to="/blogs/create" className="btn-primary text-sm">Start Writing</Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(blog => (
              <BlogCard
                key={blog.id}
                blog={blog}
                categoryColor={colorMap[blog.category]}
              />
            ))}
          </div>
          {!search && (
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          )}
        </>
      )}
    </div>
  );
}

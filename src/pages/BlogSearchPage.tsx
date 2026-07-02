import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search, BookOpen, Calendar, ArrowLeft, X, SlidersHorizontal,
  ChevronDown, Tag, User, Folder, SortAsc,
} from 'lucide-react';
import { blogSearchApi } from '../api/blogs';
import type { BlogSortField, SortDirection } from '../api/blogs';
import { blogCategoriesApi } from '../api/blogCategories';
import type { Blog, BlogCategory } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import Pagination from '../components/Pagination';

const PAGE_SIZE = 9;

const SORT_OPTIONS: { value: BlogSortField; label: string }[] = [
  { value: 'created_at', label: 'Date' },
  { value: 'title', label: 'Title' },
  { value: 'author_name', label: 'Author' },
];

function BlogCard({ blog, categoryColor }: { blog: Blog; categoryColor?: string }) {
  const date = new Date(blog.created_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
  const wordCount = blog.content.trim().split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <article className="card group hover:shadow-md transition-all duration-200 flex flex-col">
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

        <Link to={`/blogs/${blog.id}`}>
          <h2 className="font-serif font-bold text-gray-900 text-lg leading-snug group-hover:text-blue-600 transition-colors mb-2 line-clamp-2">
            {blog.title}
          </h2>
        </Link>

        <p className="text-sm text-gray-500 line-clamp-3 leading-relaxed flex-1">
          {blog.content.replace(/\n+/g, ' ').slice(0, 180)}{blog.content.length > 180 ? '…' : ''}
        </p>

        {blog.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {blog.tags.slice(0, 3).map(t => (
              <span key={t} className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">#{t}</span>
            ))}
          </div>
        )}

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

function FilterChip({ icon, label, onClear }: { icon: React.ReactNode; label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-medium pl-2.5 pr-1.5 py-1 rounded-full">
      {icon}
      {label}
      <button
        onClick={onClear}
        className="ml-0.5 p-0.5 rounded-full hover:bg-blue-200 transition-colors"
        aria-label="Clear filter"
      >
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

export default function BlogSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Read initial state from URL
  const initialQuery = searchParams.get('q') ?? '';
  const initialCategory = searchParams.get('category') ?? '';
  const initialAuthor = searchParams.get('author') ?? '';
  const initialTag = searchParams.get('tag') ?? '';
  const initialSort = (searchParams.get('sort') as BlogSortField) ?? 'created_at';
  const initialDir = (searchParams.get('dir') as SortDirection) ?? 'desc';
  const initialPage = parseInt(searchParams.get('page') ?? '0', 10) || 0;

  const [query, setQuery] = useState(initialQuery);
  const [categoryId, setCategoryId] = useState<string>(initialCategory);
  const [author, setAuthor] = useState(initialAuthor);
  const [tag, setTag] = useState(initialTag);
  const [sort, setSort] = useState<BlogSortField>(initialSort);
  const [direction, setDirection] = useState<SortDirection>(initialDir);
  const [page, setPage] = useState(initialPage);

  const [results, setResults] = useState<Blog[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Load categories once
  useEffect(() => {
    blogCategoriesApi.getAll().then(setCategories).catch(() => {});
  }, []);

  // Sync URL search params whenever filters change
  useEffect(() => {
    const params: Record<string, string> = {};
    if (query.trim()) params.q = query.trim();
    if (categoryId) params.category = categoryId;
    if (author.trim()) params.author = author.trim();
    if (tag.trim()) params.tag = tag.trim();
    if (sort !== 'created_at') params.sort = sort;
    if (direction !== 'desc') params.dir = direction;
    if (page > 0) params.page = String(page);
    setSearchParams(params, { replace: true });
  }, [query, categoryId, author, tag, sort, direction, page, setSearchParams]);

  // Reset page when any filter changes
  useEffect(() => {
    setPage(0);
  }, [query, categoryId, author, tag, sort, direction]);

  // Debounced search
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(t);
  }, [query]);

  const doSearch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await blogSearchApi.search({
        query: debouncedQuery,
        categoryId: categoryId || null,
        author,
        tag,
        sort,
        direction,
        page,
        size: PAGE_SIZE,
      });
      setResults(res.data);
      setTotal(res.count);
    } catch {
      setResults([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, categoryId, author, tag, sort, direction, page]);

  useEffect(() => { doSearch(); }, [doSearch]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const colorMap = useMemo(() => {
    const m: Record<string, string> = {};
    categories.forEach(c => { m[c.name] = c.color; });
    return m;
  }, [categories]);

  const hasActiveFilters = !!(query.trim() || categoryId || author.trim() || tag.trim());
  const clearAll = () => {
    setQuery('');
    setCategoryId('');
    setAuthor('');
    setTag('');
    setSort('created_at');
    setDirection('desc');
    setPage(0);
  };

  const activeCategory = categories.find(c => c.id === categoryId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <Link to="/blogs" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors mb-3">
          <ArrowLeft className="w-4 h-4" /> Back to Blog
        </Link>
        <h1 className="font-serif text-3xl font-bold text-gray-900">Search Blogs</h1>
        <p className="text-gray-500 mt-1 text-sm">
          Find articles by title, category, author, or tags.
        </p>
      </div>

      {/* Search bar */}
      <div className="relative mb-4">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by blog title…"
          className="form-input pl-10 pr-10 text-base"
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Advanced toggle + sort */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <button
          onClick={() => setShowAdvanced(v => !v)}
          className={`inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-lg border transition-all ${
            showAdvanced || (author.trim() || tag.trim())
              ? 'bg-blue-50 text-blue-700 border-blue-200'
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" /> Filters
        </button>

        <div className="flex items-center gap-2 ml-auto">
          <span className="text-xs text-gray-400 hidden sm:flex items-center gap-1">
            <SortAsc className="w-3.5 h-3.5" /> Sort
          </span>
          <div className="relative">
            <select
              value={sort}
              onChange={e => setSort(e.target.value as BlogSortField)}
              className="appearance-none bg-white border border-gray-300 rounded-lg pl-3 pr-8 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
            >
              {SORT_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <button
            onClick={() => setDirection(d => d === 'asc' ? 'desc' : 'asc')}
            className="btn-secondary px-3 py-2 text-sm"
            title={direction === 'asc' ? 'Ascending' : 'Descending'}
          >
            {direction === 'asc' ? 'A→Z' : 'Z→A'}
          </button>
        </div>
      </div>

      {/* Advanced filters */}
      {showAdvanced && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4 space-y-4 animate-fade-in">
          <div>
            <label className="form-label flex items-center gap-1.5">
              <Folder className="w-3.5 h-3.5 text-gray-400" /> Category
            </label>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setCategoryId('')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                  !categoryId
                    ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                }`}
              >
                All categories
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryId(cat.id === categoryId ? '' : cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    cat.id === categoryId
                      ? 'text-white border-transparent shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                  }`}
                  style={cat.id === categoryId ? { backgroundColor: cat.color, borderColor: cat.color } : {}}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-gray-400" /> Author
              </label>
              <input
                type="text"
                placeholder="Author name…"
                className="form-input"
                value={author}
                onChange={e => setAuthor(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-gray-400" /> Tag
              </label>
              <input
                type="text"
                placeholder="Tag name…"
                className="form-input"
                value={tag}
                onChange={e => setTag(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Active filter chips + result count */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {query.trim() && (
          <FilterChip
            icon={<Search className="w-3 h-3" />}
            label={`"${query.trim()}"`}
            onClear={() => setQuery('')}
          />
        )}
        {activeCategory && (
          <FilterChip
            icon={<Folder className="w-3 h-3" />}
            label={activeCategory.name}
            onClear={() => setCategoryId('')}
          />
        )}
        {author.trim() && (
          <FilterChip
            icon={<User className="w-3 h-3" />}
            label={author.trim()}
            onClear={() => setAuthor('')}
          />
        )}
        {tag.trim() && (
          <FilterChip
            icon={<Tag className="w-3 h-3" />}
            label={`#${tag.trim()}`}
            onClear={() => setTag('')}
          />
        )}
        {hasActiveFilters && (
          <button
            onClick={clearAll}
            className="text-xs text-gray-500 hover:text-red-600 underline underline-offset-2 transition-colors ml-1"
          >
            Clear all
          </button>
        )}
        <span className="text-sm text-gray-500 ml-auto">
          {loading ? 'Searching…' : `${total} result${total !== 1 ? 's' : ''}`}
        </span>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner size="lg" />
      ) : results.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="w-14 h-14 mx-auto text-gray-200 mb-4" />
          <h2 className="text-lg font-semibold text-gray-700 mb-1">No blogs found</h2>
          <p className="text-sm text-gray-400 mb-5">
            {hasActiveFilters ? 'Try adjusting your filters or search terms.' : 'No published blogs yet.'}
          </p>
          {hasActiveFilters ? (
            <button onClick={clearAll} className="btn-secondary text-sm">Clear filters</button>
          ) : (
            <Link to="/blogs/create" className="btn-primary text-sm">Write the first blog</Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map(blog => (
              <BlogCard
                key={blog.id}
                blog={blog}
                categoryColor={colorMap[blog.category]}
              />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

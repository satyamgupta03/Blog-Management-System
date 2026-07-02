import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, BookOpen, Tag } from 'lucide-react';
import { postsApi } from '../api/posts';
import type { Post, PageResponse } from '../types';
import PostCard from '../components/PostCard';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';

export default function PostsPage() {
  const [data, setData] = useState<PageResponse<Post> | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    postsApi.getPublished(page, 9)
      .then(res => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-gray-900 mb-2">All Articles</h1>
        <p className="text-gray-500">Discover stories, ideas, and expertise from writers around the world.</p>
      </div>

      {loading ? (
        <LoadingSpinner size="lg" />
      ) : !data || data.content.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">No articles yet</h2>
          <p className="text-gray-500 mb-6">Be the first to share your story with the world.</p>
          <Link to="/posts/create" className="btn-primary">Start Writing</Link>
        </div>
      ) : (
        <>
          <div className="mb-4 text-sm text-gray-500">
            Showing {data.content.length} of {data.totalElements} articles
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.content.map(post => <PostCard key={post.id} post={post} />)}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

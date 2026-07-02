import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, TrendingUp, BookOpen, Users, Feather } from 'lucide-react';
import { postsApi } from '../api/posts';
import type { Post, PageResponse } from '../types';
import PostCard from '../components/PostCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function HomePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [trending, setTrending] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      postsApi.getPublished(0, 6),
      postsApi.getTrending(),
    ]).then(([postsRes, trendingRes]) => {
      setPosts(postsRes.data.data.content);
      setTrending(trendingRes.data.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.pexels.com/photos/261662/pexels-photo-261662.jpeg?auto=compress&cs=tinysrgb&w=1600')] bg-cover bg-center opacity-10" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-blue-600/20 border border-blue-500/30 rounded-full px-4 py-1.5 text-blue-300 text-sm mb-6">
              <Feather className="w-4 h-4" /> Content Publishing Platform
            </div>
            <h1 className="font-serif text-4xl md:text-6xl font-bold leading-tight mb-6">
              Where Ideas<br />
              <span className="text-blue-400">Come to Life</span>
            </h1>
            <p className="text-lg text-slate-300 mb-8 leading-relaxed max-w-2xl">
              Share your stories, insights, and expertise with a global audience. Create, manage, and publish beautiful articles with our powerful blogging platform.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/register" className="btn-primary text-base px-6 py-3 flex items-center justify-center gap-2">
                Start Writing <ArrowRight className="w-5 h-5" />
              </Link>
              <Link to="/posts" className="bg-white/10 hover:bg-white/20 text-white border border-white/20 font-medium px-6 py-3 rounded-lg transition-all duration-200 flex items-center justify-center gap-2">
                Explore Articles <BookOpen className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-3 gap-8">
            {[
              { icon: BookOpen, label: 'Articles Published', value: '10K+' },
              { icon: Users, label: 'Active Writers', value: '2.5K+' },
              { icon: TrendingUp, label: 'Monthly Readers', value: '150K+' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex flex-col items-center text-center">
                <Icon className="w-6 h-6 text-blue-600 mb-1" />
                <span className="text-2xl font-bold text-gray-900">{value}</span>
                <span className="text-sm text-gray-500">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col lg:flex-row gap-10">
          {/* Main content */}
          <main className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl font-bold text-gray-900">Latest Articles</h2>
              <Link to="/posts" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium">
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            {loading ? (
              <LoadingSpinner />
            ) : posts.length === 0 ? (
              <div className="text-center py-16 text-gray-500">
                <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-lg font-medium">No articles yet</p>
                <p className="text-sm mt-1">Be the first to share your story!</p>
                <Link to="/posts/create" className="btn-primary mt-4 inline-flex">Start Writing</Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {posts.map(post => <PostCard key={post.id} post={post} />)}
              </div>
            )}
          </main>

          {/* Sidebar */}
          <aside className="lg:w-80 flex-shrink-0 space-y-6">
            {trending.length > 0 && (
              <div className="card p-5">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-orange-500" />
                  <h3 className="font-semibold text-gray-900">Trending</h3>
                </div>
                <div className="space-y-1">
                  {trending.map(post => <PostCard key={post.id} post={post} compact />)}
                </div>
              </div>
            )}

            <div className="card p-5 bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <h3 className="font-semibold text-gray-900 mb-2">Ready to write?</h3>
              <p className="text-sm text-gray-600 mb-4">Join thousands of writers sharing their stories every day.</p>
              <Link to="/register" className="btn-primary text-sm w-full text-center block">Create Free Account</Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

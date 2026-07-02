import { Clock, Eye, Heart, MessageCircle, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Post } from '../types';

interface PostCardProps {
  post: Post;
  compact?: boolean;
}

function timeAgo(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function PostCard({ post, compact = false }: PostCardProps) {
  const displayDate = post.publishedAt || post.createdAt;

  if (compact) {
    return (
      <Link to={`/posts/${post.id}`} className="group flex gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors">
        {post.coverImageUrl && (
          <img src={post.coverImageUrl} alt={post.title} className="w-16 h-16 object-cover rounded-lg flex-shrink-0" />
        )}
        <div className="min-w-0">
          <h4 className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2">{post.title}</h4>
          <p className="text-xs text-gray-500 mt-1">{post.authorUsername} · {timeAgo(displayDate)}</p>
        </div>
      </Link>
    );
  }

  return (
    <article className="card group hover:shadow-md transition-all duration-200 animate-fade-in">
      {post.coverImageUrl && (
        <div className="overflow-hidden h-48 bg-gray-100">
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      )}
      <div className="p-5">
        {/* Tags */}
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {post.tags.slice(0, 3).map(tag => (
              <Link key={tag} to={`/posts/tag/${tag}`} className="badge-blue text-xs hover:bg-blue-200 transition-colors">
                <Tag className="w-3 h-3 mr-1" />{tag}
              </Link>
            ))}
          </div>
        )}

        <Link to={`/posts/${post.id}`}>
          <h2 className="font-serif font-bold text-gray-900 text-lg leading-snug group-hover:text-blue-600 transition-colors mb-2 line-clamp-2">
            {post.title}
          </h2>
        </Link>

        {post.excerpt && (
          <p className="text-sm text-gray-600 line-clamp-3 mb-4 leading-relaxed">{post.excerpt}</p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <Link to={`/posts/author/${post.authorId}`} className="flex items-center gap-2 group/author">
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-semibold">
              {post.authorUsername[0].toUpperCase()}
            </div>
            <div>
              <span className="text-xs font-medium text-gray-700 group-hover/author:text-blue-600 transition-colors">{post.authorUsername}</span>
            </div>
          </Link>
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{timeAgo(displayDate)}</span>
            <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{post.viewCount}</span>
            <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" />{post.likeCount}</span>
            <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" />{post.commentCount}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

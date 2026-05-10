// src/pages/FeedPage.jsx
// Shows posts from the people you follow, newest first

import React, { useState, useEffect, useCallback } from 'react';
import PostCard from '../components/posts/PostCard';
import api from '../utils/api';

export default function FeedPage() {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchFeed = useCallback(async (pageNum) => {
    setLoading(true);
    try {
      const { data } = await api.get('/posts/feed', { params: { page: pageNum } });
      if (pageNum === 1) {
        setPosts(data.posts);
      } else {
        setPosts((prev) => [...prev, ...data.posts]);
      }
      setHasMore(data.hasMore);
    } catch (err) {
      setError('Failed to load feed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed(1);
  }, [fetchFeed]);

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchFeed(next);
  };

  const handleDelete = (postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  };

  if (error) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#dc2626' }}>{error}</div>;
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: '1.5rem 1rem' }}>
      <h2 style={{ fontWeight: 700, marginBottom: '1.25rem', color: '#111827' }}>Your feed</h2>

      {posts.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af' }}>
          <p style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>👥</p>
          <p>No posts yet. Follow some people or be the first to post!</p>
        </div>
      )}

      {posts.map((post) => (
        <PostCard key={post._id} post={post} onDelete={handleDelete} />
      ))}

      {loading && (
        <div style={{ textAlign: 'center', padding: '1rem', color: '#9ca3af' }}>Loading...</div>
      )}

      {hasMore && !loading && posts.length > 0 && (
        <button
          onClick={loadMore}
          style={{
            display: 'block', width: '100%', padding: '0.75rem',
            background: '#f3f4f6', border: 'none', borderRadius: '8px',
            cursor: 'pointer', fontSize: '0.9rem', color: '#374151',
          }}
        >
          Load more
        </button>
      )}
    </div>
  );
}

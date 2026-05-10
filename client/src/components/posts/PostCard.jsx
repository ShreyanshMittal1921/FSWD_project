// src/components/posts/PostCard.jsx
// A single post card — used in the feed and as a popup on the map

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

export default function PostCard({ post, onDelete }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(post.likes?.includes(user?._id));
  const [likesCount, setLikesCount] = useState(post.likesCount ?? post.likes?.length ?? 0);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState(post.comments || []);
  const [deleting, setDeleting] = useState(false);

  const isOwner = user?._id === (post.user?._id || post.user);

  // Optimistic like: update UI immediately, then sync with server
  const handleLike = async () => {
    const newLiked = !liked;
    setLiked(newLiked);
    setLikesCount((c) => (newLiked ? c + 1 : c - 1));
    try {
      await api.post(`/posts/${post._id}/like`);
    } catch {
      // Revert on failure
      setLiked(!newLiked);
      setLikesCount((c) => (newLiked ? c - 1 : c + 1));
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const { data } = await api.post(`/posts/${post._id}/comments`, { text: commentText });
      setComments([...comments, data]);
      setCommentText('');
    } catch (err) {
      alert('Failed to post comment');
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this post?')) return;
    setDeleting(true);
    try {
      await api.delete(`/posts/${post._id}`);
      onDelete?.(post._id);
    } catch {
      alert('Failed to delete post');
      setDeleting(false);
    }
  };

  return (
    <div style={s.card}>
      {/* Header */}
      <div style={s.header}>
        <Link to={`/profile/${post.user?._id}`} style={s.userLink}>
          <div style={s.avatar}>
            {post.user?.avatarUrl
              ? <img src={post.user.avatarUrl} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
              : post.user?.username?.[0]?.toUpperCase()}
          </div>
          <div>
            <div style={s.username}>{post.user?.username}</div>
            {post.locationName && <div style={s.location}>📍 {post.locationName}</div>}
          </div>
        </Link>
        {isOwner && (
          <button onClick={handleDelete} disabled={deleting} style={s.deleteBtn}>
            {deleting ? '...' : '🗑'}
          </button>
        )}
      </div>

      {/* Image */}
      <img src={post.imageUrl} alt={post.caption} style={s.image} loading="lazy" />

      {/* Actions */}
      <div style={s.actions}>
        <button onClick={handleLike} style={{ ...s.actionBtn, color: liked ? '#ef4444' : '#374151' }}>
          {liked ? '❤️' : '🤍'} {likesCount}
        </button>
        <button onClick={() => setShowComments(!showComments)} style={s.actionBtn}>
          💬 {comments.length}
        </button>
      </div>

      {/* Caption */}
      {post.caption && <p style={s.caption}>{post.caption}</p>}

      {/* Comments */}
      {showComments && (
        <div style={s.comments}>
          {comments.map((c) => (
            <div key={c._id} style={s.comment}>
              <Link to={`/profile/${c.user?._id}`} style={{ fontWeight: 600, color: '#1f2937', fontSize: '0.85rem', textDecoration: 'none' }}>
                {c.user?.username}
              </Link>
              <span style={{ marginLeft: '0.5rem', color: '#374151', fontSize: '0.9rem' }}>{c.text}</span>
            </div>
          ))}
          <form onSubmit={handleComment} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment..."
              style={{ flex: 1, padding: '0.5rem', border: '1px solid #e5e7eb', borderRadius: '6px', fontSize: '0.875rem' }}
            />
            <button type="submit" style={{ padding: '0.5rem 0.75rem', background: '#6366f1', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
              Post
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

const s = {
  card: { background: '#fff', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 8px rgba(0,0,0,0.07)', marginBottom: '1rem' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem' },
  userLink: { display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none', color: 'inherit' },
  avatar: { width: 40, height: 40, borderRadius: '50%', background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#6366f1', overflow: 'hidden', fontSize: '1.1rem', flexShrink: 0 },
  username: { fontWeight: 600, fontSize: '0.9rem', color: '#1f2937' },
  location: { fontSize: '0.75rem', color: '#9ca3af' },
  image: { width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block' },
  actions: { display: 'flex', gap: '1rem', padding: '0.75rem 1rem 0.25rem' },
  actionBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '4px', color: '#374151' },
  caption: { padding: '0 1rem 0.75rem', fontSize: '0.9rem', color: '#374151', lineHeight: 1.5 },
  comments: { borderTop: '1px solid #f3f4f6', padding: '0.75rem 1rem' },
  comment: { padding: '0.25rem 0', fontSize: '0.875rem' },
  deleteBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: '#9ca3af', padding: '4px' },
};

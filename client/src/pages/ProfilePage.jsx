// src/pages/ProfilePage.jsx
// Shows a user's profile: avatar, bio, stats, and a grid of their posts

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function ProfilePage() {
  const { userId } = useParams(); // from the URL: /profile/:userId
  const { user: me } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isMyProfile = me?._id === userId;

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/users/${userId}`);
        setProfile(data.user);
        setPosts(data.posts);
        setFollowerCount(data.followerCount);
        // Check if I'm already following this person
        setFollowing(data.user.followers?.includes(me?._id));
      } catch {
        setError('User not found');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [userId]);

  const handleFollow = async () => {
    try {
      const { data } = await api.post(`/users/${userId}/follow`);
      setFollowing(data.following);
      setFollowerCount(data.followerCount);
    } catch {
      alert('Failed to follow/unfollow');
    }
  };

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;
  if (error) return <div style={{ padding: '2rem', textAlign: 'center', color: '#dc2626' }}>{error}</div>;
  if (!profile) return null;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '1.5rem 1rem' }}>
      {/* Profile header */}
      <div style={s.header}>
        <div style={s.avatar}>
          {profile.avatarUrl
            ? <img src={profile.avatarUrl} alt={profile.username} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
            : profile.username[0].toUpperCase()}
        </div>
        <div style={s.info}>
          <div style={s.usernameRow}>
            <h2 style={{ fontWeight: 700, fontSize: '1.25rem', color: '#111827' }}>
              @{profile.username}
            </h2>
            {!isMyProfile && (
              <button
                onClick={handleFollow}
                style={{
                  ...s.followBtn,
                  background: following ? '#fff' : '#6366f1',
                  color: following ? '#374151' : '#fff',
                  border: following ? '1px solid #e5e7eb' : 'none',
                }}
              >
                {following ? 'Unfollow' : 'Follow'}
              </button>
            )}
          </div>
          {profile.bio && <p style={{ color: '#6b7280', margin: '0.25rem 0', fontSize: '0.9rem' }}>{profile.bio}</p>}
          <div style={s.stats}>
            <div style={s.stat}><strong>{posts.length}</strong> posts</div>
            <div style={s.stat}><strong>{followerCount}</strong> followers</div>
            <div style={s.stat}><strong>{profile.following?.length || 0}</strong> following</div>
          </div>
        </div>
      </div>

      {/* Post grid */}
      {posts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af' }}>
          No posts yet.
          {isMyProfile && (
            <div style={{ marginTop: '0.5rem' }}>
              <Link to="/create" style={{ color: '#6366f1' }}>Create your first post →</Link>
            </div>
          )}
        </div>
      ) : (
        <div style={s.grid}>
          {posts.map((post) => (
            <div key={post._id} style={s.gridItem}>
              <img src={post.imageUrl} alt={post.caption} style={s.gridImg} loading="lazy" />
              <div style={s.gridOverlay}>
                <span>❤️ {post.likesCount || 0}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const s = {
  header: { display: 'flex', gap: '1.5rem', marginBottom: '2rem', alignItems: 'flex-start' },
  avatar: {
    width: 88, height: 88, borderRadius: '50%', background: '#e0e7ff',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '2rem', fontWeight: 700, color: '#6366f1', flexShrink: 0, overflow: 'hidden',
  },
  info: { flex: 1 },
  usernameRow: { display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' },
  followBtn: {
    padding: '0.4rem 1.25rem', borderRadius: '8px', cursor: 'pointer',
    fontWeight: 600, fontSize: '0.9rem',
  },
  stats: { display: 'flex', gap: '1.5rem', marginTop: '0.5rem' },
  stat: { fontSize: '0.9rem', color: '#374151' },
  grid: {
    display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '3px',
  },
  gridItem: { position: 'relative', aspectRatio: '1', overflow: 'hidden', cursor: 'pointer' },
  gridImg: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  gridOverlay: {
    position: 'absolute', inset: 0, background: 'rgba(0,0,0,0)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: 600, fontSize: '0.9rem',
    opacity: 0, transition: 'all 0.2s',
    // Note: for hover effect in real app use CSS classes or onMouseEnter/Leave
  },
};

// src/components/layout/Layout.jsx
// The shell around all protected pages: navbar on top, page content below

import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const styles = {
  wrapper: { display: 'flex', flexDirection: 'column', height: '100vh' },
  nav: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 1.5rem',
    height: '56px',
    background: '#fff',
    borderBottom: '1px solid #e5e7eb',
    flexShrink: 0,
  },
  logo: { fontWeight: 700, fontSize: '1.25rem', color: '#6366f1', textDecoration: 'none' },
  links: { display: 'flex', gap: '1.5rem', alignItems: 'center' },
  main: { flex: 1, overflow: 'auto' },
};

// NavLink automatically adds an "active" class when the URL matches
const linkStyle = ({ isActive }) => ({
  textDecoration: 'none',
  color: isActive ? '#6366f1' : '#374151',
  fontWeight: isActive ? 600 : 400,
  fontSize: '0.9rem',
});

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={styles.wrapper}>
      <nav style={styles.nav}>
        <NavLink to="/" style={styles.logo}>📍 LocalSocial</NavLink>
        <div style={styles.links}>
          <NavLink to="/" style={linkStyle} end>Map</NavLink>
          <NavLink to="/feed" style={linkStyle}>Feed</NavLink>
          <NavLink to="/create" style={linkStyle}>+ Post</NavLink>
          <NavLink to={`/profile/${user?._id}`} style={linkStyle}>
            {user?.username}
          </NavLink>
          <button
            onClick={handleLogout}
            style={{
              background: 'none', border: '1px solid #e5e7eb',
              padding: '4px 12px', borderRadius: '6px', cursor: 'pointer',
              fontSize: '0.85rem', color: '#6b7280',
            }}
          >
            Logout
          </button>
        </div>
      </nav>
      {/* Outlet renders the matched child route (MapPage, FeedPage, etc.) */}
      <main style={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}

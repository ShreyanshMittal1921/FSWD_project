// src/App.jsx
// Sets up React Router — defines which page renders at each URL

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Layout from './components/layout/Layout';
import MapPage from './pages/MapPage';
import FeedPage from './pages/FeedPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CreatePostPage from './pages/CreatePostPage';

// ProtectedRoute: redirects to /login if the user isn't logged in
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;
  return user ? children : <Navigate to="/login" replace />;
}

// GuestRoute: redirects logged-in users away from login/register pages
function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return !user ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    // AuthProvider makes auth state available to every component inside it
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Guest-only routes (login, register) */}
          <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />

          {/* Protected routes wrapped in the main Layout (navbar + padding) */}
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            {/* index = the default child route — renders at "/" */}
            <Route index element={<MapPage />} />
            <Route path="feed" element={<FeedPage />} />
            <Route path="create" element={<CreatePostPage />} />
            <Route path="profile/:userId" element={<ProfilePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

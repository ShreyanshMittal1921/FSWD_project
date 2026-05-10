// src/pages/CreatePostPage.jsx
// Users pick a photo, write a caption, confirm their GPS location, then post

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGeolocation } from '../hooks/useGeolocation';
import api from '../utils/api';

export default function CreatePostPage() {
  const [image, setImage] = useState(null);      // File object
  const [preview, setPreview] = useState('');    // data URL for <img> preview
  const [caption, setCaption] = useState('');
  const [locationName, setLocationName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { location, error: geoError } = useGeolocation();
  const navigate = useNavigate();

  // When location comes in, reverse-geocode it to get a human-readable name
  // (e.g. "Connaught Place, New Delhi")
  useEffect(() => {
    if (!location || locationName) return;
    const fetchPlaceName = async () => {
      try {
        const token = import.meta.env.VITE_MAPBOX_TOKEN;
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${location.lng},${location.lat}.json?access_token=${token}&types=poi,neighborhood,place&limit=1`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.features?.length) {
          setLocationName(data.features[0].place_name);
        }
      } catch {
        // Silently fail — location name is optional
      }
    };
    fetchPlaceName();
  }, [location]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImage(file);
    // Create a local URL so we can preview the image before uploading
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image) return setError('Please select an image');
    if (!location) return setError('Waiting for your location... Please allow GPS access');

    setLoading(true);
    setError('');

    try {
      // FormData is used when sending files — regular JSON can't carry binary data
      const formData = new FormData();
      formData.append('image', image);      // the file
      formData.append('caption', caption);
      formData.append('lng', location.lng);
      formData.append('lat', location.lat);
      formData.append('locationName', locationName);

      await api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }, // tell server it's a file upload
      });

      navigate('/'); // go to the map to see the new post
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create post. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 540, margin: '0 auto', padding: '1.5rem 1rem' }}>
      <h2 style={{ fontWeight: 700, marginBottom: '1.5rem', color: '#111827' }}>New post</h2>

      <form onSubmit={handleSubmit}>
        {/* Image picker */}
        <div
          onClick={() => document.getElementById('img-input').click()}
          style={{
            ...s.imagePicker,
            backgroundImage: preview ? `url(${preview})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {!preview && (
            <div style={{ textAlign: 'center', color: '#9ca3af' }}>
              <div style={{ fontSize: '2.5rem' }}>📷</div>
              <div>Click to select a photo</div>
            </div>
          )}
        </div>
        <input
          id="img-input"
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          style={{ display: 'none' }}
        />

        {/* Caption */}
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Write a caption..."
          maxLength={300}
          rows={3}
          style={s.textarea}
        />
        <div style={{ fontSize: '0.75rem', color: '#9ca3af', textAlign: 'right', marginTop: 4 }}>
          {caption.length}/300
        </div>

        {/* Location info */}
        <div style={s.locationBox}>
          <span style={{ fontSize: '1rem' }}>📍</span>
          <div style={{ flex: 1 }}>
            {geoError ? (
              <span style={{ color: '#dc2626', fontSize: '0.85rem' }}>GPS unavailable: {geoError}</span>
            ) : location ? (
              <div>
                <input
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Location name (optional)"
                  style={{ ...s.input, marginBottom: 4 }}
                />
                <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                  {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                </div>
              </div>
            ) : (
              <span style={{ color: '#9ca3af', fontSize: '0.85rem' }}>Getting your location...</span>
            )}
          </div>
        </div>

        {error && <div style={s.error}>{error}</div>}

        <button
          type="submit"
          disabled={loading || !image}
          style={{ ...s.btn, opacity: loading || !image ? 0.6 : 1 }}
        >
          {loading ? 'Posting...' : 'Share post'}
        </button>
      </form>
    </div>
  );
}

const s = {
  imagePicker: {
    width: '100%', aspectRatio: '1', background: '#f3f4f6', borderRadius: '12px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', border: '2px dashed #e5e7eb', marginBottom: '1rem', overflow: 'hidden',
  },
  textarea: {
    width: '100%', padding: '0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px',
    fontSize: '0.95rem', resize: 'vertical', outline: 'none', fontFamily: 'inherit',
  },
  locationBox: {
    display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
    background: '#f9fafb', padding: '0.75rem', borderRadius: '8px',
    margin: '1rem 0', border: '1px solid #e5e7eb',
  },
  input: {
    width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #e5e7eb',
    borderRadius: '6px', fontSize: '0.875rem', outline: 'none', background: '#fff',
  },
  error: {
    background: '#fef2f2', color: '#dc2626', padding: '0.75rem',
    borderRadius: '8px', margin: '0.75rem 0', fontSize: '0.9rem',
  },
  btn: {
    width: '100%', padding: '0.875rem', background: '#6366f1', color: '#fff',
    border: 'none', borderRadius: '8px', fontSize: '1rem', cursor: 'pointer',
    fontWeight: 600, marginTop: '0.5rem',
  },
};

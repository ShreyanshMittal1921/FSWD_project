// src/pages/MapPage.jsx
// The main map view — shows posts as pins near the user's location
// Uses react-map-gl (a React wrapper around Mapbox GL JS)

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Map, { Marker, Popup, NavigationControl } from 'react-map-gl';
import { useGeolocation } from '../hooks/useGeolocation';
import api from '../utils/api';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

// Default view: Delhi, India (change if you want a different starting point)
const DEFAULT_VIEW = { latitude: 28.6139, longitude: 77.2090, zoom: 13 };

export default function MapPage() {
  const { location, error: geoError } = useGeolocation();
  const [viewState, setViewState] = useState(DEFAULT_VIEW);
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [radius, setRadius] = useState(5000); // meters
  const [loading, setLoading] = useState(false);
  const didFlyTo = useRef(false); // so we only fly to user location once

  // When we get the user's GPS, fly the map to their position and fetch nearby posts
  useEffect(() => {
    if (location && !didFlyTo.current) {
      didFlyTo.current = true;
      setViewState((v) => ({ ...v, latitude: location.lat, longitude: location.lng, zoom: 14 }));
      fetchNearby(location.lat, location.lng);
    }
  }, [location]);

  const fetchNearby = useCallback(async (lat, lng) => {
    setLoading(true);
    try {
      const { data } = await api.get('/posts/nearby', {
        params: { lat, lng, radius },
      });
      setPosts(data.posts);
    } catch (err) {
      console.error('Failed to fetch nearby posts:', err);
    } finally {
      setLoading(false);
    }
  }, [radius]);

  // When radius slider changes, re-fetch
  useEffect(() => {
    if (location) fetchNearby(location.lat, location.lng);
  }, [radius]);

  // When the user stops panning the map, fetch posts for the new center
  const handleMapMoveEnd = useCallback((evt) => {
    const { latitude, longitude } = evt.viewState;
    fetchNearby(latitude, longitude);
  }, [fetchNearby]);

  return (
    <div style={{ height: '100%', position: 'relative' }}>
      {/* Radius slider — sits on top of the map */}
      <div style={s.controls}>
        <span style={s.label}>Radius: {(radius / 1000).toFixed(1)} km</span>
        <input
          type="range"
          min={500}
          max={20000}
          step={500}
          value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
          style={{ width: 160 }}
        />
        {loading && <span style={{ fontSize: '0.8rem', color: '#6366f1' }}>Loading...</span>}
      </div>

      {geoError && (
        <div style={s.geoError}>
          Location access denied. Enable GPS to see nearby posts.
        </div>
      )}

      <Map
        {...viewState}
        onMove={(evt) => setViewState(evt.viewState)}
        onMoveEnd={handleMapMoveEnd}
        style={{ width: '100%', height: '100%' }}
        mapStyle="mapbox://styles/mapbox/streets-v12"
        mapboxAccessToken={MAPBOX_TOKEN}
      >
        <NavigationControl position="bottom-right" />

        {/* User's own location — blue dot */}
        {location && (
          <Marker latitude={location.lat} longitude={location.lng}>
            <div style={s.myDot} title="You are here" />
          </Marker>
        )}

        {/* Post markers — one per nearby post */}
        {posts.map((post) => (
          <Marker
            key={post._id}
            latitude={post.location.coordinates[1]} // GeoJSON: [lng, lat]
            longitude={post.location.coordinates[0]}
            onClick={(e) => {
              e.originalEvent.stopPropagation(); // prevent map click event
              setSelectedPost(post);
            }}
          >
            {/* Custom marker: post thumbnail in a circle */}
            <div style={s.marker} title={post.locationName || post.caption}>
              <img
                src={post.imageUrl}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
              />
            </div>
          </Marker>
        ))}

        {/* Popup shown when a marker is clicked */}
        {selectedPost && (
          <Popup
            latitude={selectedPost.location.coordinates[1]}
            longitude={selectedPost.location.coordinates[0]}
            anchor="bottom"
            onClose={() => setSelectedPost(null)}
            closeOnClick={false}
            maxWidth="260px"
          >
            <div style={s.popup}>
              <img src={selectedPost.imageUrl} alt="" style={s.popupImg} />
              <div style={s.popupBody}>
                <div style={s.popupUser}>@{selectedPost.user?.username}</div>
                {selectedPost.locationName && (
                  <div style={s.popupLocation}>📍 {selectedPost.locationName}</div>
                )}
                {selectedPost.caption && (
                  <p style={s.popupCaption}>{selectedPost.caption}</p>
                )}
                <div style={s.popupMeta}>
                  ❤️ {selectedPost.likesCount ?? selectedPost.likes?.length ?? 0}
                  &nbsp;·&nbsp;
                  💬 {selectedPost.comments?.length ?? 0}
                </div>
              </div>
            </div>
          </Popup>
        )}
      </Map>
    </div>
  );
}

const s = {
  controls: {
    position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
    zIndex: 10, background: '#fff', padding: '0.5rem 1rem', borderRadius: '999px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.15)', display: 'flex', alignItems: 'center', gap: '0.75rem',
  },
  label: { fontSize: '0.85rem', fontWeight: 600, color: '#374151', whiteSpace: 'nowrap' },
  geoError: {
    position: 'absolute', bottom: 60, left: '50%', transform: 'translateX(-50%)',
    zIndex: 10, background: '#fef2f2', color: '#dc2626', padding: '0.5rem 1rem',
    borderRadius: '8px', fontSize: '0.85rem',
  },
  myDot: {
    width: 16, height: 16, borderRadius: '50%',
    background: '#3b82f6', border: '3px solid #fff', boxShadow: '0 0 0 2px #3b82f6',
  },
  marker: {
    width: 44, height: 44, borderRadius: '50%', border: '3px solid #fff',
    boxShadow: '0 2px 8px rgba(0,0,0,0.25)', overflow: 'hidden', cursor: 'pointer',
    transition: 'transform 0.15s',
  },
  popup: { fontFamily: 'sans-serif' },
  popupImg: { width: '100%', height: 160, objectFit: 'cover', borderRadius: '6px', display: 'block', marginBottom: '0.5rem' },
  popupBody: { padding: '0 2px' },
  popupUser: { fontWeight: 700, fontSize: '0.9rem', color: '#1f2937' },
  popupLocation: { fontSize: '0.75rem', color: '#9ca3af', margin: '2px 0' },
  popupCaption: { fontSize: '0.85rem', color: '#374151', marginTop: '4px' },
  popupMeta: { fontSize: '0.8rem', color: '#6b7280', marginTop: '6px' },
};

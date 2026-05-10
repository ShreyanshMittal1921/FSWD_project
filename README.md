# 📍 LocalSocial — Location-Based Social App

A full-stack MERN app where users share photos tagged to their GPS location, explore posts on a live map, and follow each other.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite |
| Map | Mapbox GL JS via react-map-gl |
| Backend | Node.js + Express |
| Database | MongoDB Atlas (with 2dsphere geospatial index) |
| Auth | JWT (access + refresh tokens) |
| Images | Cloudinary |

---

## Project Structure

```
localsocial/
├── server/               ← Express backend
│   ├── index.js          ← Entry point, middleware, DB connection
│   ├── models/
│   │   ├── User.js       ← User schema with GeoJSON lastLocation
│   │   └── Post.js       ← Post schema with GeoJSON location + 2dsphere index
│   ├── routes/
│   │   ├── auth.js       ← Register, login, refresh token
│   │   ├── posts.js      ← Create, nearby ($near), feed, like, comment
│   │   └── users.js      ← Profile, follow/unfollow, update location
│   └── middleware/
│       ├── auth.js       ← JWT protect middleware
│       └── upload.js     ← Multer + Cloudinary image upload
│
└── client/               ← React frontend
    ├── src/
    │   ├── App.jsx        ← Router setup, protected routes
    │   ├── context/
    │   │   └── AuthContext.jsx  ← Global auth state
    │   ├── hooks/
    │   │   └── useGeolocation.js ← Browser GPS hook
    │   ├── utils/
    │   │   └── api.js     ← Axios instance with JWT interceptor
    │   └── pages/
    │       ├── MapPage.jsx        ← Main map with nearby posts
    │       ├── FeedPage.jsx       ← Posts from followed users
    │       ├── CreatePostPage.jsx ← Photo upload + GPS tagging
    │       ├── ProfilePage.jsx    ← User profile + follow
    │       ├── LoginPage.jsx
    │       └── RegisterPage.jsx
```

---

## Setup Instructions

### Step 1 — Get your accounts and keys

You need 3 free accounts:

1. **MongoDB Atlas** — https://cloud.mongodb.com
   - Create a free cluster (M0 Sandbox)
   - Add a database user
   - Whitelist your IP (or use 0.0.0.0/0 for development)
   - Copy the connection string

2. **Cloudinary** — https://cloudinary.com
   - Sign up for free
   - Copy your Cloud Name, API Key, and API Secret from the dashboard

3. **Mapbox** — https://account.mapbox.com
   - Sign up for free
   - Copy your public access token

---

### Step 2 — Set up the backend

```bash
cd server
npm install

# Copy the example env file
cp .env.example .env

# Edit .env with your actual values
nano .env   # or open in VS Code
```

Fill in `.env`:
```
MONGO_URI=mongodb+srv://...
JWT_SECRET=any_long_random_string
JWT_REFRESH_SECRET=another_long_random_string
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
PORT=5000
CLIENT_URL=http://localhost:5173
```

Start the server:
```bash
npm run dev
# You should see:
# ✅ Connected to MongoDB Atlas
# 🚀 Server running on http://localhost:5000
```

Test it: open http://localhost:5000/api/health — you should see `{"status":"ok"}`

---

### Step 3 — Set up the frontend

```bash
cd client
npm install

cp .env.example .env
```

Fill in `client/.env`:
```
VITE_MAPBOX_TOKEN=pk.your_mapbox_token_here
VITE_API_URL=http://localhost:5000
```

Start the frontend:
```bash
npm run dev
# Vite will open http://localhost:5173
```

---

### Step 4 — Use the app

1. Register an account at http://localhost:5173/register
2. Allow location access when the browser asks
3. Create a post at `/create` — pick a photo, it auto-detects your location
4. View the map at `/` — you should see your post as a pin
5. Register a second account and follow yourself to test the feed

---

## Key Concept: How the geospatial query works

The `POST /api/posts/nearby` endpoint uses MongoDB's `$near` operator:

```js
Post.find({
  location: {
    $near: {
      $geometry: { type: 'Point', coordinates: [lng, lat] },
      $maxDistance: 5000  // meters
    }
  }
})
```

This returns posts sorted by distance automatically. It only works because the Post model has a `2dsphere` index on the `location` field. Without that index, the query would fail with an error.

---

## API Reference

### Auth
| Method | Endpoint | Body | Auth |
|---|---|---|---|
| POST | /api/auth/register | username, email, password | No |
| POST | /api/auth/login | email, password | No |
| POST | /api/auth/refresh | refreshToken | No |

### Posts
| Method | Endpoint | Notes | Auth |
|---|---|---|---|
| POST | /api/posts | multipart: image, caption, lng, lat, locationName | Yes |
| GET | /api/posts/nearby | ?lat=&lng=&radius=&page= | No |
| GET | /api/posts/feed | ?page= | Yes |
| GET | /api/posts/:id | | No |
| DELETE | /api/posts/:id | owner only | Yes |
| POST | /api/posts/:id/like | toggles | Yes |
| POST | /api/posts/:id/comments | body: text | Yes |

### Users
| Method | Endpoint | Notes | Auth |
|---|---|---|---|
| GET | /api/users/me | my profile | Yes |
| GET | /api/users/:id | any profile | No |
| POST | /api/users/:id/follow | toggle | Yes |
| PATCH | /api/users/location | body: lng, lat | Yes |
| PATCH | /api/users/profile | multipart: avatar, bio | Yes |

---

## Deployment

### Backend → Railway (free tier)
1. Push your code to GitHub
2. Go to railway.app → New Project → Deploy from GitHub
3. Select the `server` folder as root
4. Add all your `.env` variables in the Railway dashboard
5. Copy the Railway URL (e.g. `https://your-app.up.railway.app`)

### Frontend → Vercel (free tier)
1. Go to vercel.com → New Project → Import from GitHub
2. Set root directory to `client`
3. Add environment variables:
   - `VITE_MAPBOX_TOKEN` = your token
   - `VITE_API_URL` = your Railway backend URL
4. Update `CLIENT_URL` in Railway to your Vercel URL

---

## Bonus features to add next

- **Socket.io** — show friends' locations as live dots on the map
- **Supercluster** — cluster nearby markers into groups when zoomed out
- **Stories** — 24-hour expiring posts
- **Explore page** — discover posts from anyone, sorted by proximity
- **Push notifications** — notify when someone follows or likes

---

## Common issues

**Map shows blank / tiles don't load**
→ Check your Mapbox token in `client/.env` — it must start with `pk.`

**"Cannot POST /api/auth/register"**
→ Make sure the backend server is running on port 5000

**"Location access denied"**
→ Open browser settings and allow location for localhost

**Images not uploading**
→ Check your Cloudinary credentials in `server/.env`

**MongoServerError: no 2d index**
→ Drop and recreate your posts collection — the index wasn't created properly

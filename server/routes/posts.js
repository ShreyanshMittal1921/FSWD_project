// routes/posts.js
// All endpoints related to posts

const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Post = require('../models/Post');
const { protect } = require('../middleware/auth');
const { upload, cloudinary } = require('../middleware/upload');

const router = express.Router();

// Helper to populate post with user info (we always want this)
const populatePost = (query) =>
  query
    .populate('user', 'username avatarUrl')
    .populate('comments.user', 'username avatarUrl');

// ─── CREATE POST ─────────────────────────────────────────────────────────────
// POST /api/posts
// Protected — must be logged in
// Expects: multipart/form-data with fields: image (file), caption, lng, lat, locationName
router.post(
  '/',
  protect,
  upload.single('image'), // "image" = the field name in the FormData
  [
    body('caption').optional().isLength({ max: 300 }),
    body('lng').isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
    body('lat').isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Image is required' });
    }

    const { caption, lng, lat, locationName } = req.body;

    try {
      const post = await Post.create({
        user: req.userId,
        caption,
        imageUrl: req.file.path, // Cloudinary URL
        imagePublicId: req.file.filename, // Cloudinary public ID (for deletion)
        location: {
          type: 'Point',
          coordinates: [parseFloat(lng), parseFloat(lat)], // GeoJSON: [lng, lat]
        },
        locationName: locationName || '',
      });

      const populated = await populatePost(Post.findById(post._id));
      res.status(201).json(populated);
    } catch (err) {
      console.error('Create post error:', err);
      res.status(500).json({ error: 'Failed to create post' });
    }
  }
);

// ─── NEARBY POSTS ─────────────────────────────────────────────────────────────
// GET /api/posts/nearby?lat=28.6&lng=77.2&radius=5000&page=1
// The star feature — uses MongoDB $near to find posts within radius meters
router.get(
  '/nearby',
  [
    query('lat').isFloat({ min: -90, max: 90 }),
    query('lng').isFloat({ min: -180, max: 180 }),
    query('radius').optional().isInt({ min: 100, max: 50000 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { lat, lng, radius = 5000, page = 1 } = req.query;
    const limit = 20;
    const skip = (page - 1) * limit;

    try {
      // $near returns documents sorted by distance (closest first)
      // $maxDistance is in meters
      const posts = await populatePost(
        Post.find({
          location: {
            $near: {
              $geometry: {
                type: 'Point',
                coordinates: [parseFloat(lng), parseFloat(lat)],
              },
              $maxDistance: parseInt(radius),
            },
          },
        })
      )
        .skip(skip)
        .limit(limit)
        .lean(); // .lean() returns plain JS objects, faster than Mongoose docs

      res.json({ posts, page: parseInt(page), hasMore: posts.length === limit });
    } catch (err) {
      console.error('Nearby posts error:', err);
      res.status(500).json({ error: 'Failed to fetch nearby posts' });
    }
  }
);

// ─── FEED (posts from people you follow) ─────────────────────────────────────
// GET /api/posts/feed?page=1
router.get('/feed', protect, async (req, res) => {
  const { page = 1 } = req.query;
  const limit = 15;
  const skip = (page - 1) * limit;

  try {
    // Import User here to get the following list
    const User = require('../models/User');
    const me = await User.findById(req.userId).select('following');

    // Get posts from people I follow + my own posts
    const authorIds = [...(me.following || []), req.userId];

    const posts = await populatePost(
      Post.find({ user: { $in: authorIds } }).sort({ createdAt: -1 })
    )
      .skip(skip)
      .limit(limit)
      .lean();

    res.json({ posts, page: parseInt(page), hasMore: posts.length === limit });
  } catch (err) {
    console.error('Feed error:', err);
    res.status(500).json({ error: 'Failed to fetch feed' });
  }
});

// ─── GET SINGLE POST ──────────────────────────────────────────────────────────
// GET /api/posts/:id
router.get('/:id', async (req, res) => {
  try {
    const post = await populatePost(Post.findById(req.params.id));
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch post' });
  }
});

// ─── DELETE POST ──────────────────────────────────────────────────────────────
// DELETE /api/posts/:id
// Only the post owner can delete it
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    // Check ownership
    if (post.user.toString() !== req.userId) {
      return res.status(403).json({ error: 'You can only delete your own posts' });
    }

    // Delete image from Cloudinary
    if (post.imagePublicId) {
      await cloudinary.uploader.destroy(post.imagePublicId);
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

// ─── LIKE / UNLIKE POST ───────────────────────────────────────────────────────
// POST /api/posts/:id/like  → toggles like on/off
router.post('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const alreadyLiked = post.likes.includes(req.userId);

    if (alreadyLiked) {
      // Unlike: remove the user ID from the likes array
      post.likes.pull(req.userId);
    } else {
      // Like: add the user ID to the likes array
      post.likes.push(req.userId);
    }

    await post.save();
    res.json({ liked: !alreadyLiked, likesCount: post.likes.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle like' });
  }
});

// ─── ADD COMMENT ──────────────────────────────────────────────────────────────
// POST /api/posts/:id/comments
router.post(
  '/:id/comments',
  protect,
  [body('text').trim().isLength({ min: 1, max: 500 }).withMessage('Comment must be 1–500 chars')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ error: 'Post not found' });

      post.comments.push({ user: req.userId, text: req.body.text });
      await post.save();

      // Return the populated new comment
      const updated = await populatePost(Post.findById(post._id));
      res.status(201).json(updated.comments[updated.comments.length - 1]);
    } catch (err) {
      res.status(500).json({ error: 'Failed to add comment' });
    }
  }
);

// ─── DELETE COMMENT ───────────────────────────────────────────────────────────
// DELETE /api/posts/:id/comments/:commentId
router.delete('/:id/comments/:commentId', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    if (comment.user.toString() !== req.userId) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }

    comment.deleteOne();
    await post.save();
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

module.exports = router;

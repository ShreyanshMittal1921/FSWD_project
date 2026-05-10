// routes/users.js
// Handles: profile view, follow/unfollow, update location, update profile

const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Post = require('../models/Post');
const { protect } = require('../middleware/auth');
const { upload, cloudinary } = require('../middleware/upload');

const router = express.Router();

// ─── GET MY PROFILE ───────────────────────────────────────────────────────────
// GET /api/users/me
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// ─── GET USER PROFILE BY ID ───────────────────────────────────────────────────
// GET /api/users/:id
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      'username avatarUrl bio followers following createdAt'
    );
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Also get their posts
    const posts = await Post.find({ user: req.params.id })
      .sort({ createdAt: -1 })
      .select('imageUrl location locationName likesCount createdAt')
      .lean();

    res.json({
      user,
      posts,
      followerCount: user.followers.length,
      followingCount: user.following.length,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// ─── FOLLOW / UNFOLLOW ────────────────────────────────────────────────────────
// POST /api/users/:id/follow
router.post('/:id/follow', protect, async (req, res) => {
  if (req.params.id === req.userId) {
    return res.status(400).json({ error: "You can't follow yourself" });
  }

  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const me = await User.findById(req.userId);
    const isFollowing = me.following.includes(req.params.id);

    if (isFollowing) {
      // Unfollow: remove from both arrays
      me.following.pull(req.params.id);
      targetUser.followers.pull(req.userId);
    } else {
      // Follow: add to both arrays
      me.following.push(req.params.id);
      targetUser.followers.push(req.userId);
    }

    // Save both documents at the same time
    await Promise.all([me.save(), targetUser.save()]);

    res.json({
      following: !isFollowing,
      followerCount: targetUser.followers.length,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to follow/unfollow' });
  }
});

// ─── UPDATE LOCATION ──────────────────────────────────────────────────────────
// PATCH /api/users/location
// Called periodically by the frontend with the user's current GPS position
router.patch(
  '/location',
  protect,
  [
    body('lng').isFloat({ min: -180, max: 180 }),
    body('lat').isFloat({ min: -90, max: 90 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { lng, lat } = req.body;

    try {
      await User.findByIdAndUpdate(req.userId, {
        lastLocation: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
      });
      res.json({ message: 'Location updated' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update location' });
    }
  }
);

// ─── UPDATE PROFILE ───────────────────────────────────────────────────────────
// PATCH /api/users/profile
router.patch(
  '/profile',
  protect,
  upload.single('avatar'),
  [body('bio').optional().isLength({ max: 160 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const updates = {};
      if (req.body.bio !== undefined) updates.bio = req.body.bio;

      if (req.file) {
        // Delete old avatar from Cloudinary if it exists
        const user = await User.findById(req.userId);
        if (user.avatarPublicId) {
          await cloudinary.uploader.destroy(user.avatarPublicId);
        }
        updates.avatarUrl = req.file.path;
        updates.avatarPublicId = req.file.filename;
      }

      const updated = await User.findByIdAndUpdate(req.userId, updates, {
        new: true, // return the updated document
        select: '-passwordHash',
      });

      res.json(updated);
    } catch (err) {
      res.status(500).json({ error: 'Failed to update profile' });
    }
  }
);

module.exports = router;

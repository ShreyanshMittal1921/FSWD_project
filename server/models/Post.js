// models/Post.js
// A Post is a photo + caption + GPS location that users share

const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 500 },
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    caption: {
      type: String,
      maxlength: [300, 'Caption cannot exceed 300 characters'],
      default: '',
    },
    imageUrl: {
      type: String,
      required: [true, 'Post must have an image'],
    },
    imagePublicId: {
      type: String, // Cloudinary's public ID — needed to delete the image later
    },
    // The KEY field — where this post was taken
    // Stored as GeoJSON so MongoDB can run geospatial queries on it
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    // Human-readable place name, obtained via Mapbox reverse geocoding
    locationName: {
      type: String,
      default: '',
    },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [commentSchema],
  },
  {
    timestamps: true,
    // This virtual field lets us get the like count without loading all likes
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// 2dsphere index — this is what makes $near queries fast
// Without this, MongoDB would scan every document for nearby posts (very slow)
postSchema.index({ location: '2dsphere' });
// Index by user for fast feed queries
postSchema.index({ user: 1, createdAt: -1 });

// Virtual: likesCount (computed, not stored in DB)
postSchema.virtual('likesCount').get(function () {
  return this.likes.length;
});

module.exports = mongoose.model('Post', postSchema);

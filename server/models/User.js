// models/User.js
// Defines what a "User" document looks like in MongoDB

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // never return the password hash in queries by default
    },
    avatarUrl: {
      type: String,
      default: '', // Cloudinary URL once user uploads a profile pic
    },
    bio: {
      type: String,
      maxlength: [160, 'Bio cannot exceed 160 characters'],
      default: '',
    },
    // GeoJSON Point: stores where the user currently is
    // This lets us do "find users near me" queries later
    lastLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude] — note: lng first in GeoJSON!
        default: [0, 0],
      },
    },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  {
    timestamps: true, // automatically adds createdAt and updatedAt fields
  }
);

// Create a geospatial index on lastLocation
// This is REQUIRED for MongoDB $near queries to work
userSchema.index({ lastLocation: '2dsphere' });

// Before saving a user, hash the password if it changed
// We never store plain text passwords — bcrypt scrambles them
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  const salt = await bcrypt.genSalt(12); // 12 rounds = strong but not too slow
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

// Helper method: compare a plain text password to the stored hash
userSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);

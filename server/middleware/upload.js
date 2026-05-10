// middleware/upload.js
// Handles image uploads: receives the file from the frontend,
// streams it directly to Cloudinary, and returns a URL

const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

// Configure Cloudinary with your account credentials (from .env)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// CloudinaryStorage tells multer to send files to Cloudinary instead of disk
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'localsocial/posts', // organizes uploads in Cloudinary
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 1080, height: 1080, crop: 'limit' }, // resize large images
      { quality: 'auto' }, // automatic quality optimization
    ],
  },
});

// multer handles multipart/form-data (what browsers send when uploading files)
// We limit file size to 5MB
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB in bytes
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true); // accept
    } else {
      cb(new Error('Only image files are allowed'), false); // reject
    }
  },
});

// Also export the cloudinary instance so we can delete images on post delete
module.exports = { upload, cloudinary };

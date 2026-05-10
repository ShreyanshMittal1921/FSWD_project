// middleware/auth.js
// This middleware runs BEFORE protected route handlers
// It checks the JWT token and attaches the user ID to req.userId

const jwt = require('jsonwebtoken');

const protect = (req, res, next) => {
  // The token is sent in the Authorization header as: "Bearer <token>"
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authenticated. Please log in.' });
  }

  const token = authHeader.split(' ')[1]; // extract the token after "Bearer "

  try {
    // jwt.verify checks the signature AND that the token hasn't expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId; // attach user ID to the request object
    next(); // pass control to the actual route handler
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
  }
};

module.exports = { protect };

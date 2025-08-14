const jwt = require('jsonwebtoken');
require('dotenv').config();

const auth = (roles = []) => {
  // roles param can be a single role string (e.g. 'citizen') or an array of roles (e.g. ['citizen', 'official'])
  if (typeof roles === 'string') {
    roles = [roles];
  }

  return (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;

      if (roles.length && !roles.includes(decoded.role)) {
        return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
      }

      next();
    } catch (err) {
      return res.status(400).json({ error: 'Invalid token.' });
    }
  };
};

module.exports = auth;

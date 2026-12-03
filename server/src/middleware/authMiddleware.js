const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { sendError } = require('../utils/apiResponse');

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return sendError(res, 'Authentication required', 401);
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.userId).lean();

    if (!user) {
      return sendError(res, 'User account not found', 401);
    }

    req.user = user;
    next();
  } catch (err) {
    return sendError(res, 'Invalid or expired authentication token', 401);
  }
}

module.exports = authMiddleware;

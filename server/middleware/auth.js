const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function getBearerToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

function jwtSecret() {
  return process.env.JWT_SECRET || 'dev_only_insecure_secret';
}

/**
 * Require a valid JWT. Attaches the matching user document to req.user.
 */
const protect = asyncHandler(async (req, res, next) => {
  const token = getBearerToken(req);
  if (!token) throw new ApiError(401, 'Not authorized, no token');

  let decoded;
  try {
    decoded = jwt.verify(token, jwtSecret());
  } catch (error) {
    throw new ApiError(401, 'Not authorized, token failed');
  }

  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'Not authorized, user no longer exists');

  req.user = user;
  next();
});

/**
 * Attach req.user when a valid token is present, but never reject.
 * Used by public endpoints that optionally personalize their response.
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = getBearerToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, jwtSecret());
    req.user = await User.findById(decoded.id);
  } catch (error) {
    // Ignore invalid tokens on public routes.
  }
  next();
});

/** Require an authenticated admin (must run after protect). */
function admin(req, res, next) {
  if (req.user && req.user.role === 'admin') return next();
  next(new ApiError(403, 'Admin access required'));
}

/** Require an authenticated customer (must run after protect). */
function customer(req, res, next) {
  if (req.user && req.user.role === 'user') return next();
  next(new ApiError(403, 'This action is for customers only'));
}

module.exports = { protect, optionalAuth, admin, customer };

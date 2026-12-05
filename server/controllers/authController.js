const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { isEmail, requireFields } = require('../utils/helpers');

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET || 'dev_only_insecure_secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/** POST /api/auth/register */
const register = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'email', 'password']);
  const { name, email, password } = req.body;

  if (String(name).trim().length < 2) throw new ApiError(400, 'Name must be at least 2 characters');
  if (!isEmail(email)) throw new ApiError(400, 'Please provide a valid email address');
  if (String(password).length < 6) throw new ApiError(400, 'Password must be at least 6 characters');

  const existing = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (existing) throw new ApiError(400, 'An account with that email already exists');

  const user = await User.create({ name, email, password, role: 'user' });

  res.status(201).json({
    message: 'Account created successfully',
    token: signToken(user._id),
    user: publicUser(user),
  });
});

/** POST /api/auth/login */
const login = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);
  const { email, password } = req.body;

  if (!isEmail(email)) throw new ApiError(400, 'Please provide a valid email address');

  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(String(password)))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  res.json({
    message: 'Logged in successfully',
    token: signToken(user._id),
    user: publicUser(user),
  });
});

/** GET /api/auth/profile (protected) */
const getProfile = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = { register, login, getProfile };

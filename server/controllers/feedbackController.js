const Feedback = require('../models/Feedback');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { requireFields, isEmail, positiveNumber } = require('../utils/helpers');

/** POST /api/feedback (public, optionally linked to the logged-in user) */
const createFeedback = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'email', 'message', 'rating']);

  if (!isEmail(req.body.email)) throw new ApiError(400, 'Please provide a valid email address');

  const rating = positiveNumber(req.body.rating, 'Rating', { min: 1, max: 5 });

  const feedback = await Feedback.create({
    user: req.user ? req.user._id : null,
    name: String(req.body.name).trim(),
    email: String(req.body.email).trim().toLowerCase(),
    message: String(req.body.message).trim(),
    rating: Math.round(rating),
  });

  res.status(201).json({ message: 'Thank you for your feedback!', feedback });
});

/** GET /api/feedback (admin) */
const getAllFeedback = asyncHandler(async (req, res) => {
  const feedback = await Feedback.find()
    .populate('user', 'name email')
    .sort({ createdAt: -1 });

  res.json({ feedback });
});

/** DELETE /api/feedback/:id (admin) */
const deleteFeedback = asyncHandler(async (req, res) => {
  const feedback = await Feedback.findById(req.params.id);
  if (!feedback) throw new ApiError(404, 'Feedback not found');

  await feedback.deleteOne();
  res.json({ message: 'Feedback deleted' });
});

module.exports = { createFeedback, getAllFeedback, deleteFeedback };

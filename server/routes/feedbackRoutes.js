const express = require('express');
const {
  createFeedback,
  getAllFeedback,
  deleteFeedback,
} = require('../controllers/feedbackController');
const { protect, admin, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/', optionalAuth, createFeedback);
router.get('/', protect, admin, getAllFeedback);
router.delete('/:id', protect, admin, deleteFeedback);

module.exports = router;

const express = require('express');
const {
  getCustomers,
  deleteCustomer,
  getStats,
} = require('../controllers/userController');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

router.use(protect, admin);

router.get('/stats', getStats);
router.get('/', getCustomers);
router.delete('/:id', deleteCustomer);

module.exports = router;

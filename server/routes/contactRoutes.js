const express = require('express');
const {
  createContact,
  getAllContacts,
  deleteContact,
} = require('../controllers/contactController');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

router.post('/', createContact);
router.get('/', protect, admin, getAllContacts);
router.delete('/:id', protect, admin, deleteContact);

module.exports = router;

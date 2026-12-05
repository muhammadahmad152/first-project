const Contact = require('../models/Contact');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { requireFields, isEmail } = require('../utils/helpers');

/** POST /api/contact (public) */
const createContact = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'email', 'message']);

  if (!isEmail(req.body.email)) throw new ApiError(400, 'Please provide a valid email address');

  const contact = await Contact.create({
    name: String(req.body.name).trim(),
    email: String(req.body.email).trim().toLowerCase(),
    subject: String(req.body.subject || 'General enquiry').trim(),
    message: String(req.body.message).trim(),
  });

  res.status(201).json({ message: 'Message sent! We will get back to you soon.', contact });
});

/** GET /api/contact (admin) */
const getAllContacts = asyncHandler(async (req, res) => {
  const messages = await Contact.find().sort({ createdAt: -1 });
  res.json({ messages });
});

/** DELETE /api/contact/:id (admin) */
const deleteContact = asyncHandler(async (req, res) => {
  const message = await Contact.findById(req.params.id);
  if (!message) throw new ApiError(404, 'Message not found');
  await message.deleteOne();
  res.json({ message: 'Message deleted' });
});

module.exports = { createContact, getAllContacts, deleteContact };

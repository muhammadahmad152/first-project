const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Feedback = require('../models/Feedback');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { roundMoney } = require('../utils/helpers');

/** GET /api/users (admin) — every registered customer */
const getCustomers = asyncHandler(async (req, res) => {
  const customers = await User.find({ role: 'user' }).sort({ createdAt: -1 });
  res.json({ customers });
});

/** DELETE /api/users/:id (admin) */
const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.params.id);
  if (!customer) throw new ApiError(404, 'Customer not found');
  if (customer.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be deleted here');

  await Promise.all([
    Cart.deleteOne({ user: customer._id }),
    Wishlist.deleteOne({ user: customer._id }),
    Feedback.updateMany({ user: customer._id }, { $set: { user: null } }),
  ]);

  await customer.deleteOne();
  res.json({ message: 'Customer deleted' });
});

/** GET /api/users/stats (admin) — dashboard counters */
const getStats = asyncHandler(async (req, res) => {
  const [products, customers, orders, feedback, revenueAgg, recentOrders] = await Promise.all([
    Product.countDocuments(),
    User.countDocuments({ role: 'user' }),
    Order.countDocuments(),
    Feedback.countDocuments(),
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]),
    Order.find().populate('user', 'name email').sort({ createdAt: -1 }).limit(5),
  ]);

  res.json({
    products,
    customers,
    orders,
    feedback,
    revenue: roundMoney(revenueAgg[0]?.total || 0),
    recentOrders,
  });
});

module.exports = { getCustomers, deleteCustomer, getStats };

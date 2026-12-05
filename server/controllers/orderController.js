const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { requireFields, roundMoney } = require('../utils/helpers');
const { loadCart } = require('./cartController');

const FREE_SHIPPING_THRESHOLD = 75;
const SHIPPING_FLAT_RATE = 6.99;
const STATUSES = ['Pending', 'Shipped', 'Delivered', 'Cancelled'];

/** POST /api/orders */
const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress = {}, paymentMethod = 'COD' } = req.body;

  requireFields(shippingAddress, ['fullName', 'phone', 'address', 'city', 'postalCode', 'country']);
  if (paymentMethod !== 'COD') throw new ApiError(400, 'Only Cash on Delivery is supported');

  const cart = await loadCart(req.user._id);
  const validItems = cart.items.filter((item) => item.product);

  if (!validItems.length) throw new ApiError(400, 'Your cart is empty');

  // Verify stock before reserving anything.
  for (const item of validItems) {
    if (item.quantity > item.product.stock) {
      throw new ApiError(
        400,
        `Only ${item.product.stock} unit(s) of ${item.product.name} available`
      );
    }
  }

  const items = validItems.map((item) => ({
    product: item.product._id,
    name: item.product.name,
    image: item.product.image,
    price: item.product.price,
    quantity: item.quantity,
  }));

  const itemsPrice = roundMoney(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  );
  const shippingPrice = itemsPrice >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT_RATE;
  const totalPrice = roundMoney(itemsPrice + shippingPrice);

  // Reserve stock.
  await Promise.all(
    items.map((item) =>
      Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } })
    )
  );

  const order = await Order.create({
    user: req.user._id,
    items,
    shippingAddress: {
      fullName: String(shippingAddress.fullName).trim(),
      phone: String(shippingAddress.phone).trim(),
      address: String(shippingAddress.address).trim(),
      city: String(shippingAddress.city).trim(),
      state: String(shippingAddress.state || '').trim(),
      postalCode: String(shippingAddress.postalCode).trim(),
      country: String(shippingAddress.country).trim(),
    },
    paymentMethod: 'COD',
    itemsPrice,
    shippingPrice,
    totalPrice,
  });

  // Empty the cart now that the order exists.
  await Cart.findByIdAndUpdate(cart._id, { $set: { items: [] } });

  res.status(201).json({ message: 'Order placed successfully', order });
});

/** GET /api/orders/my */
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
});

/** GET /api/orders/:id */
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new ApiError(404, 'Order not found');

  const ownerId = String(order.user?._id || order.user);
  if (req.user.role !== 'admin' && ownerId !== String(req.user._id)) {
    throw new ApiError(403, 'You are not allowed to view this order');
  }

  res.json({ order });
});

/** GET /api/orders (admin) */
const getAllOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const orders = await Order.find(filter)
    .populate('user', 'name email')
    .sort({ createdAt: -1 });

  res.json({ orders });
});

/** PUT /api/orders/:id/status (admin) */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${STATUSES.join(', ')}`);
  }

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status === status) return res.json({ message: 'Order unchanged', order });

  const wasCancelled = order.status === 'Cancelled';
  const willCancel = status === 'Cancelled';

  if (willCancel && !wasCancelled) {
    // Give the reserved stock back.
    await Promise.all(
      order.items.map((item) =>
        Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })
      )
    );
  } else if (!willCancel && wasCancelled) {
    // Re-reserve stock when a cancelled order is reopened.
    for (const item of order.items) {
      const product = await Product.findById(item.product);
      if (!product || product.stock < item.quantity) {
        throw new ApiError(400, `Not enough stock to reopen order (${item.name})`);
      }
    }
    await Promise.all(
      order.items.map((item) =>
        Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } })
      )
    );
  }

  if (status === 'Delivered') {
    order.isPaid = true;
    order.paidAt = order.paidAt || new Date();
  }

  order.status = status;
  await order.save();

  res.json({ message: `Order marked as ${status}`, order });
});

module.exports = { createOrder, getMyOrders, getOrderById, getAllOrders, updateOrderStatus };

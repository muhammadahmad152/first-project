const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertObjectId, positiveNumber, roundMoney } = require('../utils/helpers');

/** Load (or lazily create) a user's cart with products populated. */
async function loadCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) {
    await Cart.create({ user: userId, items: [] });
    cart = await Cart.findOne({ user: userId }).populate('items.product');
  }

  // Drop items whose product has been deleted, and persist the cleanup.
  const before = cart.items.length;
  cart.items = cart.items.filter((item) => item.product);
  if (cart.items.length !== before) await cart.save();

  return cart;
}

/** Convert a cart document into the JSON shape the client expects. */
function serializeCart(cart) {
  const items = cart.items.map((item) => ({
    product: item.product,
    quantity: item.quantity,
    lineTotal: roundMoney(item.product.price * item.quantity),
  }));

  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0)),
  };
}

/** GET /api/cart */
const getCart = asyncHandler(async (req, res) => {
  const cart = await loadCart(req.user._id);
  res.json(serializeCart(cart));
});

/** POST /api/cart  { productId, quantity } */
const addToCart = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  assertObjectId(productId, 'product id');

  const quantity = positiveNumber(req.body.quantity ?? 1, 'Quantity', { min: 1, max: 99 });

  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');
  if (product.stock < 1) throw new ApiError(400, 'This product is out of stock');

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  const existing = cart.items.find((item) => String(item.product) === String(product._id));
  const nextQuantity = Math.floor((existing ? existing.quantity : 0) + quantity);

  if (nextQuantity > product.stock) {
    throw new ApiError(400, `Only ${product.stock} unit(s) of ${product.name} available`);
  }

  if (existing) {
    existing.quantity = nextQuantity;
  } else {
    cart.items.push({ product: product._id, quantity: Math.floor(quantity) });
  }

  await cart.save();

  const populated = await Cart.findById(cart._id).populate('items.product');
  res.status(201).json({ message: `${product.name} added to cart`, ...serializeCart(populated) });
});

/** PUT /api/cart/:productId  { quantity } */
const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  assertObjectId(productId, 'product id');

  const quantity = positiveNumber(req.body.quantity, 'Quantity', { min: 0, max: 99 });

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart is empty');

  const item = cart.items.find((entry) => String(entry.product) === String(productId));
  if (!item) throw new ApiError(404, 'Product is not in your cart');

  if (quantity === 0) {
    cart.items = cart.items.filter((entry) => String(entry.product) !== String(productId));
  } else {
    const product = await Product.findById(productId);
    if (!product) throw new ApiError(404, 'Product not found');
    if (quantity > product.stock) {
      throw new ApiError(400, `Only ${product.stock} unit(s) of ${product.name} available`);
    }
    item.quantity = Math.floor(quantity);
  }

  await cart.save();
  const populated = await Cart.findById(cart._id).populate('items.product');
  res.json({ message: 'Cart updated', ...serializeCart(populated) });
});

/** DELETE /api/cart/:productId */
const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  assertObjectId(productId, 'product id');

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) return res.json({ message: 'Cart is empty', items: [], count: 0, subtotal: 0 });

  cart.items = cart.items.filter((entry) => String(entry.product) !== String(productId));
  await cart.save();

  const populated = await Cart.findById(cart._id).populate('items.product');
  res.json({ message: 'Item removed from cart', ...serializeCart(populated) });
});

/** DELETE /api/cart */
const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
  res.json({ message: 'Cart cleared', items: [], count: 0, subtotal: 0 });
});

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart, loadCart };

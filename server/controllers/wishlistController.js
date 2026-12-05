const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertObjectId } = require('../utils/helpers');

async function loadWishlist(userId) {
  let wishlist = await Wishlist.findOne({ user: userId }).populate('products');
  if (!wishlist) {
    await Wishlist.create({ user: userId, products: [] });
    wishlist = await Wishlist.findOne({ user: userId }).populate('products');
  }

  const before = wishlist.products.length;
  wishlist.products = wishlist.products.filter(Boolean);
  if (wishlist.products.length !== before) await wishlist.save();

  return wishlist;
}

function serializeWishlist(wishlist) {
  return {
    products: wishlist.products,
    count: wishlist.products.length,
  };
}

/** GET /api/wishlist */
const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await loadWishlist(req.user._id);
  res.json(serializeWishlist(wishlist));
});

/** POST /api/wishlist/:productId */
const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  assertObjectId(productId, 'product id');

  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) wishlist = new Wishlist({ user: req.user._id, products: [] });

  const alreadySaved = wishlist.products.some((id) => String(id) === String(product._id));
  if (alreadySaved) {
    const populated = await Wishlist.findById(wishlist._id).populate('products');
    return res.json({ message: 'Already in your wishlist', ...serializeWishlist(populated) });
  }

  wishlist.products.push(product._id);
  await wishlist.save();

  const populated = await Wishlist.findById(wishlist._id).populate('products');
  res.status(201).json({ message: `${product.name} saved to wishlist`, ...serializeWishlist(populated) });
});

/** DELETE /api/wishlist/:productId */
const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  assertObjectId(productId, 'product id');

  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) return res.json({ message: 'Wishlist is empty', products: [], count: 0 });

  wishlist.products = wishlist.products.filter((id) => String(id) !== String(productId));
  await wishlist.save();

  const populated = await Wishlist.findById(wishlist._id).populate('products');
  res.json({ message: 'Removed from wishlist', ...serializeWishlist(populated) });
});

module.exports = { getWishlist, addToWishlist, removeFromWishlist, loadWishlist };

const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  requireFields,
  positiveNumber,
  clampInt,
  escapeRegex,
} = require('../utils/helpers');

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  rating: { rating: -1, createdAt: -1 },
  name: { name: 1 },
};

/** GET /api/products */
const getProducts = asyncHandler(async (req, res) => {
  const { search, category, sort, featured } = req.query;
  const page = clampInt(req.query.page, 1, 1, 100000);
  const limit = clampInt(req.query.limit, 12, 1, 200);

  const filter = {};

  if (search && String(search).trim()) {
    const pattern = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ name: pattern }, { description: pattern }, { category: pattern }];
  }

  if (category && String(category).trim()) {
    filter.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i');
  }

  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);
  if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
    filter.price = {};
    if (Number.isFinite(minPrice)) filter.price.$gte = Math.max(0, minPrice);
    if (Number.isFinite(maxPrice)) filter.price.$lte = Math.max(0, maxPrice);
    if (!Object.keys(filter.price).length) delete filter.price;
  }

  if (featured === 'true' || featured === '1') filter.featured = true;
  if (req.query.inStock === 'true') filter.stock = { $gt: 0 };

  const sortSpec = SORT_OPTIONS[String(sort || 'newest')] || SORT_OPTIONS.newest;

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .sort(sortSpec)
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  res.json({
    products,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    total,
    limit,
  });
});

/** GET /api/products/categories/all */
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Product.distinct('category');
  res.json({ categories: categories.sort((a, b) => a.localeCompare(b)) });
});

/** GET /api/products/:id */
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ product });
});

function readProductPayload(body) {
  return {
    name: body.name !== undefined ? String(body.name).trim() : undefined,
    description: body.description !== undefined ? String(body.description).trim() : undefined,
    price: body.price !== undefined ? Number(body.price) : undefined,
    category: body.category !== undefined ? String(body.category).trim() : undefined,
    stock: body.stock !== undefined ? Number(body.stock) : undefined,
    featured:
      body.featured === undefined
        ? undefined
        : body.featured === true || body.featured === 'true' || body.featured === '1',
    image: body.image !== undefined ? String(body.image).trim() : undefined,
  };
}

function validateProductPayload(payload, { partial = false } = {}) {
  const required = ['name', 'description', 'price', 'category', 'stock'];
  if (!partial) requireFields(payload, required);

  if (payload.name !== undefined && payload.name.length < 2) {
    throw new ApiError(400, 'Product name must be at least 2 characters');
  }
  if (payload.description !== undefined && payload.description.length < 10) {
    throw new ApiError(400, 'Description must be at least 10 characters');
  }
  if (payload.price !== undefined) {
    payload.price = positiveNumber(payload.price, 'Price', { min: 0, max: 1000000 });
  }
  if (payload.stock !== undefined) {
    payload.stock = positiveNumber(payload.stock, 'Stock', { min: 0, max: 1000000 });
  }
  if (payload.category !== undefined && !payload.category) {
    throw new ApiError(400, 'Category is required');
  }
}

/** POST /api/products (admin) */
const createProduct = asyncHandler(async (req, res) => {
  const payload = readProductPayload(req.body);
  validateProductPayload(payload);

  if (req.file) payload.image = `/uploads/${req.file.filename}`;

  const product = await Product.create({
    name: payload.name,
    description: payload.description,
    price: payload.price,
    category: payload.category,
    stock: payload.stock,
    featured: Boolean(payload.featured),
    image: payload.image || '/images/placeholder.svg',
  });

  res.status(201).json({ message: 'Product created', product });
});

/** PUT /api/products/:id (admin) */
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  const payload = readProductPayload(req.body);
  validateProductPayload(payload, { partial: true });

  if (req.file) {
    payload.image = `/uploads/${req.file.filename}`;
  }

  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined) product[key] = value;
  });

  await product.save();
  res.json({ message: 'Product updated', product });
});

/** DELETE /api/products/:id (admin) */
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  await product.deleteOne();

  // Remove dangling references from every cart and wishlist.
  await Promise.all([
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
    Wishlist.updateMany({}, { $pull: { products: product._id } }),
  ]);

  res.json({ message: 'Product deleted' });
});

module.exports = {
  getProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};

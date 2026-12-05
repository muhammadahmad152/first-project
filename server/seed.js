/**
 * Seed script.
 *
 * Creates a default admin, a demo customer, sample products (with locally
 * generated SVG artwork) and a little feedback.
 *
 *   npm run seed
 *
 * WARNING: this wipes the User, Product, Cart, Wishlist, Order and Feedback
 * collections before inserting fresh demo data.
 */
const fs = require('fs');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');
const Cart = require('./models/Cart');
const Wishlist = require('./models/Wishlist');
const Order = require('./models/Order');
const Feedback = require('./models/Feedback');
const Contact = require('./models/Contact');

const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const PRODUCTS = [
  {
    name: 'Aurora Wireless Headphones',
    description:
      'Over-ear wireless headphones with active noise cancellation, 30-hour battery life and a fold-flat travel design. Warm, detailed sound for work and commutes.',
    price: 79.99,
    category: 'Electronics',
    stock: 25,
    rating: 4.6,
    numReviews: 128,
    featured: true,
    colors: ['#4f46e5', '#0ea5e9'],
    label: 'Aurora',
  },
  {
    name: 'Pulse Smartwatch Series 4',
    description:
      'A lightweight smartwatch with heart-rate tracking, GPS, sleep insights and a bright always-on display. Seven-day battery keeps up with your week.',
    price: 129.99,
    category: 'Electronics',
    stock: 18,
    rating: 4.4,
    numReviews: 96,
    featured: true,
    colors: ['#0f172a', '#334155'],
    label: 'Pulse',
  },
  {
    name: 'Nimbus Bluetooth Speaker',
    description:
      'A palm-sized speaker with surprisingly big sound, IPX7 water resistance and 14 hours of playback. Pair two for stereo sound outdoors.',
    price: 59.99,
    category: 'Electronics',
    stock: 40,
    rating: 4.7,
    numReviews: 74,
    featured: false,
    colors: ['#0d9488', '#14b8a6'],
    label: 'Nimbus',
  },
  {
    name: 'Everyday Cotton Tee',
    description:
      'A relaxed-fit tee cut from heavyweight combed cotton. Pre-shrunk, garment dyed and soft enough to become your daily default.',
    price: 24.99,
    category: 'Fashion',
    stock: 120,
    rating: 4.3,
    numReviews: 210,
    featured: false,
    colors: ['#f97316', '#fb923c'],
    label: 'Everyday',
  },
  {
    name: 'Urban Denim Jacket',
    description:
      'A mid-weight denim jacket with a slightly boxy fit, corduroy collar and deep pockets. Built to layer through three seasons.',
    price: 89.99,
    category: 'Fashion',
    stock: 30,
    rating: 4.5,
    numReviews: 61,
    featured: true,
    colors: ['#1d4ed8', '#3b82f6'],
    label: 'Urban',
  },
  {
    name: 'Cloudstep Running Shoes',
    description:
      'Cushioned daily trainers with a breathable knit upper and a grippy rubber outsole. A smooth ride from easy jogs to long weekend runs.',
    price: 109.99,
    category: 'Sports',
    stock: 22,
    rating: 4.8,
    numReviews: 143,
    featured: true,
    colors: ['#db2777', '#f472b6'],
    label: 'Cloudstep',
  },
  {
    name: 'Ceramic Pour-Over Set',
    description:
      'A hand-glazed ceramic dripper and carafe set that brews two generous cups. The ribbed cone keeps the filter clear for an even extraction.',
    price: 44.99,
    category: 'Home & Living',
    stock: 35,
    rating: 4.6,
    numReviews: 52,
    featured: false,
    colors: ['#92400e', '#d97706'],
    label: 'Pour-Over',
  },
  {
    name: 'Linen Throw Blanket',
    description:
      'A stonewashed linen throw with a soft, lived-in hand and a subtle fringe. Breathable in summer and layer-friendly in winter.',
    price: 54.99,
    category: 'Home & Living',
    stock: 28,
    rating: 4.5,
    numReviews: 38,
    featured: true,
    colors: ['#64748b', '#94a3b8'],
    label: 'Linen',
  },
  {
    name: 'Glow Vitamin C Serum',
    description:
      'A lightweight daily serum with 10% vitamin C and hyaluronic acid. Brightens dull skin and layers cleanly under moisturiser and SPF.',
    price: 32.99,
    category: 'Beauty',
    stock: 60,
    rating: 4.4,
    numReviews: 187,
    featured: false,
    colors: ['#ea580c', '#f59e0b'],
    label: 'Glow',
  },
  {
    name: 'Botanic Face Mask Set',
    description:
      'Five clay and botanical masks for a weekly reset. Each sachet is single-use and blends kaolin with soothing plant extracts.',
    price: 27.99,
    category: 'Beauty',
    stock: 50,
    rating: 4.2,
    numReviews: 44,
    featured: false,
    colors: ['#15803d', '#22c55e'],
    label: 'Botanic',
  },
  {
    name: 'Summit Yoga Mat',
    description:
      'A 5 mm natural-rubber mat with a grippy top layer that holds in hot classes. Includes a cotton carry strap and alignment lines.',
    price: 39.99,
    category: 'Sports',
    stock: 45,
    rating: 4.7,
    numReviews: 88,
    featured: false,
    colors: ['#7c3aed', '#a78bfa'],
    label: 'Summit',
  },
  {
    name: 'The Focus Journal',
    description:
      'A guided journal for planning focused weeks: daily intentions, a distraction log and a short evening review. 160 pages, lay-flat binding.',
    price: 18.99,
    category: 'Books',
    stock: 80,
    rating: 4.9,
    numReviews: 63,
    featured: true,
    colors: ['#1e293b', '#475569'],
    label: 'Focus',
  },
  {
    name: 'Halo Reading Lamp',
    description:
      'A warm dimmable reading lamp with a flexible neck and a weighted base. Three colour temperatures and a USB charging port in the base.',
    price: 49.99,
    category: 'Home & Living',
    stock: 20,
    rating: 4.6,
    numReviews: 31,
    featured: true,
    colors: ['#b45309', '#f59e0b'],
    label: 'Halo',
  },
];

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generate a clean gradient SVG per product so the demo works completely
 * offline (no external image hosts).
 */
function writeProductImage(product) {
  const [from, to] = product.colors;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900" role="img" aria-label="${escapeXml(product.name)}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}"/>
      <stop offset="100%" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="900" height="900" fill="url(#g)"/>
  <circle cx="720" cy="170" r="230" fill="rgba(255,255,255,0.10)"/>
  <circle cx="160" cy="690" r="180" fill="rgba(255,255,255,0.08)"/>
  <rect x="70" y="120" width="200" height="200" rx="44" fill="rgba(255,255,255,0.14)"/>
  <path d="M110 250 L170 170 L230 250 Z" fill="rgba(255,255,255,0.55)"/>
  <circle cx="210" cy="180" r="26" fill="rgba(255,255,255,0.75)"/>
  <text x="70" y="740" font-family="Segoe UI, Arial, sans-serif" font-size="62" font-weight="700" fill="#ffffff">${escapeXml(product.label)}</text>
  <text x="70" y="800" font-family="Segoe UI, Arial, sans-serif" font-size="30" letter-spacing="4" fill="rgba(255,255,255,0.82)">${escapeXml(product.category.toUpperCase())}</text>
</svg>`;

  const filename = `seed-${slugify(product.name)}.svg`;
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), svg, 'utf8');
  return `/uploads/${filename}`;
}

async function seed() {
  await connectDB();

  console.log('[seed] Clearing existing demo collections...');
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Cart.deleteMany({}),
    Wishlist.deleteMany({}),
    Order.deleteMany({}),
    Feedback.deleteMany({}),
    Contact.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Nova Admin',
    email: 'admin@novacart.com',
    password: 'Admin@12345',
    role: 'admin',
  });

  const customer = await User.create({
    name: 'Demo Customer',
    email: 'demo@novacart.com',
    password: 'Demo@12345',
    role: 'user',
  });

  console.log('[seed] Creating products...');
  const products = [];
  for (const item of PRODUCTS) {
    const image = writeProductImage(item);
    const product = await Product.create({
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category,
      stock: item.stock,
      rating: item.rating,
      numReviews: item.numReviews,
      featured: item.featured,
      image,
    });
    products.push(product);
  }

  await Feedback.create([
    {
      user: customer._id,
      name: customer.name,
      email: customer.email,
      message: 'The headphones arrived a day early and sound fantastic. Great packaging too.',
      rating: 5,
    },
    {
      name: 'Priya S.',
      email: 'priya@example.com',
      message: 'Checkout was quick and the order updates were clear. Would shop here again.',
      rating: 4,
    },
    {
      name: 'Marcus L.',
      email: 'marcus@example.com',
      message: 'Good quality products, though I would love to see more colour options.',
      rating: 4,
    },
  ]);

  console.log('\n[seed] Done!\n');
  console.log('  Admin login');
  console.log('    email   : admin@novacart.com');
  console.log('    password: Admin@12345');
  console.log('  Customer login');
  console.log('    email   : demo@novacart.com');
  console.log('    password: Demo@12345');
  console.log(`\n  Products: ${products.length} (with generated SVG images)`);
  console.log(`  Admin id: ${admin._id}`);
  console.log(`  Customer: ${customer.email}\n`);

  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('[seed] Failed:', error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

# NovaCart — Full-Stack E-Commerce Store

NovaCart is a complete e-commerce demo built with **plain HTML, CSS and Vanilla JavaScript** on the frontend and **Node.js, Express and MongoDB** on the backend. It includes a customer storefront and a role-protected admin panel.

- **Frontend:** HTML5, CSS3 (Flexbox + Grid, no frameworks), Vanilla ES6+ JavaScript (`fetch`, template literals, DOM manipulation)
- **Backend:** Node.js, Express.js (modular `config / models / controllers / routes / middleware`)
- **Database:** MongoDB with Mongoose
- **Auth:** JWT + bcrypt password hashing, `user` and `admin` roles
- **Uploads:** Multer, images stored locally in `server/uploads/`
- **No build step** — Express serves `client/` as static files.

---

## Features

### Customer storefront

| Page | What it does |
| --- | --- |
| `index.html` | Hero, benefit strip, category tiles, featured products, latest arrivals |
| `products.html` | Full catalogue with search, category filter, price/rating sort and pagination |
| `product-detail.html` | Product loaded from the `?id=` query string, stock/rating, quantity stepper, Add to Cart, Buy Now, wishlist toggle, related products |
| `cart.html` | Update quantities, remove items, clear cart, free-shipping progress, totals, checkout link |
| `wishlist.html` | Saved products, move to cart, remove |
| `checkout.html` | Shipping address form, Cash on Delivery, server-calculated order summary |
| `orders.html` | Order confirmation banner and complete order history with status badges |
| `feedback.html` | Star-rating feedback form saved to MongoDB |
| `contact.html` | Contact form + store information |
| `login.html` / `register.html` | JWT auth, token in `localStorage`, password validation |
| `about.html` / `services.html` | Store story and service details |

Shared navbar and footer are injected by `client/js/main.js` on every page. Cart and wishlist badges update without a reload, and protected pages redirect to login when no token is present.

### Admin panel (`client/admin/`)

- **Login** — role-checked admin authentication
- **Dashboard** — product, customer, order and feedback counts, revenue, five most recent orders
- **Products** — full CRUD in a modal with image upload; live search
- **Customers** — list and delete customer accounts
- **Orders** — list every order and update status (`Pending`, `Shipped`, `Delivered`, `Cancelled`)
- **Feedback** — view and delete customer feedback

All admin pages guard on load and redirect to `/admin/login.html` unless the stored JWT belongs to an `admin`. Every admin API route is also protected by JWT + role middleware.

---

## Project Structure

```
.
├── README.md
├── client/                     # Static frontend (web root)
│   ├── index.html
│   ├── about.html
│   ├── services.html
│   ├── products.html
│   ├── product-detail.html
│   ├── cart.html
│   ├── wishlist.html
│   ├── checkout.html
│   ├── orders.html
│   ├── feedback.html
│   ├── contact.html
│   ├── login.html
│   ├── register.html
│   ├── admin/
│   │   ├── login.html
│   │   ├── dashboard.html
│   │   ├── products.html
│   │   ├── customers.html
│   │   ├── orders.html
│   │   └── feedback.html
│   ├── css/
│   │   ├── style.css         # Storefront design system + responsive layouts
│   │   └── admin.css         # Admin shell, tables, modals, login
│   ├── js/
│   │   ├── api.js            # Fetch wrapper, session, toasts, icons, formatting
│   │   ├── main.js           # Navbar/footer, guards, cart & wishlist actions
│   │   ├── auth.js           # Login / register
│   │   ├── products.js       # Home collections, catalogue, product detail
│   │   ├── cart.js
│   │   ├── wishlist.js
│   │   ├── orders.js         # Checkout + my orders
│   │   ├── pages.js          # Feedback + contact forms
│   │   └── admin.js          # Admin guard, sidebar, dashboard, CRUD screens
│   └── images/
│       ├── hero.svg
│       └── placeholder.svg
└── server/
    ├── server.js             # Express app, API mounting, static client, startup
    ├── seed.js               # Resets DB, creates demo users + 13 products + feedback
    ├── package.json
    ├── .env.example          # Documented environment template
    ├── config/
    │   └── db.js
    ├── models/               # User, Product, Cart, Wishlist, Order, Feedback, Contact
    ├── controllers/          # auth, product, cart, wishlist, order, feedback, contact, user
    ├── routes/               # /api/auth, /api/products, /api/cart, ... /api/users
    ├── middleware/           # auth (JWT/roles), upload (Multer), error handler
    ├── utils/                # ApiError, asyncHandler, validation helpers
    └── uploads/              # Multer destination + seeded SVG product artwork
```

---

## Prerequisites

- **Node.js 18+** (tested on Node 24)
- **npm**
- **MongoDB** running locally (default `mongodb://127.0.0.1:27017`)

Check MongoDB is listening before starting the API:

```powershell
Get-NetTCPConnection -LocalPort 27017 -State Listen
```

---

## Setup & Run (Windows PowerShell)

```powershell
# 1. Go to the backend
cd server

# 2. Install dependencies
npm install

# 3. Configure environment (create .env from .env.example and edit as needed)
Copy-Item .env.example .env -Force

# 4. Create the database, demo users, 13 products and sample feedback
npm run seed

# 5. Start the server
npm start
```

Then open:

- Storefront: <http://localhost:5000/>
- Admin panel: <http://localhost:5000/admin/login.html>
- Health check: <http://localhost:5000/api/health>

**macOS / Linux** use the same commands, replacing `Copy-Item ... -Force` with `cp .env.example .env`.

### Demo credentials

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@novacart.com` | `Admin@12345` |
| Customer | `demo@novacart.com` | `Demo@12345` |

> `npm run seed` **wipes** all demo collections (users, products, carts, wishlists, orders, feedback, contact messages) and recreates the sample data. Run it whenever you want a clean slate.

### npm scripts (inside `server/`)

| Command | Description |
| --- | --- |
| `npm start` | Start the Express server |
| `npm run dev` | Start with `node --watch` (auto-restart on file changes) |
| `npm run seed` | Reset and seed the database |

---

## Environment Variables

`server/.env.example` documents every option:

```dotenv
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/novacart
JWT_SECRET=replace_me_with_a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=
```

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port (default `5000`) |
| `NODE_ENV` | `development` enables Morgan request logging |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Signing secret for JWTs — **change in production** |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |
| `CLIENT_ORIGIN` | Optional comma-separated CORS allow-list; empty allows all origins (fine for local dev) |

---

## API Reference

Base URL: `http://localhost:5000/api`

Auth header for protected routes: `Authorization: Bearer <token>`

### Auth

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create a customer account, returns JWT |
| POST | `/auth/login` | Public | Log in, returns JWT |
| GET | `/auth/profile` | Authenticated | Current user profile |

### Products

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/products` | Public | List with `search`, `category`, `sort`, `page`, `limit`, `minPrice`, `maxPrice`, `featured`, `inStock` |
| GET | `/products/categories/all` | Public | Distinct category list |
| GET | `/products/:id` | Public | Single product |
| POST | `/products` | Admin | Create product (`multipart/form-data`, optional `image`) |
| PUT | `/products/:id` | Admin | Update product (`multipart/form-data`, optional `image`) |
| DELETE | `/products/:id` | Admin | Delete product and remove it from carts/wishlists |

Listing shape: `{ products, page, pages, total, limit }`.

### Cart (customers only)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/cart` | Current cart with populated products |
| POST | `/cart` | Add `{ productId, quantity }` |
| PUT | `/cart/:productId` | Set `{ quantity }` (0 removes the item) |
| DELETE | `/cart/:productId` | Remove one product |
| DELETE | `/cart` | Clear the cart |

Cart shape: `{ items, count, subtotal }`.

### Wishlist (customers only)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/wishlist` | Saved products |
| POST | `/wishlist/:productId` | Save a product |
| DELETE | `/wishlist/:productId` | Remove a product |

Wishlist shape: `{ products, count }`.

### Orders (customers unless noted)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/orders` | Customer | Place a Cash-on-Delivery order from the cart |
| GET | `/orders/my` | Customer | Current user's orders |
| GET | `/orders/:id` | Owner or admin | Single order |
| GET | `/orders` | Admin | All orders, optional `?status=` |
| PUT | `/orders/:id/status` | Admin | Set `{ status }` to `Pending`, `Shipped`, `Delivered` or `Cancelled` |

Order totals and shipping are calculated **server-side**. Stock is reserved when an order is placed and restored when it is cancelled.

### Feedback

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/feedback` | Public (optional auth) | Submit `{ name, email, message, rating }` |
| GET | `/feedback` | Admin | List all feedback |
| DELETE | `/feedback/:id` | Admin | Delete feedback |

### Contact

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/contact` | Public | Submit `{ name, email, subject, message }` |
| GET | `/contact` | Admin | List messages |
| DELETE | `/contact/:id` | Admin | Delete a message |

### Users / Admin stats

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/users` | Admin | List registered customers |
| DELETE | `/users/:id` | Admin | Delete a customer (cart + wishlist removed, orders retained) |
| GET | `/users/stats` | Admin | Dashboard counts, revenue and recent orders |

### Health

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/health` | Public | Server uptime and MongoDB connection state |

---

## Data Models

| Model | Key fields |
| --- | --- |
| **User** | `name`, `email` (unique), `password` (hashed, `select: false`), `role` (`user`/`admin`) |
| **Product** | `name`, `description`, `price`, `category`, `stock`, `image`, `rating`, `numReviews`, `featured` |
| **Cart** | `user` (unique), `items[{ product, quantity }]` |
| **Wishlist** | `user` (unique), `products[]` |
| **Order** | `user`, `items[]` (name/image/price/quantity snapshot), `shippingAddress`, `paymentMethod` (`COD`), `itemsPrice`, `shippingPrice`, `totalPrice`, `status`, `isPaid` |
| **Feedback** | `user` (optional), `name`, `email`, `message`, `rating` (1–5) |
| **Contact** | `name`, `email`, `subject`, `message`, `isRead` |

---

## Business Rules

- **Payment:** Cash on Delivery only.
- **Shipping:** free when the item subtotal is **$75 or more**; otherwise a **$6.99** flat rate.
- **Stock:** validated on add-to-cart, quantity update and checkout; reserved on order creation.
- **Cancellation:** cancelling an order restores stock; reopening a cancelled order re-reserves it (and fails if stock is insufficient).
- **Passwords:** hashed with `bcryptjs` (pure-JS bcrypt implementation, so it installs cleanly on Windows without native build tools).
- **Roles:** admin accounts cannot use customer-only cart, wishlist or checkout endpoints.

---

## Image Uploads

- Uploaded images are written by **Multer** to `server/uploads/`.
- The folder is served at `/uploads/<filename>`.
- Allowed types: JPG, PNG, WEBP, GIF, AVIF, SVG. Maximum size: **5 MB**.
- Product create/update accept `multipart/form-data`. If no file is sent, the existing image (or `/images/placeholder.svg`) is kept.
- Seeded products use locally generated SVG artwork, so the demo works completely offline.
- `server/uploads/.gitkeep` keeps the folder in version control; ignore uploaded files in production.

---

## Central Error Handling & Validation

- `server/middleware/error.js` converts Mongoose validation/cast errors, duplicate keys, JWT errors, Multer errors and custom `ApiError`s into consistent JSON: `{ "message": "...", "errors?": { ... } }`.
- Unknown routes return a JSON 404.
- Controllers validate required fields, email format, ObjectIds and numeric ranges before touching the database.
- The client validates forms before submitting and shows inline errors plus custom toast notifications.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `MongoDB connection failed` | Start MongoDB and confirm port `27017` is listening; check `MONGO_URI` in `server/.env` |
| `EADDRINUSE` on port 5000 | Stop the process using port 5000 or set a different `PORT` in `server/.env` |
| Pages load but data is empty | Run `npm run seed` from `server/`, then refresh |
| `401` / redirected to login | Token expired or `JWT_SECRET` changed; log in again |
| Product image missing | Confirm the file exists in `server/uploads/` and is reachable at `/uploads/<file>` |
| Want a clean demo | Run `npm run seed` (wipes demo collections and re-creates sample data) |

---

## Notes

- The server prints the storefront and admin URLs on startup.
- JWT is stored in `localStorage` under `novacart_token`; the cached user is `novacart_user`.
- All product/cart/order math is handled on the server; the UI only renders server responses.
- Built for demonstration and learning. Before production use: set a strong `JWT_SECRET`, enable HTTPS, restrict CORS, move uploads to object storage, and add rate limiting.

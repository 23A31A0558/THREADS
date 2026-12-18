# THREADS — Men's Wear Inventory & Retail Management System

THREADS is a full-stack MERN application designed for men's clothing retail stores to manage garment inventory by brand, type, size, colour, category, and rack location, process fast counter checkouts with **Quick Sale**, track stock movements, monitor customer demands, and review sales analytics.

---

## Application Features

- **Dashboard:** Real-time KPI summary cards (Total Products, Total Stock, Low Stock, Out of Stock, Monthly Revenue), Sales Overview line chart, Inventory Distribution donut chart, Recently Added Stock, Low-Stock Warnings, Top Customer Demands, and Recent Sales.
- **Inventory Management:** Paginated inventory table with multi-attribute search & filters (Company, Product Type, Size, Colour, Category, Stock Status), stock-in workflows, rack location tracking, product detail pages, and per-item Stock Movement history (`Stock In`, `SALE`, `Return`, `Adjustment`, `Damage`).
- **Quick Sale (POS Counter Checkout):**
  - Accessible directly from **Dashboard**, **Inventory Management**, and **Sales Management**.
  - Instant partial, case-insensitive, multi-term garment search across Company Name, Product Type, Size, Colour, and Clothing Category.
  - Prominent **Rack Location** display and clear variant selection.
  - Quantity stepper (`-` / `+`) and manual input with validation against zero, negative, or over-stock sales, plus live **Expected Remaining Stock**.
  - Confirmation summary with backend price/total calculation, atomic MongoDB stock deduction (`session.withTransaction` with atomic rollback fallback), `SALE` stock movement logging, and duplicate-submission protection (`idempotencyKey`).
- **Sales Management & History:** Full transaction log with product snapshots, `QUICK_SALE` / `STANDARD` source tracking, sale timestamps, and return/cancel actions.
- **Customer Demand Management:** Track requested out-of-stock variants and receive arrival notifications when matching stock is added.
- **Stock Alerts & Reports:** Dedicated low-stock / out-of-stock alerts and printable analytics reports.
- **Authentication:** JWT-based authentication (`Bearer` header + HTTP-only cookie) with role support.

---

## Technology Stack

- **Frontend:** React 18, Vite, React Router DOM, Tailwind CSS, Axios, Lucide React, Recharts, React Hot Toast
- **Backend:** Node.js, Express, Mongoose, `express-validator`, `bcryptjs`, `jsonwebtoken`, `serverless-http`
- **Database:** MongoDB / MongoDB Atlas
- **Deployment:** Unified Express server (local) or Netlify Static Hosting + Netlify Functions (`esbuild`)

---

## Project Structure

```text
THREADS/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Sidebar, TopNav, StatCard, QuickSaleModal, etc.
│   │   ├── context/            # AuthContext
│   │   ├── pages/              # Dashboard, Inventory, Sales, CustomerDemands, etc.
│   │   └── utils/api.js        # Axios instance with JWT interceptor
│   ├── package.json
│   └── vite.config.js
├── server/                     # Express API + Mongoose models
│   ├── config/db.js            # Persistent MongoDB connection with serverless cache
│   ├── controllers/            # auth, product, sale, dashboard, demand controllers
│   ├── middleware/             # JWT auth & error handlers
│   ├── models/                 # User, Product, Sale, StockMovement, CustomerDemand
│   ├── routes/                 # /api/auth, /api/products, /api/sales, /api/dashboard, /api/demands
│   ├── scripts/                # backupLocal.js, migrateToAtlas.js
│   ├── app.js                  # Express app factory
│   ├── server.js               # Local unified server entrypoint
│   ├── netlifyHandler.js       # serverless-http wrapper for Netlify Functions
│   └── package.json
├── netlify/functions/api.js    # Netlify Functions entrypoint
├── netlify.toml                # Netlify build, functions, and redirect rules
├── Start-THREADS.bat           # Windows one-click local launcher
├── Deploy-THREADS.bat          # Windows one-click Netlify production deploy script
└── .env.example                # Environment variable placeholders
```

---

## Local Installation & Setup

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Community Server running locally on port `27017` (or a MongoDB Atlas cluster)

### 1. Install Dependencies
```bash
npm --prefix client install
npm --prefix server install
```

### 2. Configure Environment Variables
Copy `.env.example` (or `server/.env.example`) to `server/.env` and replace placeholder values:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/threads_db
JWT_SECRET=replace_with_a_strong_random_secret
CLIENT_URL=http://localhost:5000
```

### 3. Build Frontend & Start Unified Server
```bash
npm --prefix client run build
npm --prefix server start
```
On Windows, you can also double-click `Start-THREADS.bat` to start MongoDB, launch the server on port `5000`, and open `http://localhost:5000/login`.

---

## MongoDB Atlas Setup

1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user with read/write access under **Database Access**.
3. Under **Network Access**, add `0.0.0.0/0` so serverless functions can connect.
4. Copy your `mongodb+srv://...` connection string and include `/threads_db` before `?retryWrites=true&w=majority`.
5. To migrate a local backup JSON (`server/backups/*.json`) to Atlas:
   - Set `ATLAS_MONGO_URI` in `server/.env`
   - Run `node server/scripts/migrateToAtlas.js`

---

## Netlify Deployment (Without GitHub)

1. Install Netlify CLI and authenticate:
   ```bash
   npm install -g netlify-cli
   netlify login
   ```
2. Create/link a Netlify site without GitHub:
   ```bash
   netlify sites:create
   ```
3. Configure server-side environment variables in Netlify:
   ```bash
   netlify env:set MONGO_URI "mongodb+srv://<username>:<password>@<cluster>.mongodb.net/threads_db?retryWrites=true&w=majority"
   netlify env:set JWT_SECRET "<your_strong_secret>"
   netlify env:set NODE_ENV "production"
   ```
4. Build and deploy to production (or double-click `Deploy-THREADS.bat` on Windows):
   ```bash
   npm --prefix client run build
   netlify deploy --prod
   ```
`netlify.toml` automatically publishes `client/dist`, bundles `netlify/functions/api.js` using `esbuild`, routes `/api/*` to `/.netlify/functions/api/:splat`, and falls back all SPA routes to `/index.html`.

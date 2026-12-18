const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const path = require('path');
const connectDB = require('./config/db');

// Route imports
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const saleRoutes = require('./routes/saleRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const demandRoutes = require('./routes/demandRoutes');

const { notFound, errorHandler } = require('./middleware/errorMiddleware');

if (!process.env.NETLIFY && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
  dotenv.config({ path: path.join(__dirname, '.env') });
}

/**
 * Create and configure the Express application.
 * @param {Object} options
 * @param {boolean} options.serveStatic - Serve built React static files (used by local server.js, disabled on Netlify Functions)
 * @param {boolean} options.ensureDb - Ensure cached MongoDB connection before handling API routes (used in serverless mode)
 */
const createApp = ({ serveStatic = false, ensureDb = false } = {}) => {
  const app = express();

  const allowedOrigins = [
    ...(process.env.CLIENT_URL || '').split(','),
    process.env.URL || '',
    process.env.DEPLOY_PRIME_URL || '',
  ]
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      const host = req.headers.host;
      const isSameOrigin =
        origin &&
        host &&
        (origin === `http://${host}` || origin === `https://${host}`);

      if (!origin || isSameOrigin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    })
  );

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Normalize Netlify Function path prefix if invoked directly or via rewrite
  app.use((req, res, next) => {
    if (req.url.startsWith('/.netlify/functions/api')) {
      const stripped = req.url.replace(/^\/\.netlify\/functions\/api/, '') || '/';
      req.url = stripped.startsWith('/api') ? stripped : `/api${stripped === '/' ? '' : stripped}`;
    }
    next();
  });

  if (ensureDb) {
    app.use('/api', async (req, res, next) => {
      try {
        await connectDB();
        next();
      } catch (err) {
        res.status(503);
        next(new Error(`Database connection unavailable: ${err.message}`));
      }
    });
  }

  // Health Check
  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'OK',
      service: "THREADS Men's Wear Inventory API",
      runtime: process.env.NETLIFY ? 'netlify-serverless' : 'node-express',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/sales', saleRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/demands', demandRoutes);

  if (serveStatic) {
    const clientDistPath = path.join(__dirname, '../client/dist');
    app.use(express.static(clientDistPath));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  // Error Middleware for unhandled API routes
  app.use(notFound);
  app.use(errorHandler);

  return app;
};

module.exports = createApp;

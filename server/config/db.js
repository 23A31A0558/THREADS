const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

if (!process.env.NETLIFY && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
  dotenv.config({ path: path.join(__dirname, '../.env') });
}

const isServerlessRuntime = () =>
  Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.SERVERLESS);

const getCache = () => {
  if (!globalThis.__threadsMongoCache) {
    globalThis.__threadsMongoCache = { conn: null, promise: null, seeded: false };
  }
  return globalThis.__threadsMongoCache;
};

const seedInitialData = async () => {
  try {
    const User = require('../models/User');
    const Product = require('../models/Product');
    const CustomerDemand = require('../models/CustomerDemand');

    const userCount = await User.countDocuments();
    if (userCount === 0) {
      await User.create({
        name: 'Store Admin',
        email: 'admin@threads.com',
        password: 'password123',
        role: 'owner',
      });
      console.log('✓ Default Admin user seeded: admin@threads.com / password123');
    }

    const productCount = await Product.countDocuments();
    if (productCount === 0) {
      await Product.insertMany([
        {
          companyName: 'CnC',
          productType: 'Shirt',
          size: '40',
          colour: 'White',
          price: 799,
          clothingCategory: 'Formal',
          quantity: 45,
          rackLocation: 'B2',
          minimumStockLevel: 5,
        },
        {
          companyName: 'Raymond',
          productType: 'Suit Trouser',
          size: '32',
          colour: 'Navy Blue',
          price: 1899,
          clothingCategory: 'Formal',
          quantity: 18,
          rackLocation: 'A1',
          minimumStockLevel: 5,
        },
        {
          companyName: 'Zara Men',
          productType: 'Linen Shirt',
          size: '42',
          colour: 'Beige',
          price: 1499,
          clothingCategory: 'Casual',
          quantity: 3,
          rackLocation: 'C3',
          minimumStockLevel: 5,
        },
        {
          companyName: "Levi's",
          productType: 'Slim Jeans',
          size: '34',
          colour: 'Dark Indigo',
          price: 2499,
          clothingCategory: 'Denim',
          quantity: 28,
          rackLocation: 'D1',
          minimumStockLevel: 8,
        },
        {
          companyName: 'Allen Solly',
          productType: 'Polo T-Shirt',
          size: 'L',
          colour: 'Maroon',
          price: 999,
          clothingCategory: 'Casual',
          quantity: 0,
          rackLocation: 'A4',
          minimumStockLevel: 6,
        },
      ]);
      console.log("✓ Initial men's wear inventory products seeded");
    }

    const demandCount = await CustomerDemand.countDocuments();
    if (demandCount === 0) {
      await CustomerDemand.insertMany([
        {
          companyName: 'Peter England',
          productType: 'Formal Blazer',
          size: '42',
          colour: 'Charcoal Grey',
          clothingCategory: 'Partywear',
          demandCount: 4,
        },
        {
          companyName: 'Zara Men',
          productType: 'Linen Shirt',
          size: '40',
          colour: 'Olive Green',
          clothingCategory: 'Casual',
          demandCount: 7,
        },
      ]);
      console.log('✓ Initial customer demands seeded');
    }
  } catch (err) {
    console.warn('Seeding warning (non-fatal):', err.message);
  }
};

/**
 * Connect to persistent MongoDB (Atlas or configured MONGO_URI) with serverless connection reuse.
 * Temporary in-memory fallback is disabled by default so production/serverless never silently runs on ephemeral storage.
 */
const connectDB = async () => {
  const cache = getCache();

  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (mongoose.connection.readyState !== 1 && mongoose.connection.readyState !== 2) {
    cache.conn = null;
  }

  const uri = (process.env.MONGO_URI || '').trim();
  const isProduction = process.env.NODE_ENV === 'production';
  const isServerless = isServerlessRuntime();
  const isAtlasUri = uri.startsWith('mongodb+srv://');

  if (!uri) {
    throw new Error('MONGO_URI environment variable is required. Temporary in-memory database fallback is disabled.');
  }

  if ((isProduction || isServerless) && !isAtlasUri && !uri.startsWith('mongodb://')) {
    throw new Error('Invalid MONGO_URI format for production/serverless environment.');
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: isServerless ? 10 : 20,
      })
      .then((conn) => {
        console.log(`✓ MongoDB Connected: ${conn.connection.host}`);
        return conn;
      })
      .catch((error) => {
        cache.promise = null;
        cache.conn = null;
        if (isAtlasUri) {
          console.error(`MongoDB Atlas connection failed: ${error.message}`);
        } else {
          console.error(`MongoDB connection failed: ${error.message}`);
        }
        throw error;
      });
  }

  cache.conn = await cache.promise;

  // Only run initial seed check in non-serverless local environments when explicitly needed
  if (!isServerless && !cache.seeded) {
    cache.seeded = true;
    await seedInitialData();
  }

  return cache.conn;
};

module.exports = connectDB;

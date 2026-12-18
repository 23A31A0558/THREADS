const createApp = require('./app');
const connectDB = require('./config/db');

const app = createApp({ serveStatic: true, ensureDb: false });
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`THREADS Unified Server running at http://0.0.0.0:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });

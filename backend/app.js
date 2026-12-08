const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes');
const notFoundHandler = require('./middleware/notFoundHandler');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security and Parsing Middlewares
const allowedOrigins = [
  'https://campuslost-and-found.netlify.app',
  'https://campus-lost-and-found-r1d3.onrender.com',
  process.env.CLIENT_ORIGIN
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, Postman)
    if (!origin) return callback(null, true);

    const isAllowed = allowedOrigins.includes(origin) ||
      /^http:\/\/localhost(:\d+)?$/.test(origin) ||
      /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin);

    if (isAllowed) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all for evaluation/development flexibility, or restrict as needed
    }
  },
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Safely resolve React production build directory relative to backend source location
const frontendPath = [
  path.resolve(__dirname, '../frontend/dist'),
  path.resolve(__dirname, './frontend/dist'),
  path.resolve(process.cwd(), 'frontend/dist'),
  path.resolve(process.cwd(), '../frontend/dist')
].find((dir) => fs.existsSync(dir)) || path.resolve(__dirname, '../frontend/dist');

// 1. Mount API routes under /api (BEFORE static files so /api/* is never intercepted)
app.use('/api', apiRoutes);

// 2. Serve static React production build assets (JS, CSS, images, index.html)
app.use(express.static(frontendPath));

// 3. SPA fallback for direct React Router URLs & browser refreshes (never intercepts /api/*)
app.get('*', (req, res, next) => {
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    return next();
  }
  const indexHtml = path.join(frontendPath, 'index.html');
  if (fs.existsSync(indexHtml)) {
    return res.sendFile(indexHtml);
  }
  return next();
});

// Catch-all 404 Handler for undefined routes
app.use(notFoundHandler);

// Global Error Handler
app.use(errorHandler);

module.exports = app;

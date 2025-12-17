require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');
const logger = require('./utils/logger');

// Import routes
const twitterRoutes = require('./routes/twitterRoutes');
const competitorRoutes = require('./routes/competitorRoutes');
const competitorScrapeRoutes = require('./routes/competitorScrapeRoutes');

// Initialize Express app
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(helmet()); // Security headers
app.use(cors()); // Enable CORS for all routes
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  next();
});

// Routes
app.use('/api/twitter', twitterRoutes);
app.use('/api/competitors', competitorRoutes);
app.use('/api/scrape', competitorScrapeRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Twitter & Competitors API',
    version: '1.0.0',
    endpoints: {
      twitter: {
        'GET /api/twitter/tweets': 'Fetch tweets from Twitter API and save to MongoDB',
        'GET /api/twitter/stored': 'Get stored tweets from MongoDB'
      },
      competitors: {
        'POST /api/competitors': 'Create a new competitor',
        'GET /api/competitors': 'Get all competitors',
        'GET /api/competitors/:id': 'Get a specific competitor by ID',
        'PUT /api/competitors/:id': 'Update a competitor',
        'DELETE /api/competitors/:id': 'Delete a competitor'
      },
      scraping: {
        'GET /api/scrape/competitors': 'Scrape all top 15 competitors (full pipeline)',
        'GET /api/scrape/results': 'Get all scraping results and competitor data',
        'GET /api/scrape/competitor/:id': 'Get detailed competitor data by ID',
        'POST /api/scrape/competitor/:id/rescrape': 'Force re-scrape specific competitor'
      },
      health: {
        'GET /health': 'Health check endpoint'
      }
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl
  });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error occurred', err);
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.stack : {}
  });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;
const express = require('express');
const cors = require('cors');
const path = require('path');

// Import route handlers
const booksRouter   = require('./routes/books');
const membersRouter = require('./routes/members');
const loansRouter   = require('./routes/loans');

const app = express();
const PORT = process.env.PORT || 8000;

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

// Enable CORS for client application
app.use(cors());

// Parse incoming JSON request bodies
app.use(express.json());

// Parse URL-encoded form data
app.use(express.urlencoded({ extended: true }));

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// Mount the books API routes
app.use('/api/books', booksRouter);
app.use('/api/members', membersRouter);
app.use('/api/loans', loansRouter);

// Root endpoint – simple welcome message
app.get('/', (_req, res) => {
  res.json({
    message: 'Welcome to the Library Management System API',
    version: '1.0.0',
    endpoints: {
      books:   '/api/books',
      members: '/api/members',
      loans:   '/api/loans'
    }
  });
});

// ---------------------------------------------------------------------------
// Error Handling
// ---------------------------------------------------------------------------

// 404 handler – catch-all for undefined routes
app.use((_req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested resource does not exist'
  });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred'
  });
});

// ---------------------------------------------------------------------------
// Start Server
// ---------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`\n📚  Library Management API running at http://localhost:${PORT}`);
  console.log(`📖  API documentation available at ../APIDOC/index.html\n`);
});

module.exports = app;

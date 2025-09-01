import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';

// Import routes
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.fix.js';
import invoiceRoutes from './routes/invoices.js';
import expenseRoutes from './routes/expenses.js';
import salesOrderRoutes from './routes/salesOrders.js';
import purchaseOrderRoutes from './routes/purchaseOrders.js';
import reportRoutes from './routes/reports.js';

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// MongoDB Connection
// Using billwell as the database name instead of test
const MONGO_URI = 'mongodb+srv://kavin:n6fu9xtu@cluster0.ho6x3.mongodb.net/billwell?retryWrites=true&w=majority&appName=Cluster0';

// Allow connections from any IP address (for development only)
mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 30000, // Increase timeout to 30 seconds
  socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
})
  .then(() => {
    console.log('MongoDB Atlas connected successfully');
    // Log the current database name
    console.log('Current database:', mongoose.connection.db.databaseName);
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    console.error('Failed to connect to MongoDB Atlas. Please check your connection string and make sure your IP is whitelisted.');
    process.exit(1); // Exit the process if we can't connect to MongoDB Atlas
  });

// Status endpoint to check MongoDB connection
app.get('/api/status', (req, res) => {
  const status = {
    server: 'running',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  };
  res.json(status);
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/sales-orders', salesOrderRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/reports', reportRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;

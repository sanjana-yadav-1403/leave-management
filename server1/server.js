const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const db = require('./config/db');

const app = express();

// Middleware
app.use(cors({
  origin: function(origin, callback) {
    const allowedOrigins = [
      'http://localhost:5173',
      'http://192.168.4.129:5173',
      'http://localhost',         // ← Android
      null                        // ← Mobile apps
    ];
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Basic route
app.get('/api', (req, res) => {
  res.json({ 
    success: true,
    message: 'Leave Management API is running!' 
  });
});

//Auth Routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);


//Super Admin Routes
const superAdminRoutes = require('./routes/superAdminRoutes');
app.use('/api/super-admin', superAdminRoutes);

//Company Admin Routes
const companyAdminRoutes = require('./routes/companyAdminRoutes');
app.use('/api/company-admin', companyAdminRoutes);

//Employee routes
const employeeRoutes = require('./routes/employeeRoutes');
app.use('/api/employee', employeeRoutes);

//Manager routes
const managerRoutes = require('./routes/managerRoutes');
app.use('/api/manager', managerRoutes);

//Two Factor Routes
const twoFactorRoutes = require('./routes/twoFactorRoutes');
app.use('/api/2fa', twoFactorRoutes);

//test database tables
app.get('/api/db-test', async (req, res) => {
  try{
    //check all tables
    const tablesQuery = `
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `;
    const tables = await db.query(tablesQuery);
    
    // Get leave types
    const leaveTypes = await db.query('SELECT * FROM leave_types ORDER BY id');
    
    // Get counts
    const companiesCount = await db.query('SELECT COUNT(*) FROM companies');
    const usersCount = await db.query('SELECT COUNT(*) FROM users');
    
    res.json({
      success: true,
      message: 'Database is ready!',
      data: {
        tables: tables.rows.map(r => r.table_name),
        leaveTypes: leaveTypes.rows,
        counts: {
          companies: parseInt(companiesCount.rows[0].count),
          users: parseInt(usersCount.rows[0].count)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(` Server is running on port ${PORT}`);
  console.log(` Environment: ${process.env.NODE_ENV}`);
});
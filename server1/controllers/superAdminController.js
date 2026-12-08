const db = require('../config/db');
const bcrypt = require('bcryptjs');


// CREATE COMPANY WITH ADMIN

const createCompany = async (req, res) => {
  // Database client for transaction
  const client = await db.pool.connect();

  try {
    const { companyName, adminEmail, adminPassword, adminFullName, leaveTypes } = req.body;

    // Step 1: Validation
    if (!companyName || !adminEmail || !adminPassword || !adminFullName) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Validate leave types
    if (!leaveTypes || !Array.isArray(leaveTypes) || leaveTypes.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one leave type is required'
      });
    }

    // Validate each leave type
    for (const leaveType of leaveTypes) {
      if (!leaveType.name || !leaveType.name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Leave type name is required'
        });
      }
      if (!leaveType.defaultDays || leaveType.defaultDays < 0) {
        return res.status(400).json({
          success: false,
          message: 'Leave type default days must be a positive number'
        });
      }
    }

    // Step 2: Check if email already exists
    const emailCheckQuery = `SELECT id FROM users WHERE email = $1`;
    const emailExists = await db.query(emailCheckQuery, [adminEmail.toLowerCase()]);

    if (emailExists.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    // Step 3: Start transaction
    await client.query('BEGIN');

    // Step 4: Insert company
    const companyQuery = `
      INSERT INTO companies (name)
      VALUES ($1)
      RETURNING id, name, created_at
    `;

    const companyResult = await client.query(companyQuery, [companyName]);
    const company = companyResult.rows[0];

    // Step 5: Insert leave types for this company
    const insertedLeaveTypes = [];
    for (const leaveType of leaveTypes) {
      const leaveTypeQuery = `
        INSERT INTO leave_types (company_id, name, default_days, is_active)
        VALUES ($1, $2, $3, true)
        RETURNING id, name, default_days
      `;
      
      const leaveTypeResult = await client.query(leaveTypeQuery, [
        company.id,
        leaveType.name.trim(),
        parseInt(leaveType.defaultDays)
      ]);
      
      insertedLeaveTypes.push(leaveTypeResult.rows[0]);
    }

    // Step 6: Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    // Step 7: Insert company admin
    const adminQuery = `
      INSERT INTO users (email, password, full_name, role, company_id, is_active)
      VALUES ($1, $2, $3, 'company_admin', $4, true)
      RETURNING id, email, full_name, role, company_id, created_at
    `;

    const adminResult = await client.query(adminQuery, [
      adminEmail.toLowerCase(),
      hashedPassword,
      adminFullName,
      company.id
    ]);

    const admin = adminResult.rows[0];

    // Step 8: Create leave balance for admin with all leave types
    for (const leaveType of insertedLeaveTypes) {
      await client.query(
        `INSERT INTO leave_balances (user_id, leave_type_id, balance, used)
         VALUES ($1, $2, $3, 0)`,
        [admin.id, leaveType.id, leaveType.default_days]
      );
    }

    // Step 9: Commit transaction
    await client.query('COMMIT');

    // Step 10: Send response
    return res.status(201).json({
      success: true,
      message: 'Company, Admin, and Leave Types created successfully',
      data: {
        company: {
          id: company.id,
          name: company.name,
          createdAt: company.created_at
        },
        admin: {
          id: admin.id,
          email: admin.email,
          fullName: admin.full_name,
          role: admin.role,
          companyId: admin.company_id,
          createdAt: admin.created_at
        },
        leaveTypes: insertedLeaveTypes
      }
    });

  } catch (error) {
    // Rollback transaction on error
    await client.query('ROLLBACK');
    console.error('Create Company Error:', error);

    // Handle duplicate email error
    if (error.code === '23505') {
      if (error.constraint && error.constraint.includes('email')) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }
      if (error.constraint && error.constraint.includes('leave_types_company_id_name_key')) {
        return res.status(400).json({
          success: false,
          message: 'Duplicate leave type name for this company'
        });
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to create company',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });

  } finally {
    // Release client back to pool
    client.release();
  }
};

// GET ALL COMPANIES (For Super Admin Dashboard)

const getAllCompanies = async (req, res) => {
  try {
    const query = `
      SELECT 
        c.id,
        c.name,
        c.created_at,
        COUNT(DISTINCT u.id) as employee_count,
        COUNT(DISTINCT lt.id) as leave_types_count,
        ca.email as admin_email,
        ca.full_name as admin_name
      FROM companies c
      LEFT JOIN users u ON c.id = u.company_id
      LEFT JOIN users ca ON c.id = ca.company_id AND ca.role = 'company_admin'
      LEFT JOIN leave_types lt ON c.id = lt.company_id AND lt.is_active = true
      GROUP BY c.id, c.name, c.created_at, ca.email, ca.full_name
      ORDER BY c.created_at DESC
    `;

    const result = await db.query(query);

    return res.status(200).json({
      success: true,
      message: 'Companies fetched successfully',
      data: {
        count: result.rows.length,
        companies: result.rows
      }
    });

  } catch (error) {
    console.error('Get All Companies Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch companies',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// GET COMPANY BY ID WITH LEAVE TYPES

const getCompanyById = async (req, res) => {
  try {
    const { id } = req.params;

    // Get company details
    const companyQuery = `
      SELECT 
        c.id,
        c.name,
        c.created_at,
        c.updated_at,
        ca.id as admin_id,
        ca.email as admin_email,
        ca.full_name as admin_name,
        COUNT(DISTINCT u.id) as total_employees
      FROM companies c
      LEFT JOIN users ca ON c.id = ca.company_id AND ca.role = 'company_admin'
      LEFT JOIN users u ON c.id = u.company_id
      WHERE c.id = $1
      GROUP BY c.id, ca.id, ca.email, ca.full_name
    `;

    const companyResult = await db.query(companyQuery, [id]);

    if (companyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Get leave types for this company
    const leaveTypesQuery = `
      SELECT id, name, default_days, is_active, created_at
      FROM leave_types
      WHERE company_id = $1
      ORDER BY name
    `;

    const leaveTypesResult = await db.query(leaveTypesQuery, [id]);

    const companyData = {
      ...companyResult.rows[0],
      leaveTypes: leaveTypesResult.rows
    };

    return res.status(200).json({
      success: true,
      message: 'Company details fetched successfully',
      data: companyData
    });

  } catch (error) {
    console.error('Get Company By ID Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch company details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// GET LEAVE TYPES FOR A COMPANY

const getCompanyLeaveTypes = async (req, res) => {
  try {
    const { companyId } = req.params;

    const query = `
      SELECT 
        id,
        name,
        default_days,
        is_active,
        created_at
      FROM leave_types
      WHERE company_id = $1 AND is_active = true
      ORDER BY name
    `;

    const result = await db.query(query, [companyId]);

    return res.status(200).json({
      success: true,
      message: 'Leave types fetched successfully',
      data: result.rows
    });

  } catch (error) {
    console.error('Get Leave Types Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch leave types',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  createCompany,
  getAllCompanies,
  getCompanyById,
  getCompanyLeaveTypes
};
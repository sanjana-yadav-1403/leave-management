const db = require('../config/db');
const bcrypt = require('bcryptjs');
// const { param } = require('../routes/companyAdminRoutes');
const { initializeUserLeaveBalances } = require('../helpers/leaveBalanceHelper');

// ADD EMPLOYEE

const addEmployee = async (req, res) => {
  const client = await db.pool.connect();

  try {
    const { email, password, fullName, role, managerId } = req.body;

    const companyId = req.user.companyId;

    // Step 1: Validation
    if (!email || !password || !fullName || !role) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, full name, and role are required'
      });
    }

    // Validate role
    if (!['employee', 'manager'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be either "employee" or "manager"'
      });
    }

    // If role is employee, manager is required
    if (role === 'employee' && !managerId) {
      return res.status(400).json({
        success: false,
        message: 'Manager is required for employees'
      });
    }

    // Step 2: Check if email already exists
    const emailCheckQuery = `SELECT id FROM users WHERE email = $1`;
    const emailExists = await db.query(emailCheckQuery, [email.toLowerCase()]);

    if (emailExists.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    // Step 3: If managerId provided, verify manager exists in same company
    if (managerId) {
      const managerCheckQuery = `
        SELECT id, role FROM users 
        WHERE id = $1 AND company_id = $2 AND role = 'manager' AND is_active = true
      `;
      const managerExists = await db.query(managerCheckQuery, [managerId, companyId]);

      if (managerExists.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid manager. Manager must be from the same company.'
        });
      }
    }

    // Step 4: Start transaction
    await client.query('BEGIN');

    // Step 5: Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Step 6: Insert user
    const userQuery = `
      INSERT INTO users (email, password, full_name, role, company_id, manager_id, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, true)
      RETURNING id, email, full_name, role, company_id, manager_id, created_at
    `;

    const userResult = await client.query(userQuery, [
      email.toLowerCase(),
      hashedPassword,
      fullName,
      role,
      companyId,
      managerId || null
    ]);

    const user = userResult.rows[0];

    // Step 7: Initialize leave balances for the new employee
    await initializeUserLeaveBalances(user.id, companyId, client);

    // Step 8: Commit transaction
    await client.query('COMMIT');

    // Step 9: Send response
    // Don't include leaveBalance in immediate response
    // Or fetch it separately if needed
    return res.status(201).json({
      success: true,
      message: `${role === 'manager' ? 'Manager' : 'Employee'} added successfully`,
      data: {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          role: user.role,
          companyId: user.company_id,
          managerId: user.manager_id,
          createdAt: user.created_at
        }
        // leaveBalance will be fetched separately when needed
      }
    });

  } catch (error) {
    // Rollback on error
    await client.query('ROLLBACK');
    console.error('Add Employee Error:', error);

    if (error.code === '23505') {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to add employee',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });

  } finally {
    client.release();
  }
};


// GET ALL EMPLOYEES (of logged-in admin's company)

const getAllEmployees = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const query = `
      SELECT 
        u.id,
        u.email,
        u.full_name,
        u.phone_number,
        u.date_of_birth,
        u.work_role,
        u.address,
        u.emergency_contact_name,
        u.emergency_contact_number,
        u.date_of_joining,
        u.role,
        u.is_active,
        u.created_at,
        m.full_name as manager_name,
        m.id as manager_id
      FROM users u
      LEFT JOIN users m ON u.manager_id = m.id
      WHERE u.company_id = $1 AND u.role IN ('employee', 'manager')
      ORDER BY u.created_at DESC
    `;

    const result = await db.query(query, [companyId]);

    // For each employee, fetch their leave balances separately
    const employeesWithBalances = await Promise.all(
      result.rows.map(async (emp) => {
        const balanceQuery = `
          SELECT 
            lt.name as leave_type_name,
            lb.balance,
            lb.used,
            (lb.balance - lb.used) as available
          FROM leave_balances lb
          JOIN leave_types lt ON lb.leave_type_id = lt.id
          WHERE lb.user_id = $1 AND lt.is_active = true
          ORDER BY lt.name
        `;
        
        const balanceResult = await db.query(balanceQuery, [emp.id]);
        
        return {
          id: emp.id,
          email: emp.email,
          fullName: emp.full_name,
          phone_number: emp.phone_number,
          date_of_birth: emp.date_of_birth,
          work_role: emp.work_role,
          address: emp.address,
          emergency_contact_name: emp.emergency_contact_name,
          emergency_contact_number: emp.emergency_contact_number,
          date_of_joining: emp.date_of_joining,
          role: emp.role,
          isActive: emp.is_active,
          managerId: emp.manager_id,
          managerName: emp.manager_name,
          leaveBalances: balanceResult.rows, // Dynamic array of leave types
          createdAt: emp.created_at
        };
      })
    );

    return res.status(200).json({
      success: true,
      message: 'Employees fetched successfully',
      data: {
        count: employeesWithBalances.length,
        employees: employeesWithBalances
      }
    });

  } catch (error) {
    console.error('Get All Employees Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch employees',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};


// GET ALL MANAGERS (for dropdown when adding employee)

const getAllManagers = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const query = `
      SELECT id, email, full_name
      FROM users
      WHERE company_id = $1 AND role = 'manager' AND is_active = true
      ORDER BY full_name
    `;

    const result = await db.query(query, [companyId]);

    return res.status(200).json({
      success: true,
      message: 'Managers fetched successfully',
      data: {
        count: result.rows.length,
        managers: result.rows.map(mgr => ({
          id: mgr.id,
          email: mgr.email,
          fullName: mgr.full_name
        }))
      }
    });

  } catch (error) {
    console.error('Get All Managers Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch managers',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};


// GET EMPLOYEE BY ID

const getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    // Get employee details
    const query = `
      SELECT 
        u.id,
        u.email,
        u.full_name,
        u.role,
        u.is_active,
        u.manager_id,
        u.created_at,
        m.full_name as manager_name
      FROM users u
      LEFT JOIN users m ON u.manager_id = m.id
      WHERE u.id = $1 AND u.company_id = $2
    `;

    const result = await db.query(query, [id, companyId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const emp = result.rows[0];

    // Get leave balances
    const balanceQuery = `
      SELECT 
        lt.id as leave_type_id,
        lt.name as leave_type_name,
        lb.balance,
        lb.used,
        (lb.balance - lb.used) as available
      FROM leave_balances lb
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      WHERE lb.user_id = $1 AND lt.is_active = true
      ORDER BY lt.name
    `;

    const balanceResult = await db.query(balanceQuery, [id]);

    return res.status(200).json({
      success: true,
      message: 'Employee details fetched successfully',
      data: {
        id: emp.id,
        email: emp.email,
        fullName: emp.full_name,
        role: emp.role,
        isActive: emp.is_active,
        managerId: emp.manager_id,
        managerName: emp.manager_name,
        leaveBalances: balanceResult.rows, // Dynamic array
        createdAt: emp.created_at
      }
    });

  } catch (error) {
    console.error('Get Employee By ID Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch employee details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};


// UPDATE EMPLOYEE

const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, managerId, isActive } = req.body;
    const companyId = req.user.companyId;

    // Check if employee exists and belongs to same company
    const checkQuery = `
      SELECT id, role FROM users WHERE id = $1 AND company_id = $2
    `;
    const checkResult = await db.query(checkQuery, [id, companyId]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const employee = checkResult.rows[0];

    // If updating manager, verify manager exists
    if (managerId) {
      const managerCheckQuery = `
        SELECT id FROM users 
        WHERE id = $1 AND company_id = $2 AND role = 'manager' AND is_active = true
      `;
      const managerExists = await db.query(managerCheckQuery, [managerId, companyId]);

      if (managerExists.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid manager'
        });
      }
    }

    // Build update query dynamically
    let updateFields = [];
    let values = [];
    let paramCount = 1;

    if (fullName !== undefined) {
      updateFields.push(`full_name = $${paramCount}`);
      values.push(fullName);
      paramCount++;
    }

    if (managerId !== undefined && employee.role === 'employee') {
      updateFields.push(`manager_id = $${paramCount}`);
      values.push(managerId);
      paramCount++;
    }

    if (isActive !== undefined) {
      updateFields.push(`is_active = $${paramCount}`);
      values.push(isActive);
      paramCount++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);
    const updateQuery = `
      UPDATE users 
      SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING id, email, full_name, role, manager_id, is_active
    `;

    const result = await db.query(updateQuery, values);
    const updatedEmployee = result.rows[0];

    return res.status(200).json({
      success: true,
      message: 'Employee updated successfully',
      data: {
        id: updatedEmployee.id,
        email: updatedEmployee.email,
        fullName: updatedEmployee.full_name,
        role: updatedEmployee.role,
        managerId: updatedEmployee.manager_id,
        isActive: updatedEmployee.is_active
      }
    });

  } catch (error) {
    console.error('Update Employee Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update employee',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};


//Apply for leave on behalf of employee (company admin only)
const applyLeaveOnBehalf = async (req, res) => {
  try {
    const { employeeId, leaveTypeId, fromDate, toDate, reason } = req.body;
    const adminId = req.user.userId;
    const companyId = req.user.companyId;

    //Step 1: Validation
    if (!employeeId || !leaveTypeId || !fromDate || !toDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Step 2: Verify leave type exists and belongs to company
    const leaveTypeQuery = `
      select id, name, default_days
      from leave_types
      where id = $1 and company_id = $2 and is_active = true
    `;
    const leaveTypeResult = await db.query(leaveTypeQuery, [leaveTypeId, companyId]);

    if (leaveTypeResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid leave type'
      });
    }

    const leaveType = leaveTypeResult.rows[0];

    //Step 3: Verify employee exists and belongs to same company
    const employeeQuery = `
      select id, manager_id, full_name, role
      from users
      where id = $1 and company_id = $2 and is_active = true
    `;
    const employeeResult = await db.query(employeeQuery, [employeeId, companyId]);

    if (employeeResult.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found in your company'
      });
    }

    const employee = employeeResult.rows[0];
    const managerId = employeeResult.manager_id;

    //Step 4: Validate Dates
    const from = new Date(fromDate);
    const to = new Date(toDate);

    if (to < from) {
      return res.status(400).json({
        success: false,
        message: 'To date must be after or equal to from date'
      });
    }

    //Step 5: Calculate total business days (excluding weekends)
    const calculateBusinessDays = (fromDate, toDate) => {
      let count = 0;
      const current = new Date(fromDate);
      const end = new Date(toDate);

      current.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);

      while (current <= end) {
        const dayOfWeek = current.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          count++;
        }
        current.setDate(current.getDate() + 1);
      }
      return count;
    };

    const totalDays = calculateBusinessDays(from, to);

    if (totalDays === 0) {
      return res.status(400).json({
        success: false,
        message: 'Leave period must include at least one working day (Monday-Friday)'
      });
    }

    //Step 6: Check if enough leave balance
    const balanceQuery = `
      select balance, used, (balance - used) as available
      from leave_balances
      where user_id = $1 and leave_type_id = $2
    `;

    const balanceResult = await db.query(balanceQuery, [employeeId, leaveTypeId]);

    if (balanceResult.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Leave Balance not found for this employee'
      });
    }

    const balance = balanceResult.rows[0];
    const availableBalance = balance.available;

    if (totalDays > availableBalance) {
      return res.status(400).json({
        success: false,
        message: `Insufficient ${leaveType.name} balance. Available: ${availableBalance} days, Requested: ${totalDays} days`
      });
    }

    //Step 7: Check for overlapping leaves
    const overlapQuery = `
      select id from leaves
      where employee_id = $1
      and status in ('pending', 'approved')
      and (
        (from_date <= $2 and to_date >= $2) or
        (from_date <= $3 and to_date >= $3) or
        (from_date >= $2 and to_date <= $3)
      )
    `;

    const overlapResult = await db.query(overlapQuery, [employeeId, fromDate, toDate]);

    if (overlapResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Employee already has a leave application for overlapping dates'
      });
    }

    //Step 8: Insert leave application (auto approved by admin)
    const insertQuery = `
      insert into leaves
        (employee_id, manager_id, leave_type_id, from_date, to_date, total_days, reason, status, reviewed_at, manager_comment)
      values ($1, $2, $3, $4, $5, $6, $7, 'approved', CURRENT_TIMESTAMP, $8)
      returning id, employee_id, manager_id, leave_type_id, from_date, to_date, total_days, reason, status, applied_at, reviewed_at
    `;

    const adminComment = `Applied by admin on behalf of employee`;

    const insertResult = await db.query(insertQuery, [
      employeeId,
      managerId,
      leaveTypeId,
      fromDate,
      toDate,
      totalDays,
      reason,
      adminComment
    ]);

    const leave = insertResult.rows[0];

    // Step 9: Deduct leave balance
    const updateBalanceQuery = `
      update leave_balances
      set 
        used = used + $1,
        updated_at = CURRENT_TIMESTAMP
      where user_id = $2 and leave_type_id = $3
    `;

    await db.query(updateBalanceQuery, [totalDays, employeeId, leaveTypeId]);

    return res.status(201).json({
      success: true,
      message: `Leave applied successfully for ${employee.full_name} and auto-approved`,
      data: {
        id: leave.id,
        employeeName: employee.full_name,
        leaveType: leaveType.name,
        fromDate: leave.from_date,
        toDate: leave.to_date,
        totalDays: leave.total_days,
        reason: leave.reason,
        status: leave.status,
        appliedAt: leave.applied_at,
        reviewedAt: leave.reviewed_at
      }
    });

  } catch (error) {
    console.error('Apply Leave On Behalf Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to apply leave',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

// GET ACTIVE EMPLOYEES ONLY (for ApplyLeaveOnBehalf dropdown)
const getActiveEmployees = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const query = `
    SELECT 
        u.id,
        u.email,
        u.full_name,
        u.role,
        m.id as manager_id
      FROM users u
      LEFT JOIN users m ON u.manager_id = m.id
      WHERE u.company_id = $1 AND u.role IN ('employee', 'manager') AND u.is_active = true
      ORDER BY u.full_name ASC
    `;

    const result = await db.query(query, [companyId]);

    //For each employee, fetch their leave balances dynamically
    const employeesWithBalances = await Promise.all(
      result.rows.map(async (emp) => {
        // Get leave balances for this employee
        const balanceQuery = `
          SELECT 
            lt.id as leave_type_id,
            lt.name as leave_type_name,
            lb.balance,
            lb.used,
            (lb.balance - lb.used) as available
          FROM leave_balances lb
          JOIN leave_types lt ON lb.leave_type_id = lt.id
          WHERE lb.user_id = $1 AND lt.is_active = true
          ORDER BY lt.name
        `;
        
        const balanceResult = await db.query(balanceQuery, [emp.id]);
        
        return {
          id: emp.id,
          email: emp.email,
          fullName: emp.full_name,
          role: emp.role,
          managerId: emp.manager_id,
          leaveBalances: balanceResult.rows // Array of all leave types with their balances
        };
      })
    )

    return res.status(200).json({
      success: true,
      message: 'Active employees fetched successfully',
      data: {
        count: employeesWithBalances.length,
        employees: employeesWithBalances
      }
    });

  } catch (error) {
    console.error('Get Active Employees Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch active employees',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

//Update Employee Profile
const updateEmployeeProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;
    const {
      fullName,
      phoneNumber,
      dateOfBirth,
      workRole,
      address,
      emergencyContactName,
      emergencyContactNumber,
      managerId,
      isActive
    } = req.body;

    //check if employee exists and belongs to same company
    const checkQuery = `
    select id, role from users where id = $1 and company_id = $2`;

    const checkResult = await db.query(checkQuery, [id, companyId]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const employee = checkResult.rows[0];

    //If updating manager, verify manager exists
    if (managerId) {
      const managerCheckQuery = `
      select id from users 
      where id = $1 and company_id = $2 and role = 'manager' and is_active = true`;

      const managerExists = await db.query(managerCheckQuery, [managerId, companyId]);
      if (managerExists.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid Manager'
        });
      }
    }

    //Build Update query dynamically
    let updateFields = [];
    let values = [];
    let paramCount = 1;

    if (fullName !== undefined) {
      updateFields.push(`full_name = $${paramCount}`);
      values.push(fullName);
      paramCount++;
    }

    if (phoneNumber !== undefined) {
      updateFields.push(`phone_number = $${paramCount}`);
      values.push(phoneNumber || null);
      paramCount++;
    }

    if (dateOfBirth !== undefined) {
      updateFields.push(`date_of_birth = $${paramCount}`);
      values.push(dateOfBirth || null);
      paramCount++;
    }

    if (workRole !== undefined) {
      updateFields.push(`work_role = $${paramCount}`);
      values.push(workRole || null);
      paramCount++;
    }

    if (address !== undefined) {
      updateFields.push(`address = $${paramCount}`);
      values.push(address || null);
      paramCount++;
    }

    if (emergencyContactName !== undefined) {
      updateFields.push(`emergency_contact_name = $${paramCount}`);
      values.push(emergencyContactName || null);
      paramCount++;
    }

    if (emergencyContactNumber !== undefined) {
      updateFields.push(`emergency_contact_number = $${paramCount}`);
      values.push(emergencyContactNumber || null);
      paramCount++;
    }

    if (managerId !== undefined && employee.role === 'employee') {
      updateFields.push(`manager_id = $${paramCount}`);
      values.push(managerId);
      paramCount++;
    }

    if (isActive !== undefined) {
      updateFields.push(`is_active = $${paramCount}`);
      values.push(isActive);
      paramCount++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);
    const updateQuery = `
      UPDATE users 
      SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING id, email, full_name, role, phone_number, date_of_birth, 
                work_role, address, emergency_contact_name, emergency_contact_number,
                manager_id, is_active, date_of_joining
    `;

    const result = await db.query(updateQuery, values);
    const updatedEmployee = result.rows[0];

    return res.status(200).json({
      success: true,
      message: 'Employee profile updated successfully',
      data: updatedEmployee
    });
  } catch (error) {
    console.error('Update Employee Profile Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update employee profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

//Delete Employee
const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    //checks if employee exists and belongs to same company
    const checkQuery = `
      select  id, email, full_name from users where id = $1 and company_id = $2
    `;
    const checkResult = await db.query(checkQuery, [id, companyId]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const employee = checkResult.rows[0];

    //Soft delete - set isActive to false
    const deleteQuery = `
      update users
      set is_active = false and updated_at = CURRENT_TIMESTAMP
      where id = $1
      returning id, email, full_name
    `;

    const result = await db.query(deleteQuery, [id]);

    return res.status(200).json({
      success: true,
      message: 'Employee deactivated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Delete Employee Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete employee',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  addEmployee,
  getAllEmployees,
  getAllManagers,
  getEmployeeById,
  updateEmployee,
  applyLeaveOnBehalf,
  updateEmployeeProfile,
  deleteEmployee,
  getActiveEmployees
};
const db = require('../config/db');
const {sendLeaveRequestToManager} = require('../helpers/emailService');

// Helper function to calculate business days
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

// GET LEAVE BALANCE (Dynamic)
const getLeaveBalance = async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT 
        lt.id as leave_type_id,
        lt.name as leave_type_name,
        lt.default_days as total,
        lb.balance,
        lb.used,
        (lb.balance - lb.used) as remaining
      FROM leave_balances lb
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      WHERE lb.user_id = $1 AND lt.is_active = true
      ORDER BY lt.name
    `;

    const result = await db.query(query, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Leave balance not found'
      });
    }

    // Calculate total remaining
    const totalRemaining = result.rows.reduce((sum, leave) => sum + leave.remaining, 0);

    // Format the response
    const leaveBalances = result.rows.map(leave => ({
      leaveTypeId: leave.leave_type_id,
      leaveTypeName: leave.leave_type_name,
      total: leave.total,
      used: leave.used,
      remaining: leave.remaining
    }));

    return res.status(200).json({
      success: true,
      message: 'Leave balance fetched successfully',
      data: {
        leaveBalances,
        totalRemaining
      }
    });

  } catch (error) {
    console.error('Get Leave Balance Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch leave balance',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// APPLY FOR LEAVE
const applyLeave = async (req, res) => {
  try {
    const { leaveTypeId, fromDate, toDate, reason } = req.body;
    const userId = req.user.userId;
    const managerId = req.user.managerId;
    const companyId = req.user.companyId;

    // Step 1: Validation
    if (!leaveTypeId || !fromDate || !toDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Step 2: Verify leave type exists and belongs to company
    const leaveTypeQuery = `
      SELECT id, name, default_days
      FROM leave_types
      WHERE id = $1 AND company_id = $2 AND is_active = true
    `;
    const leaveTypeResult = await db.query(leaveTypeQuery, [leaveTypeId, companyId]);

    if (leaveTypeResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid leave type'
      });
    }

    const leaveType = leaveTypeResult.rows[0];

    // Step 3: Check if employee has a manager
    if (!managerId) {
      return res.status(400).json({
        success: false,
        message: 'No manager assigned. Please contact admin.'
      });
    }

    // Step 4: Validate dates
    const from = new Date(fromDate);
    const to = new Date(toDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (from < today) {
      return res.status(400).json({
        success: false,
        message: 'Cannot apply for past dates'
      });
    }

    if (to < from) {
      return res.status(400).json({
        success: false,
        message: 'To date must be after or equal to from date'
      });
    }

    // Step 5: Calculate total business days (excluding weekends)
    const totalDays = calculateBusinessDays(from, to);

    if (totalDays === 0) {
      return res.status(400).json({
        success: false,
        message: 'Leave period must include at least one working day (Monday-Friday)'
      });
    }

    // Only apply for 2 or less days at a time
    if (totalDays > 2) {
      return res.status(400).json({
        success: false,
        message: 'You can apply a leave for maximum of 2 days at once'
      });
    }

    // Step 6: Check if enough leave balance
    const balanceQuery = `
      SELECT balance, used, (balance - used) as available
      FROM leave_balances
      WHERE user_id = $1 AND leave_type_id = $2
    `;

    const balanceResult = await db.query(balanceQuery, [userId, leaveTypeId]);

    if (balanceResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Leave balance not found'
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

    // Step 7: Check for overlapping leaves
    const overlapQuery = `
      SELECT id FROM leaves
      WHERE employee_id = $1
        AND status IN ('pending', 'approved')
        AND (
          (from_date <= $2 AND to_date >= $2) OR
          (from_date <= $3 AND to_date >= $3) OR
          (from_date >= $2 AND to_date <= $3)
        )
    `;

    const overlapResult = await db.query(overlapQuery, [userId, fromDate, toDate]);

    if (overlapResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You already have a leave application for overlapping dates'
      });
    }

    // Step 8: Insert leave application
    const insertQuery = `
      INSERT INTO leaves 
        (employee_id, manager_id, leave_type_id, from_date, to_date, total_days, reason, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
      RETURNING id, employee_id, manager_id, leave_type_id, from_date, to_date, 
                total_days, reason, status, applied_at
    `;

    const insertResult = await db.query(insertQuery, [
      userId,
      managerId,
      leaveTypeId,
      fromDate,
      toDate,
      totalDays,
      reason
    ]);

    const leave = insertResult.rows[0];

    const managerQuery = `SELECT full_name, email FROM users WHERE id = $1`;
const managerResult = await db.query(managerQuery, [managerId]);

const employeeQuery = `SELECT full_name FROM users WHERE id = $1`;
const employeeResult = await db.query(employeeQuery, [userId]);

if (managerResult.rows.length > 0) {
  const manager = managerResult.rows[0];
  const employee = employeeResult.rows[0];

  // Send email to manager (don't await — non-blocking)
  sendLeaveRequestToManager({
    managerEmail:   manager.email,
    managerName:    manager.full_name,
    employeeName:   employee.full_name,
    leaveTypeName:  leaveType.name,
    fromDate:       fromDate,
    toDate:         toDate,
    totalDays:      totalDays,
    reason:         reason
  }).catch(err => console.error('Email error (apply leave):', err));
}

    return res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully',
      data: {
        id: leave.id,
        leaveTypeId: leave.leave_type_id,
        leaveTypeName: leaveType.name,
        fromDate: leave.from_date,
        toDate: leave.to_date,
        totalDays: leave.total_days,
        reason: leave.reason,
        status: leave.status,
        appliedAt: leave.applied_at
      }
    });

  } catch (error) {
    console.error('Apply Leave Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to apply for leave',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// GET LEAVE HISTORY (All leaves of employee)
const getLeaveHistory = async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT 
        l.id,
        lt.name as leave_type_name,
        lt.id as leave_type_id,
        l.from_date,
        l.to_date,
        l.total_days,
        l.reason,
        l.status,
        l.manager_comment,
        l.applied_at,
        l.reviewed_at,
        m.full_name as manager_name
      FROM leaves l
      LEFT JOIN users m ON l.manager_id = m.id
      LEFT JOIN leave_types lt ON l.leave_type_id = lt.id
      WHERE l.employee_id = $1
      ORDER BY l.applied_at DESC
    `;

    const result = await db.query(query, [userId]);

    return res.status(200).json({
      success: true,
      message: 'Leave history fetched successfully',
      data: {
        count: result.rows.length,
        leaves: result.rows.map(leave => ({
          id: leave.id,
          leaveTypeId: leave.leave_type_id,
          leaveTypeName: leave.leave_type_name,
          fromDate: leave.from_date,
          toDate: leave.to_date,
          totalDays: leave.total_days,
          reason: leave.reason,
          status: leave.status,
          managerComment: leave.manager_comment,
          managerName: leave.manager_name,
          appliedAt: leave.applied_at,
          reviewedAt: leave.reviewed_at
        }))
      }
    });

  } catch (error) {
    console.error('Get Leave History Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch leave history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// GET LEAVE BY ID
const getLeaveById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const query = `
      SELECT 
        l.id,
        lt.name as leave_type_name,
        lt.id as leave_type_id,
        l.from_date,
        l.to_date,
        l.total_days,
        l.reason,
        l.status,
        l.manager_comment,
        l.applied_at,
        l.reviewed_at,
        m.full_name as manager_name,
        m.email as manager_email
      FROM leaves l
      LEFT JOIN users m ON l.manager_id = m.id
      LEFT JOIN leave_types lt ON l.leave_type_id = lt.id
      WHERE l.id = $1 AND l.employee_id = $2
    `;

    const result = await db.query(query, [id, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Leave not found'
      });
    }

    const leave = result.rows[0];

    return res.status(200).json({
      success: true,
      message: 'Leave details fetched successfully',
      data: {
        id: leave.id,
        leaveTypeId: leave.leave_type_id,
        leaveTypeName: leave.leave_type_name,
        fromDate: leave.from_date,
        toDate: leave.to_date,
        totalDays: leave.total_days,
        reason: leave.reason,
        status: leave.status,
        managerComment: leave.manager_comment,
        manager: {
          name: leave.manager_name,
          email: leave.manager_email
        },
        appliedAt: leave.applied_at,
        reviewedAt: leave.reviewed_at
      }
    });

  } catch (error) {
    console.error('Get Leave By ID Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch leave details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// GET DASHBOARD STATS
const getDashboard = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get leave balance (dynamic)
    const balanceQuery = `
      SELECT 
        lt.id as leave_type_id,
        lt.name as leave_type_name,
        lb.balance,
        lb.used,
        (lb.balance - lb.used) as remaining,
        lt.default_days as total
      FROM leave_balances lb
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      WHERE lb.user_id = $1 AND lt.is_active = true
      ORDER BY lt.name
    `;

    const balanceResult = await db.query(balanceQuery, [userId]);
    
    const leaveBalances = balanceResult.rows.map(leave => ({
      leaveTypeId: leave.leave_type_id,
      leaveTypeName: leave.leave_type_name,
      balance: leave.balance,
      used: leave.used,
      remaining: leave.remaining,
      total: leave.total
    }));

    const totalRemaining = balanceResult.rows.reduce((sum, leave) => sum + leave.remaining, 0);

    // Get leave statistics
    const statsQuery = `
      SELECT 
        COUNT(*) FILTER (WHERE status = 'pending') as pending_count,
        COUNT(*) FILTER (WHERE status = 'approved') as approved_count,
        COUNT(*) FILTER (WHERE status = 'rejected') as rejected_count,
        COUNT(*) as total_applications
      FROM leaves
      WHERE employee_id = $1
    `;

    const statsResult = await db.query(statsQuery, [userId]);
    const stats = statsResult.rows[0];

    // Get recent leaves with leave type names
    const recentQuery = `
      SELECT 
        l.id,
        lt.name as leave_type_name,
        lt.id as leave_type_id,
        l.from_date,
        l.to_date,
        l.total_days,
        l.status,
        l.applied_at
      FROM leaves l
      LEFT JOIN leave_types lt ON l.leave_type_id = lt.id
      WHERE l.employee_id = $1
      ORDER BY l.applied_at DESC
      LIMIT 5
    `;

    const recentResult = await db.query(recentQuery, [userId]);

    return res.status(200).json({
      success: true,
      message: 'Dashboard data fetched successfully',
      data: {
        leaveBalances,
        totalRemaining,
        statistics: {
          pending: parseInt(stats.pending_count),
          approved: parseInt(stats.approved_count),
          rejected: parseInt(stats.rejected_count),
          total: parseInt(stats.total_applications)
        },
        recentLeaves: recentResult.rows.map(leave => ({
          id: leave.id,
          leaveTypeId: leave.leave_type_id,
          leaveTypeName: leave.leave_type_name,
          fromDate: leave.from_date,
          toDate: leave.to_date,
          totalDays: leave.total_days,
          status: leave.status,
          appliedAt: leave.applied_at
        }))
      }
    });

  } catch (error) {
    console.error('Get Dashboard Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// GET EMPLOYEE PROFILE
const getProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT 
        u.id,
        u.full_name,
        u.email,
        u.phone_number,
        u.date_of_birth,
        u.work_role,
        u.address,
        u.emergency_contact_name,
        u.emergency_contact_number,
        u.date_of_joining,
        u.role,
        u.is_active,
        m.full_name as manager_name
      FROM users u
      LEFT JOIN users m ON u.manager_id = m.id
      WHERE u.id = $1
    `;

    const result = await db.query(query, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      success: true,
      message: 'Profile fetched successfully',
      data: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phoneNumber: user.phone_number,
        dateOfBirth: user.date_of_birth,
        workRole: user.work_role,
        address: user.address,
        emergencyContactName: user.emergency_contact_name,
        emergencyContactNumber: user.emergency_contact_number,
        dateOfJoining: user.date_of_joining,
        role: user.role,
        isActive: user.is_active,
        managerName: user.manager_name
      }
    });

  } catch (error) {
    console.error('Get Profile Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// UPDATE EMPLOYEE PROFILE
const updateProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    console.log('Request body:', req.body);
    console.log('User ID:', userId);

    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Request body is empty. Please send profile data.'
      });
    }

    const {
      fullName,
      phoneNumber,
      dateOfBirth,
      workRole,
      address,
      emergencyContactName,
      emergencyContactNumber
    } = req.body;

    if (!fullName) {
      return res.status(400).json({
        success: false,
        message: 'Full name is required'
      });
    }

    const updateQuery = `
      UPDATE users
      SET 
        full_name = $1,
        phone_number = $2,
        date_of_birth = $3,
        work_role = $4,
        address = $5,
        emergency_contact_name = $6,
        emergency_contact_number = $7,
        updated_at = NOW()
      WHERE id = $8
      RETURNING 
        id,
        full_name,
        email,
        phone_number,
        date_of_birth,
        work_role,
        address,
        emergency_contact_name,
        emergency_contact_number,
        date_of_joining,
        role,
        is_active
    `;

    const result = await db.query(updateQuery, [
      fullName,
      phoneNumber || null,
      dateOfBirth || null,
      workRole || null,
      address || null,
      emergencyContactName || null,
      emergencyContactNumber || null,
      userId
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phoneNumber: user.phone_number,
        dateOfBirth: user.date_of_birth,
        workRole: user.work_role,
        address: user.address,
        emergencyContactName: user.emergency_contact_name,
        emergencyContactNumber: user.emergency_contact_number,
        dateOfJoining: user.date_of_joining,
        role: user.role,
        isActive: user.is_active
      }
    });

  } catch (error) {
    console.error('Update Profile Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};


// GET LEAVE TYPES
const getLeaveTypes = async (req, res) => {
  try {
    const companyId = req.user.companyId;
    const userId = req.user.userId;

    const query = `
      SELECT 
        lt.id,
        lt.name,
        lt.default_days,
        COALESCE(lb.balance, lt.default_days) as balance,
        COALESCE(lb.used, 0) as used,
        COALESCE(lb.balance - lb.used, lt.default_days) as available
      FROM leave_types lt
      LEFT JOIN leave_balances lb ON lt.id = lb.leave_type_id AND lb.user_id = $1
      WHERE lt.company_id = $2 AND lt.is_active = true
      ORDER BY lt.name
    `;

    const result = await db.query(query, [userId, companyId]);

    return res.status(200).json({
      success: true,
      message: 'Leave types fetched successfully',
      data: {
        leaveTypes: result.rows.map(type => ({
          id: type.id,
          name: type.name,
          defaultDays: type.default_days,
          balance: type.balance,
          used: type.used,
          available: type.available
        }))
      }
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
  getLeaveBalance,
  applyLeave,
  getLeaveHistory,
  getLeaveById,
  getDashboard,
  getProfile,
  updateProfile,
  getLeaveTypes
};
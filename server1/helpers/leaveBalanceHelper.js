const db = require('../config/db');

//Initialize leave balances for a new user based on company's leave types
const initializeUserLeaveBalances = async (userId, companyId, client = null) => {
    const dbClient = client || db;
    try {
        // Get all active leave types for the company
        const leaveTypesQuery = `
            select id, default_days
            from leave_types
            where company_id = $1 and is_active = true
        `;

        const leaveTypesResult = await dbClient.query(leaveTypesQuery, [companyId]);

        //Insert leave balance for each leave type
        for (const leaveType of leaveTypesResult.rows) {
            const insertBalanceQuery = `
                INSERT INTO leave_balances (user_id, leave_type_id, balance, used)
                VALUES ($1, $2, $3, 0)
                ON CONFLICT (user_id, leave_type_id) DO NOTHING
            `;

            await dbClient.query(insertBalanceQuery, [
                userId,
                leaveType.id,
                leaveType.default_days
            ]);
        }
        console.log(`Leave balances initialized for user ${userId}`);
    } catch (error) {
        console.error('Error initializing leave balances:', error);
        throw error;
    }
};

//Get user's leave balances with leave type details
const getUserLeaveBalances = async (userId) => {
    try {
        const query = `
            select 
                lb.id,
                lb.balance,
                lb.used,
                (lb.balance - lb.used) as available,
                lt.id as leave_type_id,
                lt.name as leave_type_name,
                lt.default_days
            from leave_balances lb
            join leave_types lt on lb.leave_type_id = lt.id
            where lb.user_id = $1 and lt.is_active = true
            order by lt.name
        `;

        const result = await db.query(query, [userId]);
        return result.rows;
    } catch (error) {
        console.error('Error fetching leave balances:', error);
        throw error;
    }
};

//Update leave balance after leave approval/rejection
const updateLeaveBalance = async (userId, leaveTypeId, days, client = null) => {
  const dbClient = client || db;

  try {
    const query = `
      UPDATE leave_balances
      SET used = used + $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $2 AND leave_type_id = $3
      RETURNING balance, used, (balance - used) as available
    `;

    const result = await dbClient.query(query, [days, userId, leaveTypeId]);

    if (result.rows.length === 0) {
      throw new Error('Leave balance not found');
    }

    const balance = result.rows[0];

    // Check if available balance is negative
    if (balance.available < 0) {
      throw new Error('Insufficient leave balance');
    }

    return balance;
  } catch (error) {
    console.error('Error updating leave balance:', error);
    throw error;
  }
};

//Check if user has sufficient leave balance
const checkLeaveBalance = async (userId, leaveTypeId, days) => {
    try {
        const query = `
            SELECT (balance - used) as available
            FROM leave_balances
            WHERE user_id = $1 AND leave_type_id = $2
        `;

        const result = await db.query(query, [userId, leaveTypeId]);

        if (result.rows.length === 0) {
        return false;
        }

        return result.rows[0].available >= days;
    } catch (error) {
        console.error('Error checking leave balance:', error);
        throw error;
    }
};

module.exports = {
  initializeUserLeaveBalances,
  getUserLeaveBalances,
  updateLeaveBalance,
  checkLeaveBalance
};
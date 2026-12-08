const db = require('../config/db');
const { sendLeaveApprovedToEmployee } = require('../helpers/emailService');
const { sendLeaveRejectedToEmployee } = require('../helpers/emailService');

//Get pending leaves
const getPendingLeaves = async (req, res) => {
    try {
        const managerId = req.user.userId;

        const query = `
            SELECT 
                l.id,
                l.leave_type_id,
                l.from_date,
                l.to_date,
                l.total_days,
                l.reason,
                l.status,
                l.applied_at,
                e.id as employee_id,
                e.full_name as employee_name,
                e.email as employee_email,
                lt.name as leave_type_name
            FROM leaves l
            JOIN users e ON l.employee_id = e.id
            JOIN leave_types lt ON l.leave_type_id = lt.id
            WHERE l.manager_id = $1 AND l.status = 'pending'
            ORDER BY l.applied_at ASC
        `;

        const result = await db.query(query, [managerId]);

        // For each leave request, fetch employee's current leave balances
        const leavesWithBalances = await Promise.all(
            result.rows.map(async (leave) => {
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

                const balanceResult = await db.query(balanceQuery, [leave.employee_id]);

                return {
                    id: leave.id,
                    leaveTypeId: leave.leave_type_id,
                    leaveTypeName: leave.leave_type_name,
                    fromDate: leave.from_date,
                    toDate: leave.to_date,
                    totalDays: leave.total_days,
                    reason: leave.reason,
                    status: leave.status,
                    appliedAt: leave.applied_at,
                    employee: {
                        id: leave.employee_id,
                        name: leave.employee_name,
                        email: leave.employee_email,
                        leaveBalances: balanceResult.rows // Dynamic array of all leave types
                    }
                };
            })
        );

        return res.status(200).json({
            success: true,
            message: 'Pending leaves fetched successfully',
            data: {
                count: leavesWithBalances.length,
                leaves: leavesWithBalances
            }
        });
    } catch (error) {
        console.error('Get Pending Leaves Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch pending leaves',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

//Approve Leave
const approveLeave = async (req, res) => {
    const client = await db.pool.connect();

    try {
        const { id } = req.params;
        const { comment } = req.body;
        const managerId = req.user.userId;

        //Start transaction
        await client.query('BEGIN');

        //Get leave details and verify manager
        const leaveQuery = `
            SELECT 
                l.id,
                l.employee_id,
                l.manager_id,
                l.leave_type_id,
                l.total_days,
                l.status,
                lt.name as leave_type_name
            FROM leaves l
            JOIN leave_types lt ON l.leave_type_id = lt.id
            WHERE l.id = $1
        `;

        const leaveResult = await client.query(leaveQuery, [id]);

        if (leaveResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                message: 'Leave not found'
            });
        }

        const leave = leaveResult.rows[0];

        //Verify this manager owns this leave request
        if (leave.manager_id !== managerId) {
            await client.query('ROLLBACK');
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to approve this leave'
            });
        }

        //Check if already processed
        if (leave.status !== 'pending') {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `Leave already ${leave.status}`
            });
        }

        //Get current leave balance for this specific leave type
        const balanceQuery = `
            SELECT 
                lb.balance,
                lb.used,
                (lb.balance - lb.used) as available
            FROM leave_balances lb
            WHERE lb.user_id = $1 AND lb.leave_type_id = $2
            FOR UPDATE
        `;

        const balanceResult = await client.query(balanceQuery, [
            leave.employee_id,
            leave.leave_type_id
        ]);

        if (balanceResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                success: false,
                message: 'Leave balance not found for this leave type'
            });
        }

        const balance = balanceResult.rows[0];
        const availableBalance = balance.available;

        //Check if enough balance available
        if (leave.total_days > availableBalance) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `Insufficient ${leave.leave_type_name} balance. Available: ${availableBalance} days, Required: ${leave.total_days} days`
            });
        }

        //Update leave status
        const updateLeaveQuery = `
            UPDATE leaves
            SET status = 'approved',
                manager_comment = $1,
                reviewed_at = CURRENT_TIMESTAMP
            WHERE id = $2
            RETURNING id, status, reviewed_at
        `;

        await client.query(updateLeaveQuery, [comment || null, id]);

        //Deduct from leave balance
        const updateBalanceQuery = `
            UPDATE leave_balances
            SET used = used + $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE user_id = $2 AND leave_type_id = $3
            RETURNING balance, used, (balance - used) as available
        `;

        const updatedBalanceResult = await client.query(updateBalanceQuery, [
            leave.total_days,
            leave.employee_id,
            leave.leave_type_id
        ]);

        const updatedBalance = updatedBalanceResult.rows[0];

        // Commit transaction
        await client.query('COMMIT');

        // Fetch all leave balances for response
        const allBalancesQuery = `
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

        const allBalancesResult = await db.query(allBalancesQuery, [leave.employee_id]);

        const employeeQuery = `select full_name, email from users where id = $1`;
        const employeeResult = await db.query(employeeQuery, [leave.employee_id]);

        const managerQuery = `select full_name from users where id = $1`;
        const managerResult = await db.query(managerQuery, [managerId]);

        const leaveDatesQuery = `select from_date, to_date from leaves where id = $1`;
        const leaveDatesResult = await db.query(leaveDatesQuery, [id]);

        if (employeeResult.rows.length > 0) {
            const employee = employeeResult.rows[0];
            const manager = managerResult.rows[0];
            const dates = leaveDatesResult.rows[0];

            sendLeaveApprovedToEmployee({
                employeeEmail: employee.email,
                employeeName: employee.full_name,
                managerName: manager.full_name,
                leaveTypeName: leave.leave_type_name,
                fromDate: dates.from_date,
                toDate: dates.toDate,
                totalDays: leave.total_days,
                comment: comment || null
            }).catch(err => console.error('Email error (approve leave):', err));
        }

        // Send response
        return res.status(200).json({
            success: true,
            message: 'Leave approved successfully',
            data: {
                leaveId: leave.id,
                status: 'approved',
                leaveTypeName: leave.leave_type_name,
                daysDeducted: leave.total_days,
                updatedBalance: {
                    leaveTypeId: leave.leave_type_id,
                    leaveTypeName: leave.leave_type_name,
                    balance: updatedBalance.balance,
                    used: updatedBalance.used,
                    available: updatedBalance.available
                },
                allBalances: allBalancesResult.rows // All leave type balances
            }
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Approve Leave Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to approve leave',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    } finally {
        client.release();
    }
};

//Reject Leave
const rejectLeave = async (req, res) => {
    try {
        const { id } = req.params;
        const { comment } = req.body;
        const managerId = req.user.userId;

        //Get leave details
        const leaveQuery = `
            SELECT 
                l.id, 
                l.manager_id, 
                l.status,
                lt.name as leave_type_name
            FROM leaves l
            JOIN leave_types lt ON l.leave_type_id = lt.id
            WHERE l.id = $1
        `;

        const leaveResult = await db.query(leaveQuery, [id]);

        if (leaveResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Leave not found'
            });
        }

        const leave = leaveResult.rows[0];

        //Verify manager
        if (leave.manager_id !== managerId) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to reject this leave'
            });
        }

        //Check if already processed
        if (leave.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Leave already ${leave.status}`
            });
        }

        //Update leave status
        const updateQuery = `
            UPDATE leaves
            SET status = 'rejected', 
                manager_comment = $1, 
                reviewed_at = CURRENT_TIMESTAMP
            WHERE id = $2
            RETURNING id, status, manager_comment, reviewed_at
        `;

        const result = await db.query(updateQuery, [comment || null, id]);
        const updatedLeave = result.rows[0];

        const fullLeaveQuery = `
        SELECT l.from_date, l.to_date, l.total_days,
                e.full_name as employee_name, e.email as employee_email,
                m.full_name as manager_name
        FROM leaves l
        JOIN users e ON l.employee_id = e.id
        JOIN users m ON l.manager_id = m.id
        WHERE l.id = $1
        `;
        const fullLeaveResult = await db.query(fullLeaveQuery, [id]);

        if (fullLeaveResult.rows.length > 0) {
            const data = fullLeaveResult.rows[0];

            sendLeaveRejectedToEmployee({
                employeeEmail: data.employee_email,
                employeeName: data.employee_name,
                managerName: data.manager_name,
                leaveTypeName: leave.leave_type_name,
                fromDate: data.from_date,
                toDate: data.to_date,
                totalDays: data.total_days,
                comment: comment || null
            }).catch(err => console.error('Email error (reject leave):', err));
        }

        return res.status(200).json({
            success: true,
            message: 'Leave rejected successfully',
            data: {
                leaveId: updatedLeave.id,
                status: updatedLeave.status,
                leaveTypeName: leave.leave_type_name,
                comment: updatedLeave.manager_comment,
                reviewedAt: updatedLeave.reviewed_at
            }
        });
    } catch (error) {
        console.error('Reject Leave Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to reject leave',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

//Get Team Members
const getTeamMembers = async (req, res) => {
    try {
        const managerId = req.user.userId;

        const query = `
            SELECT 
                u.id,
                u.email,
                u.full_name,
                u.is_active,
                u.created_at,
                COUNT(l.id) FILTER (WHERE l.status = 'pending') as pending_leaves,
                COUNT(l.id) FILTER (WHERE l.status = 'approved') as approved_leaves
            FROM users u
            LEFT JOIN leaves l ON u.id = l.employee_id
            WHERE u.manager_id = $1 AND u.is_active = true
            GROUP BY u.id, u.email, u.full_name, u.is_active, u.created_at
            ORDER BY u.full_name
        `;

        const result = await db.query(query, [managerId]);

        // For each team member, fetch their leave balances
        const teamWithBalances = await Promise.all(
            result.rows.map(async (member) => {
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

                const balanceResult = await db.query(balanceQuery, [member.id]);

                // Calculate total available balance
                const totalAvailable = balanceResult.rows.reduce(
                    (sum, lb) => sum + lb.available,
                    0
                );

                return {
                    id: member.id,
                    email: member.email,
                    fullName: member.full_name,
                    isActive: member.is_active,
                    leaveBalances: balanceResult.rows, // Array of all leave types
                    totalAvailable: totalAvailable,
                    leaveStats: {
                        pending: parseInt(member.pending_leaves),
                        approved: parseInt(member.approved_leaves)
                    },
                    joinedAt: member.created_at
                };
            })
        );

        return res.status(200).json({
            success: true,
            message: 'Team members fetched successfully',
            data: {
                count: teamWithBalances.length,
                team: teamWithBalances
            }
        });
    } catch (error) {
        console.error('Get Team Members Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch team members',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

//Get leave details by ID
const getLeaveById = async (req, res) => {
    try {
        const { id } = req.params;
        const managerId = req.user.userId;

        const query = `
            SELECT 
                l.id,
                l.leave_type_id,
                l.from_date,
                l.to_date,
                l.total_days,
                l.reason,
                l.status,
                l.manager_comment,
                l.applied_at,
                l.reviewed_at,
                e.id as employee_id,
                e.full_name as employee_name,
                e.email as employee_email,
                lt.name as leave_type_name
            FROM leaves l
            JOIN users e ON l.employee_id = e.id
            JOIN leave_types lt ON l.leave_type_id = lt.id
            WHERE l.id = $1 AND l.manager_id = $2
        `;

        const result = await db.query(query, [id, managerId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Leave not found'
            });
        }

        const leave = result.rows[0];

        // Fetch employee's current leave balances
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

        const balanceResult = await db.query(balanceQuery, [leave.employee_id]);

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
                appliedAt: leave.applied_at,
                reviewedAt: leave.reviewed_at,
                employee: {
                    id: leave.employee_id,
                    name: leave.employee_name,
                    email: leave.employee_email,
                    leaveBalances: balanceResult.rows // Dynamic array
                }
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

//Get Employee Profile
const getProfile = async (req, res) => {
    try {
        const userId = req.user.userId;

        const query = `
            SELECT 
                u.id,
                u.full_name,
                u.email,
                u.role,
                u.is_active,
                u.phone_number,
                u.date_of_birth,
                u.work_role,
                u.address,
                u.emergency_contact_name,
                u.emergency_contact_number,
                u.date_of_joining,
                m.full_name as manager_name
            FROM users u
            LEFT JOIN users m ON u.manager_id = m.id
            WHERE u.id = $1
        `;

        const result = await db.query(query, [userId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found!'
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

//Update Employee Profile
const updateProfile = async (req, res) => {
    try {
        const userId = req.user.userId;
        const {
            fullName,
            phoneNumber,
            dateOfBirth,
            workRole,
            address,
            emergencyContactName,
            emergencyContactNumber
        } = req.body;

        //Validate required field
        if (!fullName) {
            return res.status(400).json({
                success: false,
                message: 'Full Name is required!'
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
                message: 'User not found!'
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

module.exports = {
    getPendingLeaves,
    approveLeave,
    rejectLeave,
    getTeamMembers,
    getLeaveById,
    getProfile,
    updateProfile
};
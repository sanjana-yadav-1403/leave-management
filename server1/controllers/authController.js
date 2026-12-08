const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

//Register Super Admin

const registerSuperAdmin = async (req, res) => {
    try{
        const {email, password, fullName} = req.body;

        //Step1: validation
        if(!email || !password || !fullName){
            return res.status(400).json({
                success: false,
                message: 'All fields are required',
            });
        }

        //Step2: check if super admin already exists
        const existingAdmin = await db.query(`select id from users where role = 'super_admin' `);

        if(existingAdmin.rows.length > 0){
            return res.status(400).json({
                success: false,
                message: 'Super admin already exists'
            });
        }

        //Step3: Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        //Step4: Insert into database
        const insertQuery = `
            insert into users (email, password, full_name, role, is_active)
            values ($1, $2, $3, 'super_admin', true)
            returning id, email, full_name, role, created_at
        `;

        const result = await db.query(insertQuery, [
            email.toLowerCase(),
            hashedPassword,
            fullName
        ]);

        const user = result.rows[0];

        //Step5: Generate JWT token
        const token = jwt.sign(
            {
                userId: user.id,
                email: user.email,
                role: user.role,
                companyId: null,
                managerId: null,
            },
            process.env.JWT_SECRET,
            {expiresIn: process.env.JWT_EXPIRE || '7d'}
        );

        //Step6: Send response
        return res.status(201).json({
            sucess: true,
            message: 'Super admin created successfully',
            data: {
                token: token,
                user: {
                    id: user.id,
                    email: user.email,
                    fullName: user.full_name,
                    role: user.role,
                    createdAt: user.created_at
                }
            }
        });
    }
    catch (error){
        console.error('Register Super Admin Error:', error);

        // Check for duplicate email error
        if (error.code === '23505') {
        return res.status(400).json({
            success: false,
            message: 'Email already exists'
        });
        }

        return res.status(500).json({
        success: false,
        message: 'Failed to create Super Admin',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }   
}

//Login

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Step1: Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // Step2: Find user by email
        const userQuery = `
            SELECT u.*, c.name as company_name 
            FROM users u
            LEFT JOIN companies c ON u.company_id = c.id
            WHERE u.email = $1
        `;

        const result = await db.query(userQuery, [email.toLowerCase()]);

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const user = result.rows[0];

        if (!user.is_active) {
            return res.status(401).json({
                success: false,
                message: 'This user is deactivated'
            });
        }

        // Step3: Compare password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Check if 2FA is enabled
        if (user.two_factor_enabled) {
            return res.status(200).json({
                success: true,
                message: '2FA verification required',
                data: {
                    require2FA: true,
                    email: user.email
                }
            });
        }

        // Step4: Generate JWT Token (only if 2FA not enabled)
        const token = jwt.sign(
            {
                userId: user.id,
                email: user.email,
                role: user.role,
                companyId: user.company_id,
                managerId: user.manager_id
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '7d' }
        );

        delete user.password;

        return res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                token: token,
                user: {
                    id: user.id,
                    email: user.email,
                    fullName: user.full_name,
                    role: user.role,
                    companyId: user.company_id,
                    companyName: user.company_name,
                    managerId: user.manager_id
                }
            }
        });
    } catch (error) {
        console.error('Login Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Login failed',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

//Get current user profile

const getMe = async (req,res) => {
    try {
        const userId = req.user.userId;

        const query = `
            select u.id, u.email, u.full_name, u.role, u.company_id, u.manager_id,
            c.name as company_name
            m.full_name as manager_name
            from users u
            left join companies c on u.company_id = c.id
            left join users m on u.manager_id = m.id
            where u.id = $1 and u.is_active = true
        `;

        const result = await db.query(query, [userId]);
        if(result.rows.length === 0){
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = result.rows[0];

        return res.status(200).json({
            success: true,
            message: 'User profile fetched successfully',
            data: {
                id: user.id,
                email: user.email,
                fullName: user.full_name,
                role: user.role,
                companyId: user.company_id,
                companyName: user.company_name,
                managerId: user.manager_id,
                managerName: user.manager_name
            }
        });
    }
    catch (error) {
        console.error('Get Me Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch user profile',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

module.exports = {
    registerSuperAdmin,
    login,
    getMe
}
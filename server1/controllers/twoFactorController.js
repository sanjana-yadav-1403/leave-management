const db = require('../config/db');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const crypto = require('crypto');

// Generate backup codes
const generateBackupCodes = () => {
    const codes = [];
    for (let i = 0; i < 10; i++) {
        codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
};

// Enable 2FA - Step 1: Generate Secret
const enable2FASetup = async (req, res) => {
    try {
        const userId = req.user.userId;

        // Check if 2FA is already enabled
        const userCheck = await db.query(
            'SELECT two_factor_enabled FROM users WHERE id = $1',
            [userId]
        );

        if (userCheck.rows[0]?.two_factor_enabled) {
            return res.status(400).json({
                success: false,
                message: '2FA is already enabled'
            });
        }

        // Generate secret
        const secret = speakeasy.generateSecret({
            name: `LeaveManagement (${req.user.email})`,
            issuer: 'LeaveManagement'
        });

        // Generate QR code
        const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

        // Store secret temporarily (not yet enabled)
        await db.query(
            'UPDATE users SET two_factor_secret = $1 WHERE id = $2',
            [secret.base32, userId]
        );

        return res.status(200).json({
            success: true,
            message: 'Scan QR code with your authenticator app',
            data: {
                qrCode: qrCodeUrl,
                secret: secret.base32, // Show this as manual entry option
                manualEntryKey: secret.base32
            }
        });
    } catch (error) {
        console.error('Enable 2FA Setup Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to setup 2FA',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Enable 2FA - Step 2: Verify and Activate
const verify2FASetup = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Verification code is required'
            });
        }

        // Get user's secret
        const userResult = await db.query(
            'SELECT two_factor_secret, two_factor_enabled FROM users WHERE id = $1',
            [userId]
        );

        const user = userResult.rows[0];

        if (!user?.two_factor_secret) {
            return res.status(400).json({
                success: false,
                message: 'Please setup 2FA first'
            });
        }

        if (user.two_factor_enabled) {
            return res.status(400).json({
                success: false,
                message: '2FA is already enabled'
            });
        }

        // Verify the token
        const verified = speakeasy.totp.verify({
            secret: user.two_factor_secret,
            encoding: 'base32',
            token: token,
            window: 2 // Allow 2 time steps before/after for clock drift
        });

        if (!verified) {
            return res.status(400).json({
                success: false,
                message: 'Invalid verification code'
            });
        }

        // Generate backup codes
        const backupCodes = generateBackupCodes();

        // Enable 2FA
        await db.query(
            'UPDATE users SET two_factor_enabled = true, two_factor_backup_codes = $1 WHERE id = $2',
            [backupCodes, userId]
        );

        return res.status(200).json({
            success: true,
            message: '2FA enabled successfully',
            data: {
                backupCodes: backupCodes // Save these securely!
            }
        });
    } catch (error) {
        console.error('Verify 2FA Setup Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to verify 2FA',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Disable 2FA
const disable2FA = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({
                success: false,
                message: 'Password is required to disable 2FA'
            });
        }

        // Verify password
        const bcrypt = require('bcryptjs');
        const userResult = await db.query(
            'SELECT password, two_factor_enabled FROM users WHERE id = $1',
            [userId]
        );

        const user = userResult.rows[0];

        if (!user?.two_factor_enabled) {
            return res.status(400).json({
                success: false,
                message: '2FA is not enabled'
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid password'
            });
        }

        // Disable 2FA
        await db.query(
            'UPDATE users SET two_factor_enabled = false, two_factor_secret = NULL, two_factor_backup_codes = NULL WHERE id = $1',
            [userId]
        );

        return res.status(200).json({
            success: true,
            message: '2FA disabled successfully'
        });
    } catch (error) {
        console.error('Disable 2FA Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to disable 2FA',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Verify 2FA code during login
const verify2FACode = async (req, res) => {
    try {
        const { email, password, token, useBackupCode } = req.body;

        if (!email || !password || !token) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Get user
        const bcrypt = require('bcryptjs');
        const jwt = require('jsonwebtoken');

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
                message: 'Invalid credentials'
            });
        }

        const user = result.rows[0];

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if user is active
        if (!user.is_active) {
            return res.status(401).json({
                success: false,
                message: 'This user is deactivated'
            });
        }

        // Check if 2FA is enabled
        if (!user.two_factor_enabled) {
            return res.status(400).json({
                success: false,
                message: '2FA is not enabled for this account'
            });
        }

        let verified = false;

        if (useBackupCode) {
            // Verify backup code
            if (user.two_factor_backup_codes && user.two_factor_backup_codes.includes(token)) {
                verified = true;

                // Remove used backup code
                const updatedCodes = user.two_factor_backup_codes.filter(code => code !== token);
                await db.query(
                    'UPDATE users SET two_factor_backup_codes = $1 WHERE id = $2',
                    [updatedCodes, user.id]
                );
            }
        } else {
            // Verify TOTP token
            verified = speakeasy.totp.verify({
                secret: user.two_factor_secret,
                encoding: 'base32',
                token: token,
                window: 2
            });
        }

        // Log attempt
        await db.query(
            'INSERT INTO two_factor_attempts (user_id, ip_address, success) VALUES ($1, $2, $3)',
            [user.id, req.ip, verified]
        );

        if (!verified) {
            return res.status(401).json({
                success: false,
                message: 'Invalid verification code'
            });
        }

        // Generate JWT token
        const jwtToken = jwt.sign(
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
        delete user.two_factor_secret;
        delete user.two_factor_backup_codes;

        return res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                token: jwtToken,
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
        console.error('Verify 2FA Code Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Verification failed',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Get 2FA status
const get2FAStatus = async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await db.query(
            'SELECT two_factor_enabled, two_factor_backup_codes FROM users WHERE id = $1',
            [userId]
        );

        const user = result.rows[0];

        return res.status(200).json({
            success: true,
            data: {
                enabled: user.two_factor_enabled || false,
                backupCodesRemaining: user.two_factor_backup_codes?.length || 0
            }
        });
    } catch (error) {
        console.error('Get 2FA Status Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to get 2FA status'
        });
    }
};

module.exports = {
    enable2FASetup,
    verify2FASetup,
    disable2FA,
    verify2FACode,
    get2FAStatus
};
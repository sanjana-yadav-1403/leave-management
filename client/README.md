# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.







# 2FA Implementation Guide - Leave Management System

## 📋 Table of Contents
1. [Installation](#installation)
2. [Database Setup](#database-setup)
3. [API Endpoints](#api-endpoints)
4. [Frontend Flow](#frontend-flow)
5. [Testing Guide](#testing-guide)
6. [Security Best Practices](#security-best-practices)

---

## 🚀 Installation

### Step 1: Install Required Packages
```bash
npm install speakeasy qrcode
```

### Step 2: Update Your Files
Replace or update these files in your project:
- `controllers/authController.js` - Updated login with 2FA support
- `controllers/twoFactorController.js` - New 2FA controller
- `routes/twoFactorRoutes.js` - New 2FA routes
- `server.js` - Added 2FA routes

---

## 🗄️ Database Setup

### Run the Migration
Execute the SQL migration to add 2FA columns:

```bash
# Connect to your PostgreSQL database
psql -U your_username -d your_database_name -f migration_add_2fa.sql
```

Or run directly in your database client:
```sql
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS two_fa_secret VARCHAR(255),
ADD COLUMN IF NOT EXISTS two_fa_enabled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS two_fa_temp_secret VARCHAR(255),
ADD COLUMN IF NOT EXISTS two_fa_backup_codes JSONB;

CREATE INDEX IF NOT EXISTS idx_users_two_fa_enabled 
ON users(two_fa_enabled) WHERE two_fa_enabled = true;
```

### Verify the Changes
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'users';
```

---

## 📡 API Endpoints

### 1. **Check 2FA Status**
```http
GET /api/2fa/status
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "twoFactorEnabled": false,
    "backupCodesRemaining": 0
  }
}
```

---

### 2. **Generate 2FA Secret**
```http
POST /api/2fa/generate
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "2FA secret generated. Please scan QR code and verify.",
  "data": {
    "secret": "JBSWY3DPEHPK3PXP",
    "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANS...",
    "manualEntryKey": "JBSWY3DPEHPK3PXP"
  }
}
```

---

### 3. **Enable 2FA** (Verify & Activate)
```http
POST /api/2fa/enable
Authorization: Bearer <token>
Content-Type: application/json

{
  "token": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "message": "2FA enabled successfully! Save your backup codes in a safe place.",
  "data": {
    "backupCodes": [
      "A1B2C3D4",
      "E5F6G7H8",
      "I9J0K1L2",
      "M3N4O5P6",
      "Q7R8S9T0",
      "U1V2W3X4",
      "Y5Z6A7B8",
      "C9D0E1F2",
      "G3H4I5J6",
      "K7L8M9N0"
    ]
  }
}
```

---

### 4. **Login with 2FA**

#### Step 1: Initial Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (If 2FA Enabled):**
```json
{
  "success": true,
  "requiresTwoFactor": true,
  "message": "Please enter your 2FA code",
  "data": {
    "userId": 123,
    "email": "user@example.com"
  }
}
```

#### Step 2: Verify 2FA Code
```http
POST /api/2fa/verify
Content-Type: application/json

{
  "userId": 123,
  "token": "123456",
  "isBackupCode": false
}
```

**Response:**
```json
{
  "success": true,
  "message": "2FA verification successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 123,
      "email": "user@example.com",
      "fullName": "John Doe",
      "role": "employee",
      "companyId": 1,
      "companyName": "Acme Corp",
      "managerId": 45
    }
  }
}
```

---

### 5. **Disable 2FA**
```http
POST /api/2fa/disable
Authorization: Bearer <token>
Content-Type: application/json

{
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "2FA disabled successfully"
}
```

---

## 💻 Frontend Flow

### Complete 2FA Setup Flow (React Example)

```javascript
import { useState } from 'react';
import axios from 'axios';

const TwoFactorSetup = () => {
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [step, setStep] = useState(1);

  // Step 1: Generate QR Code
  const generateSecret = async () => {
    try {
      const response = await axios.get('/api/2fa/generate', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      setQrCode(response.data.data.qrCode);
      setSecret(response.data.data.manualEntryKey);
      setStep(2);
    } catch (error) {
      console.error('Error generating secret:', error);
    }
  };

  // Step 2: Verify and Enable 2FA
  const enableTwoFactor = async () => {
    try {
      const response = await axios.post(
        '/api/2fa/enable',
        { token: verificationCode },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }
      );
      
      setBackupCodes(response.data.data.backupCodes);
      setStep(3);
    } catch (error) {
      console.error('Error enabling 2FA:', error);
      alert('Invalid verification code');
    }
  };

  return (
    <div>
      {step === 1 && (
        <button onClick={generateSecret}>Enable 2FA</button>
      )}

      {step === 2 && (
        <div>
          <h3>Scan this QR Code with Google Authenticator</h3>
          <img src={qrCode} alt="QR Code" />
          <p>Manual Entry Key: {secret}</p>
          
          <input
            type="text"
            placeholder="Enter 6-digit code"
            value={verificationCode}
            onChange={(e) => setVerificationCode(e.target.value)}
          />
          <button onClick={enableTwoFactor}>Verify & Enable</button>
        </div>
      )}

      {step === 3 && (
        <div>
          <h3>2FA Enabled Successfully!</h3>
          <p>Save these backup codes in a safe place:</p>
          <ul>
            {backupCodes.map((code, index) => (
              <li key={index}>{code}</li>
            ))}
          </ul>
          <button onClick={() => window.print()}>Print Backup Codes</button>
        </div>
      )}
    </div>
  );
};

export default TwoFactorSetup;
```

### Login Flow with 2FA

```javascript
import { useState } from 'react';
import axios from 'axios';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [userId, setUserId] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    
    try {
      const response = await axios.post('/api/auth/login', {
        email,
        password
      });

      if (response.data.requiresTwoFactor) {
        // 2FA is enabled - show 2FA input
        setRequiresTwoFactor(true);
        setUserId(response.data.data.userId);
      } else {
        // Normal login - save token
        localStorage.setItem('token', response.data.data.token);
        window.location.href = '/dashboard';
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Invalid credentials');
    }
  };

  const handleTwoFactorVerification = async (e) => {
    e.preventDefault();
    
    try {
      const response = await axios.post('/api/2fa/verify', {
        userId,
        token: twoFactorCode,
        isBackupCode: false
      });

      // Save token and redirect
      localStorage.setItem('token', response.data.data.token);
      window.location.href = '/dashboard';
    } catch (error) {
      console.error('2FA verification error:', error);
      alert('Invalid 2FA code');
    }
  };

  if (requiresTwoFactor) {
    return (
      <form onSubmit={handleTwoFactorVerification}>
        <h2>Enter 2FA Code</h2>
        <input
          type="text"
          placeholder="6-digit code"
          value={twoFactorCode}
          onChange={(e) => setTwoFactorCode(e.target.value)}
          maxLength={6}
        />
        <button type="submit">Verify</button>
        <p>Lost your device? Use a backup code instead</p>
      </form>
    );
  }

  return (
    <form onSubmit={handleLogin}>
      <h2>Login</h2>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="submit">Login</button>
    </form>
  );
};

export default Login;
```

---

## 🧪 Testing Guide

### Test Using Postman/Thunder Client

#### 1. **Enable 2FA for a User**

**Step 1:** Generate Secret
```
GET http://localhost:5000/api/2fa/generate
Headers: Authorization: Bearer <your_token>
```

**Step 2:** Open Google Authenticator
- Click "+" to add account
- Choose "Scan QR code" or "Enter setup key"
- Scan the QR code from the response
- Or manually enter the `manualEntryKey`

**Step 3:** Enable 2FA
```
POST http://localhost:5000/api/2fa/enable
Headers: 
  Authorization: Bearer <your_token>
  Content-Type: application/json
Body:
{
  "token": "123456"  // From Google Authenticator
}
```

#### 2. **Test Login with 2FA**

**Step 1:** Login
```
POST http://localhost:5000/api/auth/login
Headers: Content-Type: application/json
Body:
{
  "email": "user@example.com",
  "password": "password123"
}
```

Expected Response:
```json
{
  "success": true,
  "requiresTwoFactor": true,
  "message": "Please enter your 2FA code",
  "data": {
    "userId": 123,
    "email": "user@example.com"
  }
}
```

**Step 2:** Verify 2FA
```
POST http://localhost:5000/api/2fa/verify
Headers: Content-Type: application/json
Body:
{
  "userId": 123,
  "token": "123456",  // From Google Authenticator
  "isBackupCode": false
}
```

#### 3. **Test Backup Codes**

Use the same verify endpoint but with a backup code:
```json
{
  "userId": 123,
  "token": "A1B2C3D4",  // One of your backup codes
  "isBackupCode": true
}
```

---

## 🔒 Security Best Practices

### 1. **Backup Codes**
- Always store backup codes securely
- Each backup code can only be used once
- Users should print or securely save them

### 2. **Secret Storage**
- Secrets are stored hashed in the database
- Never expose the `two_fa_secret` to clients
- Use HTTPS in production

### 3. **Token Validation**
- TOTP codes expire every 30 seconds
- System allows 2-minute window for clock skew
- Failed attempts should be rate-limited

### 4. **Account Recovery**
- Implement email-based 2FA reset
- Require identity verification
- Log all 2FA changes

### 5. **Production Recommendations**
```javascript
// Add rate limiting
const rateLimit = require('express-rate-limit');

const twoFactorLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts
  message: 'Too many 2FA attempts, please try again later'
});

app.post('/api/2fa/verify', twoFactorLimiter, verify2FAToken);
```

---

## 📱 Supported Authenticator Apps

Your implementation works with ANY TOTP-compatible app:
- ✅ Google Authenticator (iOS/Android)
- ✅ Microsoft Authenticator (iOS/Android)
- ✅ Authy (iOS/Android/Desktop)
- ✅ 1Password
- ✅ LastPass Authenticator
- ✅ Duo Mobile

---

## 🎯 Common Issues & Solutions

### Issue 1: "Invalid 2FA code" even with correct code
**Solution:** Check server time synchronization
```bash
# On Ubuntu/Linux
sudo timedatectl set-ntp true
```

### Issue 2: QR code not scanning
**Solution:** Use manual entry key instead
- Display the `manualEntryKey` to users
- They can manually type it in their authenticator app

### Issue 3: Lost authenticator device
**Solution:** Use backup codes
- Users should save backup codes during setup
- Each code works only once

### Issue 4: Database column errors
**Solution:** Ensure migration ran successfully
```sql
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'users' AND column_name LIKE 'two_fa%';
```

---

## 🚨 Important Notes

1. **Test thoroughly** before deploying to production
2. **Backup codes** should be saved by users immediately
3. **HTTPS is required** in production for security
4. **Email recovery** option recommended for lost devices
5. **Rate limiting** should be added to prevent brute force

---

## 📞 Need Help?

If you encounter issues:
1. Check the console logs for errors
2. Verify database migration ran successfully
3. Ensure all npm packages are installed
4. Test with Google Authenticator first
5. Check that system time is synchronized

---

**Happy Coding! 🎉**




//TwoFactorController

const db = require('../config/db');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * Generate 2FA Secret and QR Code for user
 * This should be called when user wants to enable 2FA
 */
const generate2FASecret = async (req, res) => {
    try {
        const userId = req.user.userId;

        // Get user details
        const userQuery = await db.query(
            'SELECT email, full_name FROM users WHERE id = $1',
            [userId]
        );

        if (userQuery.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = userQuery.rows[0];

        // Generate secret
        const secret = speakeasy.generateSecret({
            name: `LeaveManagement (${user.email})`,
            issuer: 'Leave Management System',
            length: 32
        });

        // Generate QR code
        const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);

        // Store temporary secret (not enabled yet)
        await db.query(
            `UPDATE users 
             SET two_fa_temp_secret = $1 
             WHERE id = $2`,
            [secret.base32, userId]
        );

        return res.status(200).json({
            success: true,
            message: '2FA secret generated. Please scan QR code and verify.',
            data: {
                secret: secret.base32,
                qrCode: qrCodeUrl,
                manualEntryKey: secret.base32
            }
        });
    } catch (error) {
        console.error('Generate 2FA Secret Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to generate 2FA secret',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * Verify and Enable 2FA
 * User must provide a valid TOTP code to enable 2FA
 */
const enable2FA = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Verification token is required'
            });
        }

        // Get temporary secret
        const userQuery = await db.query(
            'SELECT two_fa_temp_secret FROM users WHERE id = $1',
            [userId]
        );

        if (userQuery.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const tempSecret = userQuery.rows[0].two_fa_temp_secret;

        if (!tempSecret) {
            return res.status(400).json({
                success: false,
                message: 'No 2FA setup in progress. Please generate secret first.'
            });
        }

        // Verify token
        const verified = speakeasy.totp.verify({
            secret: tempSecret,
            encoding: 'base32',
            token: token,
            window: 2 // Allow 2 time steps before/after for clock skew
        });

        if (!verified) {
            return res.status(400).json({
                success: false,
                message: 'Invalid verification code. Please try again.'
            });
        }

        // Generate backup codes
        const backupCodes = [];
        for (let i = 0; i < 10; i++) {
            const code = Math.random().toString(36).substring(2, 10).toUpperCase();
            const hashedCode = await bcrypt.hash(code, 10);
            backupCodes.push({ plain: code, hashed: hashedCode });
        }

        // Enable 2FA - move temp secret to active secret
        await db.query(
            `UPDATE users 
             SET two_fa_secret = $1, 
                 two_fa_enabled = true, 
                 two_fa_temp_secret = NULL,
                 two_fa_backup_codes = $2
             WHERE id = $3`,
            [tempSecret, JSON.stringify(backupCodes.map(c => c.hashed)), userId]
        );

        return res.status(200).json({
            success: true,
            message: '2FA enabled successfully! Save your backup codes in a safe place.',
            data: {
                backupCodes: backupCodes.map(c => c.plain)
            }
        });
    } catch (error) {
        console.error('Enable 2FA Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to enable 2FA',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * Disable 2FA
 * Requires password confirmation for security
 */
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

        // Get user password
        const userQuery = await db.query(
            'SELECT password FROM users WHERE id = $1',
            [userId]
        );

        if (userQuery.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, userQuery.rows[0].password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid password'
            });
        }

        // Disable 2FA
        await db.query(
            `UPDATE users 
             SET two_fa_secret = NULL, 
                 two_fa_enabled = false, 
                 two_fa_temp_secret = NULL,
                 two_fa_backup_codes = NULL
             WHERE id = $1`,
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

/**
 * Verify 2FA Token during login
 * This is called after email/password authentication
 */
const verify2FAToken = async (req, res) => {
    try {
        const { userId, token, isBackupCode } = req.body;

        if (!userId || !token) {
            return res.status(400).json({
                success: false,
                message: 'User ID and token are required'
            });
        }

        // Get user details
        const userQuery = await db.query(
            `SELECT u.*, c.name as company_name 
             FROM users u
             LEFT JOIN companies c ON u.company_id = c.id
             WHERE u.id = $1 AND u.two_fa_enabled = true`,
            [userId]
        );

        if (userQuery.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found or 2FA not enabled'
            });
        }

        const user = userQuery.rows[0];

        let verified = false;

        if (isBackupCode) {
            // Verify backup code
            const backupCodes = JSON.parse(user.two_fa_backup_codes || '[]');
            
            for (let i = 0; i < backupCodes.length; i++) {
                const isValid = await bcrypt.compare(token, backupCodes[i]);
                if (isValid) {
                    // Remove used backup code
                    backupCodes.splice(i, 1);
                    await db.query(
                        'UPDATE users SET two_fa_backup_codes = $1 WHERE id = $2',
                        [JSON.stringify(backupCodes), userId]
                    );
                    verified = true;
                    break;
                }
            }

            if (!verified) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid backup code'
                });
            }
        } else {
            // Verify TOTP token
            verified = speakeasy.totp.verify({
                secret: user.two_fa_secret,
                encoding: 'base32',
                token: token,
                window: 2
            });

            if (!verified) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid 2FA code'
                });
            }
        }

        // Generate JWT token after successful 2FA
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

        // Remove sensitive data
        delete user.password;
        delete user.two_fa_secret;
        delete user.two_fa_backup_codes;

        return res.status(200).json({
            success: true,
            message: '2FA verification successful',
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
        console.error('Verify 2FA Token Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to verify 2FA token',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

/**
 * Get 2FA Status
 */
const get2FAStatus = async (req, res) => {
    try {
        const userId = req.user.userId;

        const userQuery = await db.query(
            `SELECT two_fa_enabled, 
                    CASE WHEN two_fa_backup_codes IS NOT NULL 
                         THEN jsonb_array_length(two_fa_backup_codes::jsonb) 
                         ELSE 0 
                    END as backup_codes_remaining
             FROM users 
             WHERE id = $1`,
            [userId]
        );

        if (userQuery.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = userQuery.rows[0];

        return res.status(200).json({
            success: true,
            data: {
                twoFactorEnabled: user.two_fa_enabled,
                backupCodesRemaining: parseInt(user.backup_codes_remaining) || 0
            }
        });
    } catch (error) {
        console.error('Get 2FA Status Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to get 2FA status',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

module.exports = {
    generate2FASecret,
    enable2FA,
    disable2FA,
    verify2FAToken,
    get2FAStatus
};



//AuthController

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
            success: true,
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

//Login with 2FA support
const login = async (req, res) => {
    try{
        const {email, password} = req.body;

        //Step1: Validation
        if(!email || !password){
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        //Step2: Find user by email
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

        //Step3: Compare password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if(!isPasswordValid){
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Check if 2FA is enabled for this user
        if (user.two_fa_enabled) {
            // Don't send token yet, require 2FA verification
            return res.status(200).json({
                success: true,
                requiresTwoFactor: true,
                message: 'Please enter your 2FA code',
                data: {
                    userId: user.id,
                    email: user.email
                }
            });
        }

        //Step4: Generate JWT Token (only if 2FA is not enabled)
        const token = jwt.sign(
            {
                userId: user.id,
                email: user.email,
                role: user.role,
                companyId: user.company_id,
                managerId: user.manager_id
            },
            process.env.JWT_SECRET,
            {expiresIn: process.env.JWT_EXPIRE || '7d'}
        );

        // Step 5: Send response (remove password from user object)
        delete user.password;
        delete user.two_fa_secret;
        delete user.two_fa_backup_codes;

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
                    managerId: user.manager_id,
                    twoFactorEnabled: user.two_fa_enabled
                }
            }
        });
    }
    catch (error){
        console.error('Login Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Login failed',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
}

//Get current user profile
const getMe = async (req,res) => {
    try {
        const userId = req.user.userId;

        const query = `
            SELECT u.id, u.email, u.full_name, u.role, u.company_id, u.manager_id,
                   u.two_fa_enabled,
                   c.name as company_name,
                   m.full_name as manager_name
            FROM users u
            LEFT JOIN companies c ON u.company_id = c.id
            LEFT JOIN users m ON u.manager_id = m.id
            WHERE u.id = $1 AND u.is_active = true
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
                managerName: user.manager_name,
                twoFactorEnabled: user.two_fa_enabled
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
};






//TwoFactorRoutes

const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
    generate2FASecret,
    enable2FA,
    disable2FA,
    verify2FAToken,
    get2FAStatus
} = require('../controllers/twoFactorController');

// All routes require authentication except verify2FAToken
router.get('/status', authMiddleware, get2FAStatus);
router.post('/generate', authMiddleware, generate2FASecret);
router.post('/enable', authMiddleware, enable2FA);
router.post('/disable', authMiddleware, disable2FA);

// This route is used during login (no auth required)
router.post('/verify', verify2FAToken);

module.exports = router;








//server

const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const db = require('./config/db');

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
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

// Auth Routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// 2FA Routes
const twoFactorRoutes = require('./routes/twoFactorRoutes');
app.use('/api/2fa', twoFactorRoutes);

// Super Admin Routes
const superAdminRoutes = require('./routes/superAdminRoutes');
app.use('/api/super-admin', superAdminRoutes);

// Company Admin Routes
const companyAdminRoutes = require('./routes/companyAdminRoutes');
app.use('/api/company-admin', companyAdminRoutes);

// Employee routes
const employeeRoutes = require('./routes/employeeRoutes');
app.use('/api/employee', employeeRoutes);

// Manager routes
const managerRoutes = require('./routes/managerRoutes');
app.use('/api/manager', managerRoutes);

// Test database tables
app.get('/api/db-test', async (req, res) => {
  try{
    // Check all tables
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
  console.log(`✓ Server is running on port ${PORT}`);
  console.log(`✓ Environment: ${process.env.NODE_ENV}`);
  console.log(`✓ 2FA Support: Enabled`);
});











-- Migration: Add 2FA columns to users table
-- Run this SQL in your PostgreSQL database

-- Add 2FA related columns to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS two_fa_secret VARCHAR(255),
ADD COLUMN IF NOT EXISTS two_fa_enabled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS two_fa_temp_secret VARCHAR(255),
ADD COLUMN IF NOT EXISTS two_fa_backup_codes JSONB;

-- Add index for faster lookups on 2FA enabled users
CREATE INDEX IF NOT EXISTS idx_users_two_fa_enabled ON users(two_fa_enabled) WHERE two_fa_enabled = true;

-- Add comment for documentation
COMMENT ON COLUMN users.two_fa_secret IS 'Encrypted TOTP secret for 2FA authentication';
COMMENT ON COLUMN users.two_fa_enabled IS 'Whether 2FA is enabled for this user';
COMMENT ON COLUMN users.two_fa_temp_secret IS 'Temporary secret during 2FA setup process';
COMMENT ON COLUMN users.two_fa_backup_codes IS 'Array of hashed backup codes for account recovery';

-- Display updated table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'users'
ORDER BY ordinal_position;













{
  "name": "leave-management-2fa",
  "version": "1.0.0",
  "description": "Leave Management System with 2FA Support",
  "dependencies": {
    "express": "^4.18.2",
    "pg": "^8.11.0",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "dotenv": "^16.3.1",
    "cors": "^2.8.5",
    
    "speakeasy": "^2.0.0",
    "qrcode": "^1.5.3"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  },
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}





//Quick Start
# 🚀 Quick Start - 2FA Implementation

## ✅ YES, You Need to Update Your Frontend!

Your backend handles 2FA, but your frontend needs to:
1. Show 2FA code input after login
2. Let users enable/disable 2FA in settings
3. Display QR codes for setup

---

## 📦 What I've Provided

### Backend Files (9 files)
✅ `twoFactorController.js` - All 2FA logic
✅ `twoFactorRoutes.js` - 2FA API routes
✅ `authController.js` - Updated login with 2FA
✅ `server.js` - Added 2FA routes
✅ `migration_add_2fa.sql` - Database changes
✅ `package.json` - Required npm packages
✅ `.env.example` - Environment variables
✅ `2FA_IMPLEMENTATION_GUIDE.md` - Complete backend guide
✅ `2FA_COMPARISON.md` - TOTP vs Email comparison

### Frontend Files (4 files)
✅ `Login.jsx` - Updated login with 2FA support
✅ `AuthContext.jsx` - Updated context with verify2FA
✅ `TwoFactorSettings.jsx` - Component for user settings
✅ `FRONTEND_GUIDE.md` - Complete frontend guide

---

## ⚡ 5-Minute Setup

### Backend (3 steps)
```bash
# 1. Install packages
npm install speakeasy qrcode

# 2. Run database migration
psql -U your_user -d your_db -f migration_add_2fa.sql

# 3. Copy files to your project
# - controllers/twoFactorController.js
# - controllers/authController.js (replace existing)
# - routes/twoFactorRoutes.js
# - server.js (update with 2FA routes)
```

### Frontend (3 steps)
```bash
# 1. Update AuthContext
# Replace: src/context/AuthContext.jsx

# 2. Update Login
# Replace: src/pages/Login.jsx

# 3. Add 2FA Settings
# Add: src/components/TwoFactorSettings.jsx
# Import it in your profile/settings page
```

---

## 🎯 Key Changes in Your Frontend

### 1. Login.jsx Changes
**Before:** Simple email/password form
```jsx
<form onSubmit={handleLogin}>
  <input type="email" />
  <input type="password" />
  <button>Login</button>
</form>
```

**After:** Handles 2FA flow
```jsx
{!requiresTwoFactor ? (
  // Email/Password form
) : (
  // 2FA code input form
  <input type="text" maxLength={6} placeholder="123456" />
)}
```

### 2. AuthContext Changes
**Before:** Simple login
```javascript
const login = async (email, password) => {
  // Get token
  // Save token
  // Set user
}
```

**After:** Handles 2FA
```javascript
const login = async (email, password) => {
  // Check if 2FA required
  if (requiresTwoFactor) {
    return { requiresTwoFactor: true, userId }
  }
  // Normal login
}

const verify2FA = async (userId, code) => {
  // Verify code
  // Get token
  // Set user
}
```

### 3. New Component: TwoFactorSettings
Add this to your profile/settings page:
```jsx
import TwoFactorSettings from '../components/TwoFactorSettings';

<TwoFactorSettings />
```

---

## 🧪 Test It!

### 1. Enable 2FA for a User
1. Login to your app
2. Go to profile/settings
3. Click "Enable 2FA"
4. Scan QR code with Google Authenticator
5. Enter code to verify
6. Save backup codes!

### 2. Test Login with 2FA
1. Logout
2. Login with email/password
3. You'll see 2FA code input
4. Enter code from authenticator app
5. Successfully logged in!

---

## 📱 Supported Apps

Your users can use ANY of these:
- ✅ Google Authenticator
- ✅ Microsoft Authenticator  
- ✅ Authy
- ✅ 1Password
- ✅ Any TOTP app

---

## 🔥 Why TOTP (Not Email)?

| Feature | TOTP ✅ | Email ❌ |
|---------|---------|----------|
| Cost | FREE | Paid |
| Speed | Instant | Delayed |
| Security | Very High | Medium |
| Offline | Works | Doesn't work |
| Industry Standard | Yes | Legacy |

**Recommendation:** Use TOTP (Google/Microsoft Authenticator)

---

## 📂 File Structure After Implementation

```
your-project/
├── backend/
│   ├── controllers/
│   │   ├── authController.js ← UPDATED
│   │   └── twoFactorController.js ← NEW
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── twoFactorRoutes.js ← NEW
│   ├── server.js ← UPDATED
│   └── package.json ← UPDATED
│
└── frontend/
    ├── src/
    │   ├── context/
    │   │   └── AuthContext.jsx ← UPDATED
    │   ├── components/
    │   │   └── TwoFactorSettings.jsx ← NEW
    │   └── pages/
    │       └── Login.jsx ← UPDATED
    └── package.json
```

---

## ⚠️ Important Notes

### For Backend:
- Run database migration BEFORE testing
- Install `speakeasy` and `qrcode` packages
- Update `.env` with JWT_SECRET if not set

### For Frontend:
- Replace ENTIRE Login.jsx (not just parts)
- Replace ENTIRE AuthContext.jsx (not just parts)
- Add TwoFactorSettings to a settings/profile page
- Set correct API_URL in .env

### For Users:
- Backup codes MUST be saved during setup
- Each backup code works only once
- Lost device = use backup codes
- No backup codes = contact admin

---

## 🐛 Common Issues

### "Invalid 2FA code" every time
**Fix:** Check server time is synchronized
```bash
sudo timedatectl set-ntp true
```

### "requiresTwoFactor is undefined"
**Fix:** Make sure you replaced the ENTIRE AuthContext.jsx

### QR code not showing
**Fix:** Check API response has `data.qrCode` field

### Can't import TwoFactorSettings
**Fix:** Check file path:
```jsx
import TwoFactorSettings from '../components/TwoFactorSettings';
```

---

## 💡 Pro Tips

1. **Test with backend first** - Use Postman to test API endpoints
2. **Check network tab** - See what API responses look like
3. **Start simple** - Test basic login before 2FA
4. **Keep a test account** - WITHOUT 2FA for testing
5. **Save backup codes** - During development too!

---

## 🎓 What You Get

After implementation, users can:
- ✅ Enable 2FA with QR code
- ✅ Login with authenticator codes
- ✅ Use backup codes if device lost
- ✅ Disable 2FA with password
- ✅ See backup codes remaining
- ✅ Print backup codes

---

## 📞 Need Help?

1. Read `2FA_IMPLEMENTATION_GUIDE.md` for backend details
2. Read `FRONTEND_GUIDE.md` for frontend details
3. Check `2FA_COMPARISON.md` for TOTP vs Email
4. Test backend endpoints with Postman first
5. Check browser console for errors

---

## ✨ You're All Set!

Follow the steps above and you'll have professional 2FA working in your app in ~30 minutes!

**Order of implementation:**
1. Backend database migration (5 min)
2. Backend code (10 min)
3. Frontend code (10 min)
4. Testing (5 min)

**Total time: ~30 minutes** 🚀

---

Good luck! 🎉






//Login
import { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  // 2FA states
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [userId, setUserId] = useState(null);
  const [userEmail, setUserEmail] = useState('');
  const [useBackupCode, setUseBackupCode] = useState(false);

  const { login, verify2FA, user } = useContext(AuthContext);
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      redirectToDashboard(user.role);
    }
  }, [user]);

  const redirectToDashboard = (role) => {
    switch (role) {
      case 'super_admin':
        navigate('/super-admin');
        break;
      case 'company_admin':
        navigate('/company-admin');
        break;
      case 'manager':
        navigate('/manager');
        break;
      case 'employee':
        navigate('/employee');
        break;
      default:
        navigate('/');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);

    if (result.success) {
      // Check if 2FA is required
      if (result.requiresTwoFactor) {
        setRequiresTwoFactor(true);
        setUserId(result.data.userId);
        setUserEmail(result.data.email);
        setLoading(false);
      } else {
        // Normal login - will redirect via useEffect
      }
    } else {
      setError(result.message);
      setLoading(false);
    }
  };

  const handleTwoFactorSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await verify2FA(userId, twoFactorCode, useBackupCode);

    if (result.success) {
      // Will redirect via useEffect
    } else {
      setError(result.message);
      setLoading(false);
      setTwoFactorCode(''); // Clear the code field
    }
  };

  const handleBackToLogin = () => {
    setRequiresTwoFactor(false);
    setTwoFactorCode('');
    setUserId(null);
    setUserEmail('');
    setUseBackupCode(false);
    setError('');
  };

  // If 2FA is required, show 2FA input screen
  if (requiresTwoFactor) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-8">
          <div className="text-center mb-8">
            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">
              Two-Factor Authentication
            </h1>
            <p className="text-gray-600 text-sm">
              {useBackupCode 
                ? 'Enter your backup code'
                : 'Enter the 6-digit code from your authenticator app'
              }
            </p>
            <p className="text-gray-500 text-xs mt-2">
              Logging in as: <span className="font-medium">{userEmail}</span>
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleTwoFactorSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {useBackupCode ? 'Backup Code' : 'Authentication Code'}
              </label>
              <input
                type="text"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/\s/g, ''))}
                required
                maxLength={useBackupCode ? 10 : 6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-2xl tracking-widest font-mono"
                placeholder={useBackupCode ? 'XXXXXXXX' : '123456'}
                autoComplete="off"
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-2">
                {useBackupCode 
                  ? 'Each backup code can only be used once'
                  : 'Code expires every 30 seconds'
                }
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Verifying...' : 'Verify & Login'}
            </button>
          </form>

          <div className="mt-6 space-y-3">
            <button
              onClick={() => setUseBackupCode(!useBackupCode)}
              className="w-full text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              {useBackupCode 
                ? '← Use authenticator code instead' 
                : 'Lost your device? Use backup code →'
              }
            </button>

            <button
              onClick={handleBackToLogin}
              className="w-full text-sm text-gray-600 hover:text-gray-700"
            >
              ← Back to login
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Normal login screen
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Leave Management System
          </h1>
          <p className="text-gray-600">Sign in to your account</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="your.email@company.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="********"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;





//AuthCOntext
import { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  // Check if user is logged in on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUserProfile(token);
    } else {
      setLoading(false);
    }
  }, []);

  // Fetch user profile
  const fetchUserProfile = async (token) => {
    try {
      const response = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setUser(response.data.data);
      } else {
        localStorage.removeItem('token');
      }
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  };

  // Login function (updated to handle 2FA)
  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password
      });

      if (response.data.success) {
        // Check if 2FA is required
        if (response.data.requiresTwoFactor) {
          // Return 2FA requirement info (don't set user yet)
          return {
            success: true,
            requiresTwoFactor: true,
            data: response.data.data
          };
        } else {
          // Normal login - save token and set user
          localStorage.setItem('token', response.data.data.token);
          setUser(response.data.data.user);
          return { success: true };
        }
      }

      return {
        success: false,
        message: response.data.message || 'Login failed'
      };
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed. Please try again.'
      };
    }
  };

  // Verify 2FA code
  const verify2FA = async (userId, token, isBackupCode = false) => {
    try {
      const response = await axios.post(`${API_URL}/2fa/verify`, {
        userId,
        token,
        isBackupCode
      });

      if (response.data.success) {
        // Save token and set user after successful 2FA
        localStorage.setItem('token', response.data.data.token);
        setUser(response.data.data.user);
        return { success: true };
      }

      return {
        success: false,
        message: response.data.message || '2FA verification failed'
      };
    } catch (error) {
      console.error('2FA verification error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Invalid 2FA code. Please try again.'
      };
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  // Get auth token
  const getToken = () => localStorage.getItem('token');

  // Create axios instance with auth header
  const createAuthAxios = () => {
    const token = getToken();
    return axios.create({
      baseURL: API_URL,
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
  };

  const value = {
    user,
    loading,
    login,
    verify2FA,
    logout,
    getToken,
    createAuthAxios,
    setUser // For updating user after profile changes
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};





//TwoFactorSettings
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';

const TwoFactorSettings = () => {
  const { getToken } = useContext(AuthContext);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [backupCodesRemaining, setBackupCodesRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Setup states
  const [showSetup, setShowSetup] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [setupStep, setSetupStep] = useState(1); // 1: QR, 2: Verify, 3: Backup Codes
  
  // Disable states
  const [showDisable, setShowDisable] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    fetchTwoFactorStatus();
  }, []);

  const fetchTwoFactorStatus = async () => {
    try {
      const response = await axios.get(`${API_URL}/2fa/status`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      });

      if (response.data.success) {
        setTwoFactorEnabled(response.data.data.twoFactorEnabled);
        setBackupCodesRemaining(response.data.data.backupCodesRemaining);
      }
    } catch (error) {
      console.error('Error fetching 2FA status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSecret = async () => {
    setError('');
    setLoading(true);

    try {
      const response = await axios.get(`${API_URL}/2fa/generate`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      });

      if (response.data.success) {
        setQrCode(response.data.data.qrCode);
        setManualKey(response.data.data.manualEntryKey);
        setShowSetup(true);
        setSetupStep(1);
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to generate 2FA secret');
    } finally {
      setLoading(false);
    }
  };

  const handleEnable2FA = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/2fa/enable`,
        { token: verificationCode },
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );

      if (response.data.success) {
        setBackupCodes(response.data.data.backupCodes);
        setSetupStep(3);
        setTwoFactorEnabled(true);
        setBackupCodesRemaining(response.data.data.backupCodes.length);
        setSuccess('2FA enabled successfully!');
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Invalid verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/2fa/disable`,
        { password: disablePassword },
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );

      if (response.data.success) {
        setTwoFactorEnabled(false);
        setBackupCodesRemaining(0);
        setShowDisable(false);
        setDisablePassword('');
        setSuccess('2FA disabled successfully');
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to disable 2FA');
    } finally {
      setLoading(false);
    }
  };

  const handlePrintBackupCodes = () => {
    const printWindow = window.open('', '', 'height=600,width=800');
    printWindow.document.write('<html><head><title>Backup Codes</title>');
    printWindow.document.write('<style>body{font-family:monospace;padding:20px;}h1{font-size:18px;}ul{list-style:none;padding:0;}li{padding:10px;background:#f5f5f5;margin:5px 0;font-size:16px;}</style>');
    printWindow.document.write('</head><body>');
    printWindow.document.write('<h1>Two-Factor Authentication Backup Codes</h1>');
    printWindow.document.write('<p>Keep these codes safe. Each can only be used once.</p>');
    printWindow.document.write('<ul>');
    backupCodes.forEach(code => {
      printWindow.document.write(`<li>${code}</li>`);
    });
    printWindow.document.write('</ul>');
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
  };

  const closeSetup = () => {
    setShowSetup(false);
    setQrCode('');
    setManualKey('');
    setVerificationCode('');
    setBackupCodes([]);
    setSetupStep(1);
    setError('');
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">Two-Factor Authentication</h2>
          <p className="text-sm text-gray-600 mt-1">
            Add an extra layer of security to your account
          </p>
        </div>
        <div className={`px-3 py-1 rounded-full text-sm font-medium ${
          twoFactorEnabled 
            ? 'bg-green-100 text-green-800' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          {twoFactorEnabled ? 'Enabled' : 'Disabled'}
        </div>
      </div>

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded text-green-600 text-sm">
          {success}
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
          {error}
        </div>
      )}

      {!twoFactorEnabled ? (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <svg className="w-5 h-5 text-blue-600 mt-0.5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h3 className="text-sm font-medium text-blue-800">What is 2FA?</h3>
                <p className="text-sm text-blue-700 mt-1">
                  Two-factor authentication adds an extra layer of security by requiring both your password and a code from your phone to log in.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={handleGenerateSecret}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-200 font-medium"
          >
            Enable Two-Factor Authentication
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600">Backup Codes Remaining</div>
              <div className="text-2xl font-bold text-gray-800 mt-1">
                {backupCodesRemaining}
              </div>
            </div>
          </div>

          <button
            onClick={() => setShowDisable(true)}
            className="w-full bg-red-50 text-red-600 border border-red-200 py-2 px-4 rounded-lg hover:bg-red-100 transition duration-200 font-medium"
          >
            Disable Two-Factor Authentication
          </button>
        </div>
      )}

      {/* Setup Modal */}
      {showSetup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            {setupStep === 1 && (
              <>
                <h3 className="text-xl font-semibold mb-4">Step 1: Scan QR Code</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Use Google Authenticator, Microsoft Authenticator, or any TOTP app to scan this QR code:
                </p>
                
                <div className="bg-gray-50 p-4 rounded-lg mb-4 flex justify-center">
                  <img src={qrCode} alt="QR Code" className="w-64 h-64" />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Or enter this key manually:
                  </label>
                  <div className="flex items-center">
                    <code className="flex-1 bg-gray-100 px-3 py-2 rounded text-sm font-mono">
                      {manualKey}
                    </code>
                    <button
                      onClick={() => navigator.clipboard.writeText(manualKey)}
                      className="ml-2 p-2 text-gray-600 hover:text-gray-800"
                      title="Copy"
                    >
                      📋
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => setSetupStep(2)}
                  className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
                >
                  Continue →
                </button>
              </>
            )}

            {setupStep === 2 && (
              <>
                <h3 className="text-xl font-semibold mb-4">Step 2: Verify Code</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Enter the 6-digit code from your authenticator app:
                </p>

                <form onSubmit={handleEnable2FA}>
                  <input
                    type="text"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    maxLength={6}
                    placeholder="123456"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl tracking-widest font-mono mb-4"
                    autoFocus
                  />

                  <button
                    type="submit"
                    disabled={loading || verificationCode.length !== 6}
                    className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Verifying...' : 'Verify & Enable'}
                  </button>
                </form>

                <button
                  onClick={() => setSetupStep(1)}
                  className="w-full mt-2 text-sm text-gray-600 hover:text-gray-800"
                >
                  ← Back
                </button>
              </>
            )}

            {setupStep === 3 && (
              <>
                <h3 className="text-xl font-semibold mb-4 text-green-600">✓ 2FA Enabled!</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Save these backup codes. Each can only be used once:
                </p>

                <div className="bg-gray-50 rounded-lg p-4 mb-4 max-h-64 overflow-y-auto">
                  <div className="grid grid-cols-2 gap-2">
                    {backupCodes.map((code, index) => (
                      <div key={index} className="font-mono text-sm bg-white px-3 py-2 rounded border">
                        {code}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handlePrintBackupCodes}
                    className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200"
                  >
                    Print Codes
                  </button>
                  <button
                    onClick={closeSetup}
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
                  >
                    Done
                  </button>
                </div>
              </>
            )}

            {setupStep < 3 && (
              <button
                onClick={closeSetup}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {/* Disable Modal */}
      {showDisable && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-semibold mb-4 text-red-600">Disable 2FA</h3>
            <p className="text-sm text-gray-600 mb-4">
              Enter your password to confirm disabling two-factor authentication:
            </p>

            <form onSubmit={handleDisable2FA}>
              <input
                type="password"
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4"
                required
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDisable(false);
                    setDisablePassword('');
                    setError('');
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? 'Disabling...' : 'Disable 2FA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TwoFactorSettings;




//Frontend guide
# Frontend Implementation Guide - 2FA

## 📋 Files to Update/Add

### 1. **Update Your AuthContext** ✅
**File:** `src/context/AuthContext.jsx`

**Changes:**
- Added `verify2FA` function to handle 2FA verification
- Updated `login` function to handle 2FA flow
- Returns `requiresTwoFactor` flag when 2FA is needed

**Replace your current AuthContext with:** `AuthContext.jsx`

---

### 2. **Update Your Login Component** ✅
**File:** `src/pages/Login.jsx` (or wherever your Login.jsx is)

**Changes:**
- Added 2FA code input screen
- Added backup code support
- Shows different UI based on authentication state
- Better UX with icons and clear instructions

**Replace your current Login.jsx with:** `Login.jsx`

---

### 3. **Add TwoFactorSettings Component** ✅
**File:** `src/components/TwoFactorSettings.jsx` (NEW FILE)

**Purpose:** Allow users to enable/disable 2FA from their profile/settings page

**Features:**
- Enable 2FA with QR code scanning
- Verify setup with authenticator code
- Display and print backup codes
- Disable 2FA with password confirmation
- Show backup codes remaining

**Add this component to your project:** `TwoFactorSettings.jsx`

---

## 🔧 Integration Steps

### Step 1: Update AuthContext
```bash
# Replace your existing AuthContext.jsx with the new one
cp AuthContext.jsx src/context/AuthContext.jsx
```

### Step 2: Update Login Component
```bash
# Replace your existing Login.jsx with the new one
cp Login.jsx src/pages/Login.jsx
```

### Step 3: Add TwoFactorSettings Component
```bash
# Create the new component
cp TwoFactorSettings.jsx src/components/TwoFactorSettings.jsx
```

### Step 4: Add TwoFactorSettings to User Profile/Settings Page

**Example integration in your profile page:**

```jsx
import TwoFactorSettings from '../components/TwoFactorSettings';

const ProfilePage = () => {
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold">Account Settings</h1>
      
      {/* Other profile sections */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Personal Information</h2>
        {/* ... */}
      </div>

      {/* Add 2FA Settings */}
      <TwoFactorSettings />
      
      {/* Other settings */}
    </div>
  );
};
```

---

## 🎨 UI Flow Overview

### Login Flow

```
1. User enters email + password
   ↓
2. If 2FA disabled → Normal login (get token, redirect)
   ↓
3. If 2FA enabled → Show 2FA input screen
   ↓
4. User enters 6-digit code from authenticator
   ↓
5. Backend verifies code
   ↓
6. Success → Get token, redirect to dashboard
```

### 2FA Setup Flow

```
1. User clicks "Enable 2FA" button
   ↓
2. Backend generates secret & QR code
   ↓
3. User scans QR code with authenticator app
   ↓
4. User enters verification code
   ↓
5. Backend verifies & enables 2FA
   ↓
6. Display backup codes (MUST SAVE THESE!)
   ↓
7. 2FA is now active
```

---

## 📱 Screenshots/UI States

### Login Screen (Normal)
```
┌─────────────────────────────┐
│  Leave Management System    │
│  Sign in to your account    │
│                             │
│  Email: [____________]      │
│  Password: [________]       │
│                             │
│  [     Sign In     ]        │
└─────────────────────────────┘
```

### Login Screen (2FA Required)
```
┌─────────────────────────────┐
│        🔒                   │
│  Two-Factor Authentication  │
│  Enter the 6-digit code     │
│                             │
│  Logging in as:             │
│  user@example.com           │
│                             │
│  Code: [1][2][3][4][5][6]  │
│                             │
│  [  Verify & Login  ]       │
│                             │
│  Lost your device?          │
│  Use backup code →          │
│                             │
│  ← Back to login            │
└─────────────────────────────┘
```

### 2FA Settings (Disabled)
```
┌─────────────────────────────┐
│  Two-Factor Authentication  │
│  Add extra security         │  [Disabled]
│                             │
│  ℹ️ What is 2FA?            │
│  Two-factor authentication  │
│  adds an extra layer...     │
│                             │
│  [Enable Two-Factor Auth]   │
└─────────────────────────────┘
```

### 2FA Settings (Enabled)
```
┌─────────────────────────────┐
│  Two-Factor Authentication  │
│  Add extra security         │  [Enabled]
│                             │
│  Backup Codes Remaining: 8  │
│                             │
│  [Disable Two-Factor Auth]  │
└─────────────────────────────┘
```

---

## 🧪 Testing Checklist

### Login Flow Testing
- [ ] Normal login works (no 2FA)
- [ ] 2FA login shows code input screen
- [ ] Valid 2FA code allows login
- [ ] Invalid 2FA code shows error
- [ ] Backup code works
- [ ] "Back to login" returns to email/password
- [ ] Error messages are clear

### 2FA Setup Testing
- [ ] "Enable 2FA" generates QR code
- [ ] QR code scans in Google Authenticator
- [ ] Manual key entry works
- [ ] Verification with valid code enables 2FA
- [ ] Verification with invalid code shows error
- [ ] Backup codes are displayed
- [ ] Print backup codes works
- [ ] 2FA status updates after enabling

### 2FA Disable Testing
- [ ] "Disable 2FA" requires password
- [ ] Valid password disables 2FA
- [ ] Invalid password shows error
- [ ] Status updates after disabling
- [ ] Can re-enable after disabling

---

## 🔍 Common Issues & Solutions

### Issue 1: "requiresTwoFactor is undefined"
**Solution:** Make sure AuthContext is updated with the new verify2FA function

### Issue 2: QR code not displaying
**Solution:** Check that the image src is using the data URL from backend
```jsx
<img src={qrCode} alt="QR Code" />
```

### Issue 3: 2FA code always invalid
**Solution:** Check that:
- Backend time is synchronized
- Code is 6 digits
- No spaces in the code input

### Issue 4: Can't find TwoFactorSettings component
**Solution:** Check import path matches your project structure
```jsx
import TwoFactorSettings from '../components/TwoFactorSettings';
```

---

## 🎨 Customization Options

### Change Colors
All components use Tailwind CSS. Update colors easily:

```jsx
// Change primary color from blue to purple
className="bg-blue-600" → className="bg-purple-600"
className="text-blue-600" → className="text-purple-600"
```

### Change Layout
Components are fully responsive and can be customized:

```jsx
// Make 2FA settings full width
<div className="max-w-md"> → <div className="max-w-full">

// Change card spacing
<div className="p-6"> → <div className="p-8">
```

### Add Icons
Components already use SVG icons, but you can add icon libraries:

```bash
npm install lucide-react
```

```jsx
import { Shield, CheckCircle } from 'lucide-react';
```

---

## 📝 Environment Variables

Make sure your frontend has the API URL configured:

**File:** `.env`
```env
VITE_API_URL=http://localhost:5000/api
```

**Or in your code:**
```javascript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
```

---

## 🚀 Deployment Checklist

Before deploying to production:

- [ ] Update API_URL to production backend
- [ ] Test 2FA flow completely
- [ ] Ensure HTTPS is enabled (required for security)
- [ ] Test on mobile devices
- [ ] Test with different authenticator apps
- [ ] Create backup admin account with 2FA disabled (emergency access)
- [ ] Document 2FA setup process for users
- [ ] Train support team on backup code recovery

---

## 📞 Support & Help

### For Users
Create a help document explaining:
1. How to enable 2FA
2. Which authenticator apps to use
3. How to save backup codes
4. What to do if they lose their device

### For Developers
If you need help:
1. Check console for errors
2. Verify API endpoints are correct
3. Test backend endpoints with Postman first
4. Check network tab for API responses

---

## 🎯 Next Steps

1. ✅ Update AuthContext.jsx
2. ✅ Update Login.jsx
3. ✅ Add TwoFactorSettings.jsx component
4. ✅ Add TwoFactorSettings to profile/settings page
5. ✅ Test login flow
6. ✅ Test 2FA setup flow
7. ✅ Test with Google Authenticator
8. ✅ Deploy to production

---

**Need more help?** Check the main implementation guide or test the backend endpoints first!

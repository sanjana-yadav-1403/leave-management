const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
    enable2FASetup,
    verify2FASetup,
    disable2FA,
    verify2FACode,
    get2FAStatus
} = require('../controllers/twoFactorController');

// Protected routes (require authentication)
router.post('/setup', authMiddleware, enable2FASetup);
router.post('/verify-setup', authMiddleware, verify2FASetup);
router.post('/disable', authMiddleware, disable2FA);
router.get('/status', authMiddleware, get2FAStatus);

// Public route (for login verification)
router.post('/verify', verify2FACode);

module.exports = router;
const jwt = require('jsonwebtoken');

const authMiddleware = async (req, res, next) => {
    try {
        // Step1: Get token from header
        const authHeader = req.headers.authorization;

        // Step2: Check if authorization header exists
        if (!authHeader || !authHeader.startsWith('Bearer')) {
            return res.status(401).json({
                success: false,
                message: 'No token provided. Please login.'
            });
        }

        // Step 2.5: Extract the token from "Bearer <token>"
        const token = authHeader.split(' ')[1];

        // Step3: Verify Token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Step4: Attach user info to request object
        req.user = decoded;

        // Step5: Call next middleware
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        return res.status(401).json({
            success: false,
            message: 'Authentication failed'
        });
    }
};

module.exports = authMiddleware;
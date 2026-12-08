const roleMiddleware = (allowedRoles) => {
    return (req, res, next) => {
        try{
            //Step1: Check if user exists
            if(!req.user){
                return res.status(401).json({
                   success: false,
                   message: 'User not authenticated.' 
                });
            }

            //Step2: Check if user's role is in allowed roles
            if(!allowedRoles.includes(req.user.role)) {
                return res.status(401).json({
                    success: false,
                    message: `Access denied. Required role: ${allowedRoles.join(' or ' )}`
                });
            }

            //Step3: User has correct role, proceed
            next();
        } catch (error){
            console.error('Role middleware error:', error);
            return res.status(401).json({
                success: false,
                message: 'Authentication failed'
            });
        }
    };
};

module.exports = roleMiddleware;
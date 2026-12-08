const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.get('/dashboard',
    authMiddleware,
    roleMiddleware(['employee', 'manager']),
    employeeController.getDashboard
);

router.get('/leave-balance',
    authMiddleware,
    roleMiddleware(['employee', 'manager']),
    employeeController.getLeaveBalance
);

router.post('/apply-leave', 
    authMiddleware,
    roleMiddleware(['employee', 'manager']),
    employeeController.applyLeave
);

router.get('/leave-history',
    authMiddleware,
    roleMiddleware(['employee', 'manager']),
    employeeController.getLeaveHistory
);

router.get('/leaves/:id', 
    authMiddleware,
    roleMiddleware(['employee', 'manager']),
    employeeController.getLeaveById
);

router.get('/profile',
    authMiddleware,
    roleMiddleware(['employee', 'manager']),
    employeeController.getProfile
);

router.put('/profile',
    authMiddleware,
    roleMiddleware(['employee', 'manager']),
    employeeController.updateProfile
);

router.get('/leave-types',
    authMiddleware,  
    roleMiddleware(['employee', 'manager']),
    employeeController.getLeaveTypes
);

module.exports = router;
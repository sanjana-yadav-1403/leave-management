const express = require('express');
const router = express.Router();
const managerController = require('../controllers/managerController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.get('/pending-leaves', authMiddleware, roleMiddleware(['manager']), managerController.getPendingLeaves);

router.post('/leaves/:id/approve', authMiddleware, roleMiddleware(['manager']), managerController.approveLeave);

router.post('/leaves/:id/reject', authMiddleware, roleMiddleware(['manager']), managerController.rejectLeave);

router.get('/team', authMiddleware, roleMiddleware(['manager']), managerController.getTeamMembers);

router.get('/leaves/:id', authMiddleware, roleMiddleware(['manager']), managerController.getLeaveById);

router.get('/profile',
    authMiddleware,
    roleMiddleware(['manager']),
    managerController.getProfile
);

router.put('/profile',
    authMiddleware,
    roleMiddleware(['manager']),
    managerController.updateProfile
);

module.exports = router;
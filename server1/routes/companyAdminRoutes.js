const express = require('express');
const router = express.Router();
const companyAdminController = require('../controllers/companyAdminController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');


router.post(
  '/add-employee',
  authMiddleware,
  roleMiddleware(['company_admin']),
  companyAdminController.addEmployee
);


router.get(
  '/employees',
  authMiddleware,
  roleMiddleware(['company_admin']),
  companyAdminController.getAllEmployees
);

router.get(
  '/employees/active',
  authMiddleware,
  roleMiddleware(['company_admin']),
  companyAdminController.getActiveEmployees
);


router.get(
  '/managers',
  authMiddleware,
  roleMiddleware(['company_admin']),
  companyAdminController.getAllManagers
);


router.get(
  '/employees/:id',
  authMiddleware,
  roleMiddleware(['company_admin']),
  companyAdminController.getEmployeeById
);


router.put(
  '/employees/:id',
  authMiddleware,
  roleMiddleware(['company_admin']),
  companyAdminController.updateEmployee
);

router.post('/apply-leave-behalf', 
  authMiddleware, 
  roleMiddleware(['company_admin']), 
  companyAdminController.applyLeaveOnBehalf
);

router.put('/employees/:id/profile', 
  authMiddleware, 
  roleMiddleware(['company_admin']), 
  companyAdminController.updateEmployeeProfile
);

router.delete('/employees/:id', 
  authMiddleware, 
  roleMiddleware(['company_admin']),
  companyAdminController.deleteEmployee
);

module.exports = router;
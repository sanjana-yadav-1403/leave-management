const express = require('express');
const router = express.Router();
const superAdminController = require('../controllers/superAdminController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');


router.post(
  '/create-company',
  authMiddleware,
  roleMiddleware(['super_admin']),
  superAdminController.createCompany
);

router.get(
  '/companies',
  authMiddleware,
  roleMiddleware(['super_admin']),
  superAdminController.getAllCompanies
);

router.get(
  '/companies/:id',
  authMiddleware,
  roleMiddleware(['super_admin']),
  superAdminController.getCompanyById
);

module.exports = router;
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authenticate = require('../middleware/auth');

router.get('/', authenticate, userController.getAllUsers);
router.get('/me/profile', authenticate, userController.getMyProfile);
router.put('/profile', authenticate, userController.updateProfile);
router.get('/:id/profile', authenticate, userController.getUserProfile);
router.get('/:id/availability', authenticate, userController.checkAvailability);

module.exports = router;

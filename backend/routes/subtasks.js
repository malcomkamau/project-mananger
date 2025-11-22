const express = require('express');
const router = express.Router();
const subtaskController = require('../controllers/subtaskController');
const authMiddleware = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

router.get('/tasks/:taskId/subtasks', subtaskController.getSubtasksByTask);
router.post('/tasks/:taskId/subtasks', subtaskController.createSubtask);
router.put('/:id', subtaskController.updateSubtask);
router.delete('/:id', subtaskController.deleteSubtask);
router.patch('/:id/toggle', subtaskController.toggleComplete);

module.exports = router;

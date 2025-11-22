const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

router.get('/projects/:projectId/tasks', taskController.getTasksByProject);
router.get('/:id', taskController.getTaskById);
router.post('/projects/:projectId/tasks', taskController.createTask);
router.put('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);
router.put('/:id/dependencies', taskController.updateTaskDependencies);

module.exports = router;

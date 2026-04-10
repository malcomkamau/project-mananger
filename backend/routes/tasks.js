const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

// All routes require authentication
router.use(authMiddleware);

// Task submission routes
router.get('/my-tasks', taskController.getMyTasks);
router.post('/:id/submit', upload.array('files', 5), taskController.submitTask);
router.post('/:id/review', taskController.reviewSubmission);
router.get('/:id/files/:filename', taskController.getSubmissionFiles);

// Existing routes
router.get('/recent', taskController.getRecentTasks);
router.get('/projects/:projectId/tasks', taskController.getTasksByProject);
router.get('/:id', taskController.getTaskById);
router.post('/projects/:projectId/tasks', taskController.createTask);
router.put('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);
router.put('/:id/dependencies', taskController.updateTaskDependencies);

module.exports = router;


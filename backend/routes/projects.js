const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const authMiddleware = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

router.get('/', projectController.getAllProjects);
router.get('/:id', projectController.getProjectById);
router.post('/', projectController.createProject);
router.put('/:id', projectController.updateProject);
router.delete('/:id', projectController.deleteProject);
router.get('/:id/gantt', projectController.getGanttData);

// Project manager routes
router.get('/:id/managers', projectController.getProjectManagers);
router.post('/:id/managers', projectController.addProjectManager);
router.delete('/:id/managers/:userId', projectController.removeProjectManager);

module.exports = router;


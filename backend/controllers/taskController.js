const { Task, Project, Subtask, User } = require('../models');
const { Op } = require('sequelize');

exports.getTasksByProject = async (req, res) => {
  try {
    const { projectId } = req.params;

    const tasks = await Task.findAll({
      where: { projectId },
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Subtask,
          as: 'subtasks'
        }
      ],
      order: [['createdAt', 'ASC']]
    });

    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
};


exports.getRecentTasks = async (req, res) => {
  try {
    const userId = req.user.id;

    // Fetch tasks assigned to the user
    const tasks = await Task.findAll({
      where: { assignedTo: userId },
      include: [
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name', 'color']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName']
        }
      ],
      order: [['updatedAt', 'DESC']],
      limit: 5
    });

    // If no tasks found, fetch any recent tasks (fallback for demo)
    if (tasks.length === 0) {
      const allRecent = await Task.findAll({
        order: [['updatedAt', 'DESC']],
        limit: 5,
        include: [
          {
            model: Project,
            as: 'project',
            attributes: ['id', 'name', 'color']
          }
        ]
      });
      return res.json(allRecent);
    }

    res.json(tasks);
  } catch (error) {
    console.error('Get recent tasks error:', error);
    res.json([]);
  }
};

exports.getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await Task.findByPk(id, {
      include: [
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Subtask,
          as: 'subtasks',
          include: [
            {
              model: User,
              as: 'assignee',
              attributes: ['id', 'firstName', 'lastName', 'email']
            }
          ]
        }
      ]
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ error: 'Failed to fetch task' });
  }
};

exports.createTask = async (req, res) => {
  try {
    const { projectId } = req.params;
    const {
      name,
      description,
      status,
      priority,
      progress,
      startDate,
      endDate,
      estimatedHours,
      dependencies,
      assignedTo
    } = req.body;

    // 1. Check User Availability
    if (assignedTo) {
      const activeTask = await Task.findOne({
        where: {
          assignedTo,
          status: { [Op.notIn]: ['completed', 'cancelled'] }
        }
      });

      if (activeTask) {
        return res.status(400).json({ error: 'User is already assigned to an active task' });
      }
    }

    // 2. Create Task
    const task = await Task.create({
      name,
      description,
      status,
      priority,
      progress,
      startDate,
      endDate,
      estimatedHours,
      dependencies,
      assignedTo,
      projectId
    });

    // 3. Update Project End Date
    if (endDate) {
      const project = await Project.findByPk(projectId);
      if (project && (!project.endDate || new Date(endDate) > new Date(project.endDate))) {
        await project.update({ endDate });
      }
    }

    const taskWithRelations = await Task.findByPk(task.id, {
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.status(201).json(taskWithRelations);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      status,
      priority,
      progress,
      startDate,
      endDate,
      estimatedHours,
      actualHours,
      dependencies,
      assignedTo
    } = req.body;

    const task = await Task.findByPk(id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // 1. Check Availability if assignee changed
    if (assignedTo && assignedTo !== task.assignedTo) {
      const activeTask = await Task.findOne({
        where: {
          assignedTo,
          status: { [Op.notIn]: ['completed', 'cancelled'] }
        }
      });

      if (activeTask) {
        return res.status(400).json({ error: 'User is already assigned to an active task' });
      }
    }

    // 2. Check Dependencies if status is changing to 'in-progress' or 'completed'
    if (status && (status === 'in-progress' || status === 'completed') && task.dependencies && task.dependencies.length > 0) {
      // Check if all dependencies are completed
      // dependencies is array of IDs
      const dependencyTasks = await Task.findAll({
        where: {
          id: { [Op.in]: task.dependencies }
        }
      });

      const incompleteDependencies = dependencyTasks.filter(t => t.status !== 'completed');
      if (incompleteDependencies.length > 0) {
        return res.status(400).json({
          error: `Cannot start task. Dependencies not completed: ${incompleteDependencies.map(t => t.name).join(', ')}`
        });
      }
    }

    await task.update({
      name,
      description,
      status,
      priority,
      progress,
      startDate,
      endDate,
      estimatedHours,
      actualHours,
      dependencies,
      assignedTo
    });

    // 3. Update Project End Date if needed
    if (endDate) {
      const project = await Project.findByPk(task.projectId);
      if (project && (!project.endDate || new Date(endDate) > new Date(project.endDate))) {
        await project.update({ endDate });
      }
    }

    const updatedTask = await Task.findByPk(id, {
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.json(updatedTask);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await Task.findByPk(id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await task.destroy();

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
};

exports.updateTaskDependencies = async (req, res) => {
  try {
    const { id } = req.params;
    const { dependencies } = req.body;

    const task = await Task.findByPk(id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await task.update({ dependencies });

    res.json(task);
  } catch (error) {
    console.error('Update dependencies error:', error);
    res.status(500).json({ error: 'Failed to update dependencies' });
  }
};

// Get tasks assigned to current user
exports.getMyTasks = async (req, res) => {
  try {
    const userId = req.user.id;

    const tasks = await Task.findAll({
      where: { assignedTo: userId },
      include: [
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name', 'color']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json(tasks);
  } catch (error) {
    console.error('Get my tasks error:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
};

// Submit a task
exports.submitTask = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { submissionDescription, submissionLinks } = req.body;

    const task = await Task.findByPk(id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check if user is assigned to this task
    if (task.assignedTo !== userId) {
      return res.status(403).json({ error: 'You are not assigned to this task' });
    }

    // Handle uploaded files
    const submissionFiles = req.files ? req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      mimetype: file.mimetype
    })) : [];

    // Parse links if it's a string
    let links = [];
    if (submissionLinks) {
      try {
        links = typeof submissionLinks === 'string' ? JSON.parse(submissionLinks) : submissionLinks;
      } catch (e) {
        links = [submissionLinks];
      }
    }

    // Update task with submission data
    await task.update({
      submissionStatus: 'submitted',
      submittedAt: new Date(),
      submissionDescription,
      submissionLinks: links,
      submissionFiles,
      status: 'review' // Automatically move to review status
    });

    const updatedTask = await Task.findByPk(id, {
      include: [
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.json(updatedTask);
  } catch (error) {
    console.error('Submit task error:', error);
    res.status(500).json({ error: 'Failed to submit task' });
  }
};

// Review a task submission (project managers only)
exports.reviewSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { approved, reviewNotes } = req.body;

    const task = await Task.findByPk(id, {
      include: [
        {
          model: Project,
          as: 'project'
        }
      ]
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check if task has been submitted
    if (task.submissionStatus !== 'submitted') {
      return res.status(400).json({ error: 'Task has not been submitted for review' });
    }

    // Check if user is a project manager for this project
    const project = task.project;
    const isManager = project.projectManagers.includes(userId) || project.ownerId === userId;

    if (!isManager) {
      return res.status(403).json({ error: 'Only project managers can review submissions' });
    }

    // Update task with review
    await task.update({
      submissionStatus: approved ? 'approved' : 'rejected',
      reviewedBy: userId,
      reviewedAt: new Date(),
      reviewNotes,
      status: approved ? 'completed' : 'in-progress', // If rejected, send back to in-progress
      progress: approved ? 100 : task.progress // Set to 100% if approved
    });

    const updatedTask = await Task.findByPk(id, {
      include: [
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.json(updatedTask);
  } catch (error) {
    console.error('Review submission error:', error);
    res.status(500).json({ error: 'Failed to review submission' });
  }
};

// Get submission files
exports.getSubmissionFiles = async (req, res) => {
  try {
    const { id, filename } = req.params;
    const path = require('path');
    const fs = require('fs');

    const task = await Task.findByPk(id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check if user has access to this task
    const userId = req.user.id;
    const userRole = req.user.role;
    
    if (task.assignedTo !== userId && userRole !== 'admin' && userRole !== 'manager') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const filePath = path.join(__dirname, '../uploads/submissions', filename);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.download(filePath);
  } catch (error) {
    console.error('Get submission file error:', error);
    res.status(500).json({ error: 'Failed to retrieve file' });
  }
};

const { Project, Task, Subtask, User } = require('../models');
const { Op } = require('sequelize');

exports.getAllProjects = async (req, res) => {
  try {
    const projects = await Project.findAll({
      include: [
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'name', 'email']
        },
        {
          model: Task,
          as: 'tasks',
          attributes: ['id', 'status', 'progress']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Add task statistics
    const projectsWithStats = projects.map(project => {
      const projectData = project.toJSON();
      const tasks = projectData.tasks || [];
      
      projectData.taskCount = tasks.length;
      projectData.completedTasks = tasks.filter(t => t.status === 'completed').length;
      projectData.averageProgress = tasks.length > 0
        ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length)
        : 0;
      
      return projectData;
    });

    res.json(projectsWithStats);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
};

exports.getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await Project.findByPk(id, {
      include: [
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'name', 'email']
        },
        {
          model: Task,
          as: 'tasks',
          include: [
            {
              model: User,
              as: 'assignee',
              attributes: ['id', 'name', 'email']
            },
            {
              model: Subtask,
              as: 'subtasks'
            }
          ]
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
};

exports.createProject = async (req, res) => {
  try {
    const { name, description, status, priority, startDate, endDate, color } = req.body;

    const project = await Project.create({
      name,
      description,
      status,
      priority,
      startDate,
      endDate,
      color,
      ownerId: req.user.id,
      projectManagers: [req.user.id] // Creator is the default project manager
    });

    const projectWithOwner = await Project.findByPk(project.id, {
      include: [
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'name', 'email']
        }
      ]
    });

    res.status(201).json(projectWithOwner);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, status, priority, startDate, endDate, color } = req.body;

    const project = await Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await project.update({
      name,
      description,
      status,
      priority,
      startDate,
      endDate,
      color
    });

    const updatedProject = await Project.findByPk(id, {
      include: [
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'name', 'email']
        }
      ]
    });

    res.json(updatedProject);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await project.destroy();

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
};

exports.getGanttData = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await Project.findByPk(id, {
      include: [
        {
          model: Task,
          as: 'tasks',
          include: [
            {
              model: User,
              as: 'assignee',
              attributes: ['id', 'name']
            }
          ]
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Format data for Gantt chart
    const ganttData = {
      project: {
        id: project.id,
        name: project.name,
        color: project.color
      },
      tasks: project.tasks.map(task => ({
        id: task.id,
        name: task.name,
        start: task.startDate,
        end: task.endDate,
        progress: task.progress,
        dependencies: task.dependencies || [],
        assignee: task.assignee ? task.assignee.name : null,
        status: task.status,
        priority: task.priority
      }))
    };

    res.json(ganttData);
  } catch (error) {
    console.error('Get Gantt data error:', error);
    res.status(500).json({ error: 'Failed to fetch Gantt data' });
  }
};

// Get project managers
exports.getProjectManagers = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Fetch manager details
    const managers = await User.findAll({
      where: {
        id: { [Op.in]: project.projectManagers || [] }
      },
      attributes: ['id', 'firstName', 'lastName', 'email']
    });

    const managersWithNames = managers.map(manager => ({
      ...manager.toJSON(),
      name: `${manager.firstName} ${manager.lastName}`
    }));

    res.json(managersWithNames);
  } catch (error) {
    console.error('Get project managers error:', error);
    res.status(500).json({ error: 'Failed to fetch project managers' });
  }
};

// Add project manager
exports.addProjectManager = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    const currentUserId = req.user.id;

    const project = await Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if current user is a project manager or owner
    const isManager = project.projectManagers.includes(currentUserId) || project.ownerId === currentUserId;
    
    if (!isManager) {
      return res.status(403).json({ error: 'Only project managers can add other managers' });
    }

    // Check if user exists
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user is already a manager
    if (project.projectManagers.includes(userId)) {
      return res.status(400).json({ error: 'User is already a project manager' });
    }

    // Add user to project managers
    const updatedManagers = [...project.projectManagers, userId];
    await project.update({ projectManagers: updatedManagers });

    res.json({ message: 'Project manager added successfully', projectManagers: updatedManagers });
  } catch (error) {
    console.error('Add project manager error:', error);
    res.status(500).json({ error: 'Failed to add project manager' });
  }
};

// Remove project manager
exports.removeProjectManager = async (req, res) => {
  try {
    const { id, userId } = req.params;
    const currentUserId = req.user.id;

    const project = await Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if current user is a project manager or owner
    const isManager = project.projectManagers.includes(currentUserId) || project.ownerId === currentUserId;
    
    if (!isManager) {
      return res.status(403).json({ error: 'Only project managers can remove other managers' });
    }

    // Prevent removing the owner
    if (parseInt(userId) === project.ownerId) {
      return res.status(400).json({ error: 'Cannot remove the project owner as a manager' });
    }

    // Check if user is a manager
    if (!project.projectManagers.includes(parseInt(userId))) {
      return res.status(400).json({ error: 'User is not a project manager' });
    }

    // Remove user from project managers
    const updatedManagers = project.projectManagers.filter(id => id !== parseInt(userId));
    
    // Ensure at least one manager remains
    if (updatedManagers.length === 0) {
      return res.status(400).json({ error: 'Cannot remove the last project manager' });
    }

    await project.update({ projectManagers: updatedManagers });

    res.json({ message: 'Project manager removed successfully', projectManagers: updatedManagers });
  } catch (error) {
    console.error('Remove project manager error:', error);
    res.status(500).json({ error: 'Failed to remove project manager' });
  }
};

// Helper function to check if user is a project manager
exports.isProjectManager = async (projectId, userId) => {
  const project = await Project.findByPk(projectId);
  if (!project) return false;
  return project.projectManagers.includes(userId) || project.ownerId === userId;
};

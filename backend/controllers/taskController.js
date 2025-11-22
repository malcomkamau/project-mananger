const { Task, Project, Subtask, User } = require('../models');

exports.getTasksByProject = async (req, res) => {
  try {
    const { projectId } = req.params;

    const tasks = await Task.findAll({
      where: { projectId },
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
      ],
      order: [['createdAt', 'ASC']]
    });

    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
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
          attributes: ['id', 'name', 'email']
        },
        {
          model: Subtask,
          as: 'subtasks',
          include: [
            {
              model: User,
              as: 'assignee',
              attributes: ['id', 'name', 'email']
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

    const taskWithRelations = await Task.findByPk(task.id, {
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'name', 'email']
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

    const updatedTask = await Task.findByPk(id, {
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'name', 'email']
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

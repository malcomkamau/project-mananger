const { Subtask, Task, User } = require('../models');

exports.getSubtasksByTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    const subtasks = await Subtask.findAll({
      where: { taskId },
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'name', 'email']
        }
      ],
      order: [['createdAt', 'ASC']]
    });

    res.json(subtasks);
  } catch (error) {
    console.error('Get subtasks error:', error);
    res.status(500).json({ error: 'Failed to fetch subtasks' });
  }
};

exports.createSubtask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { name, description, status, dueDate, assignedTo } = req.body;

    const subtask = await Subtask.create({
      name,
      description,
      status,
      dueDate,
      assignedTo,
      taskId
    });

    const subtaskWithRelations = await Subtask.findByPk(subtask.id, {
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'name', 'email']
        }
      ]
    });

    res.status(201).json(subtaskWithRelations);
  } catch (error) {
    console.error('Create subtask error:', error);
    res.status(500).json({ error: 'Failed to create subtask' });
  }
};

exports.updateSubtask = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, status, completed, dueDate, assignedTo } = req.body;

    const subtask = await Subtask.findByPk(id);

    if (!subtask) {
      return res.status(404).json({ error: 'Subtask not found' });
    }

    await subtask.update({
      name,
      description,
      status,
      completed,
      dueDate,
      assignedTo
    });

    const updatedSubtask = await Subtask.findByPk(id, {
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'name', 'email']
        }
      ]
    });

    res.json(updatedSubtask);
  } catch (error) {
    console.error('Update subtask error:', error);
    res.status(500).json({ error: 'Failed to update subtask' });
  }
};

exports.deleteSubtask = async (req, res) => {
  try {
    const { id } = req.params;

    const subtask = await Subtask.findByPk(id);

    if (!subtask) {
      return res.status(404).json({ error: 'Subtask not found' });
    }

    await subtask.destroy();

    res.json({ message: 'Subtask deleted successfully' });
  } catch (error) {
    console.error('Delete subtask error:', error);
    res.status(500).json({ error: 'Failed to delete subtask' });
  }
};

exports.toggleComplete = async (req, res) => {
  try {
    const { id } = req.params;

    const subtask = await Subtask.findByPk(id);

    if (!subtask) {
      return res.status(404).json({ error: 'Subtask not found' });
    }

    const newCompleted = !subtask.completed;
    await subtask.update({
      completed: newCompleted,
      status: newCompleted ? 'completed' : 'todo'
    });

    res.json(subtask);
  } catch (error) {
    console.error('Toggle complete error:', error);
    res.status(500).json({ error: 'Failed to toggle completion' });
  }
};

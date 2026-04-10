const { User, Task } = require('../models');
const { Op } = require('sequelize');

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber', 'role']
    });
    
    // Add virtual name field
    const usersWithNames = users.map(user => ({
      ...user.toJSON(),
      name: `${user.firstName} ${user.lastName}`
    }));

    res.json(usersWithNames);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

exports.getMyProfile = async (req, res) => {
  try {
    const id = req.user.id; // From auth middleware
    const user = await User.findByPk(id, {
      attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber', 'role', 'createdAt']
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate statistics
    const tasks = await Task.findAll({ where: { assignedTo: id } });
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    // On-time delivery logic
    const deliveredOnTime = tasks.filter(t => {
      return t.status === 'completed' && t.endDate && t.updatedAt <= t.endDate;
    }).length;
    
    const deliveredLate = tasks.filter(t => {
      return t.status === 'completed' && t.endDate && t.updatedAt > t.endDate;
    }).length;

    const neverDelivered = tasks.filter(t => {
      return t.status !== 'completed' && t.endDate && new Date() > t.endDate;
    }).length;

    res.json({
      user: {
        ...user.toJSON(),
        name: `${user.firstName} ${user.lastName}`
      },
      stats: {
        totalTasks,
        completedTasks,
        completionRate,
        deliveredOnTime,
        deliveredLate,
        neverDelivered
      }
    });
  } catch (error) {
    console.error('Get my profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

exports.getUserProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id, {
      attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber', 'role', 'createdAt']
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate statistics
    const tasks = await Task.findAll({ where: { assignedTo: id } });
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    // On-time delivery logic
    const deliveredOnTime = tasks.filter(t => {
      return t.status === 'completed' && t.endDate && t.updatedAt <= t.endDate;
    }).length;
    
    const deliveredLate = tasks.filter(t => {
      return t.status === 'completed' && t.endDate && t.updatedAt > t.endDate;
    }).length;

    const neverDelivered = tasks.filter(t => {
      return t.status !== 'completed' && t.endDate && new Date() > t.endDate;
    }).length;

    res.json({
      user: {
        ...user.toJSON(),
        name: `${user.firstName} ${user.lastName}`
      },
      stats: {
        totalTasks,
        completedTasks,
        completionRate,
        deliveredOnTime,
        deliveredLate,
        neverDelivered
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

exports.checkAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if user has any active task (not completed)
    const activeTask = await Task.findOne({
      where: {
        assignedTo: id,
        status: {
          [Op.notIn]: ['completed', 'cancelled'] // Assuming 'cancelled' exists or just 'completed'
        }
      }
    });

    res.json({
      available: !activeTask,
      currentTask: activeTask ? {
        id: activeTask.id,
        name: activeTask.name,
        endDate: activeTask.endDate
      } : null
    });
  } catch (error) {
    console.error('Check availability error:', error);
    res.status(500).json({ error: 'Failed to check availability' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id; // From auth middleware
    const { firstName, lastName, phoneNumber, email } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if email is being changed and if it's already taken
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ error: 'Email already in use' });
      }
    }

    await user.update({
      firstName: firstName || user.firstName,
      lastName: lastName || user.lastName,
      phoneNumber: phoneNumber || user.phoneNumber,
      email: email || user.email
    });

    res.json({
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Task = sequelize.define('Task', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('todo', 'in-progress', 'review', 'completed', 'blocked'),
    defaultValue: 'todo'
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
    defaultValue: 'medium'
  },
  progress: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 100
    },
    comment: 'Progress percentage (0-100)'
  },
  startDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  endDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  estimatedHours: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Estimated hours to complete'
  },
  actualHours: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Actual hours spent'
  },
  dependencies: {
    type: DataTypes.JSON,
    defaultValue: [],
    comment: 'Array of task IDs that this task depends on'
  },
  projectId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'projects',
      key: 'id'
    }
  },
  assignedTo: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  // Submission fields
  submissionStatus: {
    type: DataTypes.ENUM('not_submitted', 'submitted', 'approved', 'rejected'),
    defaultValue: 'not_submitted',
    comment: 'Status of task submission'
  },
  submittedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Timestamp when task was submitted'
  },
  submissionDescription: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'User submission notes/description'
  },
  submissionLinks: {
    type: DataTypes.JSON,
    defaultValue: [],
    comment: 'Array of URLs/links provided by user'
  },
  submissionFiles: {
    type: DataTypes.JSON,
    defaultValue: [],
    comment: 'Array of uploaded file paths'
  },
  reviewedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'Manager/admin who reviewed the submission'
  },
  reviewedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Timestamp when submission was reviewed'
  },
  reviewNotes: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Manager/admin feedback on submission'
  }
}, {
  tableName: 'tasks',
  timestamps: true
});

module.exports = Task;

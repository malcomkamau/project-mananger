import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import axios from '../utils/axios';
import TaskModal from '../components/TaskModal';
import SubtaskModal from '../components/SubtaskModal';
import { useModal } from '../context/ModalContext';
import { useToast } from '../context/ToastContext';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { confirm } = useModal();
  const toast = useToast();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('tasks'); // tasks, gantt
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showSubtaskModal, setShowSubtaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    fetchProjectDetails();
  }, [id]);

  const fetchProjectDetails = async () => {
    try {
      const [projectRes, tasksRes] = await Promise.all([
        axios.get(`/api/projects/${id}`),
        axios.get(`/api/tasks/projects/${id}/tasks`)
      ]);
      setProject(projectRes.data);
      setTasks(tasksRes.data);
    } catch (error) {
      console.error('Failed to fetch project details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = () => {
    setEditingTask(null);
    setShowTaskModal(true);
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setShowTaskModal(true);
  };

  const handleDeleteTask = async (taskId) => {
    const isConfirmed = await confirm(
      'Delete this task and all its subtasks?',
      'Delete Task',
      { confirmText: 'Delete', confirmButtonColor: 'red' }
    );

    if (!isConfirmed) return;

    try {
      await axios.delete(`/api/tasks/${taskId}`);
      toast.success('Task deleted successfully');
      fetchProjectDetails();
    } catch (error) {
      console.error('Failed to delete task:', error);
      toast.error('Failed to delete task');
    }
  };

  const handleAddSubtask = (task) => {
    setSelectedTask(task);
    setShowSubtaskModal(true);
  };

  const handleDeleteSubtask = async (subtaskId) => {
    const isConfirmed = await confirm(
      'Delete this subtask?',
      'Delete Subtask',
      { confirmText: 'Delete', confirmButtonColor: 'red' }
    );

    if (!isConfirmed) return;

    try {
      await axios.delete(`/api/subtasks/${subtaskId}`);
      toast.success('Subtask deleted successfully');
      fetchProjectDetails();
    } catch (error) {
      console.error('Failed to delete subtask:', error);
      toast.error('Failed to delete subtask');
    }
  };

  const toggleSubtaskComplete = async (subtaskId) => {
    try {
      await axios.patch(`/api/subtasks/${subtaskId}/toggle`);
      fetchProjectDetails();
    } catch (error) {
      console.error('Failed to toggle subtask:', error);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      todo: 'bg-slate-100 text-slate-600',
      'in-progress': 'bg-blue-50 text-blue-600',
      review: 'bg-purple-50 text-purple-600',
      completed: 'bg-emerald-50 text-emerald-600',
      blocked: 'bg-red-50 text-red-600',
    };
    return colors[status] || colors.todo;
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'bg-slate-100 text-slate-600',
      medium: 'bg-blue-50 text-blue-600',
      high: 'bg-orange-50 text-orange-600',
      critical: 'bg-red-50 text-red-600',
    };
    return colors[priority] || colors.medium;
  };

  const formatStatus = (status) => {
    return status.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (!project) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] text-center">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
            <svg className="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Project not found</h2>
          <p className="text-slate-500 mt-2 mb-6">The project you are looking for does not exist or has been deleted.</p>
          <Link
            to="/projects"
            className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-medium shadow-lg shadow-blue-200"
          >
            Back to Projects
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/projects')}
            className="group flex items-center gap-2 text-slate-500 hover:text-blue-600 mb-6 transition-colors"
          >
            <div className="p-1 rounded-lg group-hover:bg-blue-50 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </div>
            <span className="font-medium">Back to Projects</span>
          </button>

          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-6">
              <div className="w-20 h-20 rounded-2xl shrink-0 shadow-lg shadow-blue-100" style={{ backgroundColor: project.color }}></div>
              <div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">{project.name}</h1>
                <p className="text-lg text-slate-500 mt-2 max-w-2xl">{project.description}</p>
                <div className="flex flex-wrap items-center gap-3 mt-4">
                  <span className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wide uppercase ${getStatusColor(project.status)}`}>
                    {formatStatus(project.status)}
                  </span>
                  <span className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wide uppercase ${getPriorityColor(project.priority)}`}>
                    {project.priority}
                  </span>
                  <div className="flex items-center gap-2 text-sm text-slate-500 ml-2 pl-4 border-l border-slate-200">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>{new Date(project.startDate).toLocaleDateString()} - {new Date(project.endDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={handleCreateTask}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all duration-200 font-medium whitespace-nowrap"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Task
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200 mb-8">
          <nav className="flex gap-8">
            <button
              onClick={() => setActiveTab('tasks')}
              className={`pb-4 px-2 border-b-2 font-medium text-sm transition-all ${activeTab === 'tasks'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
            >
              Tasks ({tasks.length})
            </button>
            <Link
              to={`/gantt?project=${id}`}
              className="pb-4 px-2 border-b-2 border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 font-medium text-sm transition-all"
            >
              Gantt Chart
            </Link>
          </nav>
        </div>

        {/* Tasks List */}
        {tasks.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-16 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-900">No tasks yet</h3>
            <p className="mt-2 text-slate-500 max-w-sm mx-auto">Get started by creating a new task for this project.</p>
            <button
              onClick={handleCreateTask}
              className="mt-6 px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all duration-200 font-medium"
            >
              Create Task
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {tasks.map((task) => (
              <div key={task.id} className="group bg-white rounded-2xl shadow-sm border border-slate-100 hover:shadow-md hover:border-blue-100 transition-all duration-200 overflow-hidden">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{task.name}</h3>
                        <span className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold tracking-wide uppercase ${getStatusColor(task.status)}`}>
                          {formatStatus(task.status)}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold tracking-wide uppercase ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                      </div>
                      {task.description && (
                        <p className="text-slate-600 text-sm line-clamp-2">{task.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleEditTask(task)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                        title="Edit Task"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        title="Delete Task"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 mb-6">
                    {task.assignee && (
                      <Link 
                        to={`/profile/${task.assignee.id}`}
                        className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer"
                      >
                        <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold">
                          {task.assignee.firstName?.charAt(0)}
                        </div>
                        {task.assignee.firstName} {task.assignee.lastName}
                      </Link>
                    )}
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>{new Date(task.startDate).toLocaleDateString()} - {new Date(task.endDate).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between text-xs font-medium mb-2">
                      <span className="text-slate-500">Progress</span>
                      <span className="text-slate-900">{task.progress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${task.progress}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Subtasks */}
                  <div className="border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                        Subtasks
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs">
                          {task.subtasks?.length || 0}
                        </span>
                      </h4>
                      <button
                        onClick={() => handleAddSubtask(task)}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-all"
                      >
                        + Add Subtask
                      </button>
                    </div>

                    {task.subtasks && task.subtasks.length > 0 ? (
                      <div className="space-y-2">
                        {task.subtasks.map((subtask) => (
                          <div key={subtask.id} className="flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl transition-colors group/subtask border border-transparent hover:border-slate-100">
                            <div className="relative flex items-center">
                              <input
                                type="checkbox"
                                checked={subtask.completed}
                                onChange={() => toggleSubtaskComplete(subtask.id)}
                                className="peer w-5 h-5 text-blue-600 rounded-md border-slate-300 focus:ring-blue-500 cursor-pointer transition-all"
                              />
                            </div>
                            <span className={`flex-1 text-sm transition-colors ${subtask.completed ? 'line-through text-slate-400' : 'text-slate-700 font-medium'}`}>
                              {subtask.name}
                            </span>
                            <button
                              onClick={() => handleDeleteSubtask(subtask.id)}
                              className="text-slate-400 hover:text-red-600 opacity-0 group-hover/subtask:opacity-100 transition-all p-1 hover:bg-red-50 rounded-lg"
                              title="Delete Subtask"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        <p className="text-sm text-slate-500">No subtasks yet. Break this task down into smaller steps.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      {showTaskModal && (
        <TaskModal
          task={editingTask}
          project={project}
          onClose={(shouldRefresh) => {
            setShowTaskModal(false);
            setEditingTask(null);
            if (shouldRefresh) fetchProjectDetails();
          }}
        />
      )}

      {showSubtaskModal && selectedTask && (
        <SubtaskModal
          task={selectedTask}
          onClose={(shouldRefresh) => {
            setShowSubtaskModal(false);
            setSelectedTask(null);
            if (shouldRefresh) fetchProjectDetails();
          }}
        />
      )}
    </Layout>
  );
}

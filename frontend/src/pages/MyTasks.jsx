import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import TaskSubmissionModal from '../components/TaskSubmissionModal';
import axios from '../utils/axios';
import { useToast } from '../context/ToastContext';

export default function MyTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedTask, setSelectedTask] = useState(null);
  const [showSubmissionModal, setShowSubmissionModal] = useState(false);
  const toast = useToast();

  useEffect(() => {
    fetchMyTasks();
  }, []);

  const fetchMyTasks = async () => {
    try {
      const response = await axios.get('/api/tasks/my-tasks');
      setTasks(response.data);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      toast.error('Failed to fetch your tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitClick = (task) => {
    setSelectedTask(task);
    setShowSubmissionModal(true);
  };

  const handleModalClose = (refresh) => {
    setShowSubmissionModal(false);
    setSelectedTask(null);
    if (refresh) {
      fetchMyTasks();
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'todo': 'bg-slate-100 text-slate-600',
      'in-progress': 'bg-blue-100 text-blue-600',
      'review': 'bg-yellow-100 text-yellow-700',
      'completed': 'bg-green-100 text-green-600',
      'blocked': 'bg-red-100 text-red-600'
    };
    return colors[status] || 'bg-slate-100 text-slate-600';
  };

  const getSubmissionStatusColor = (status) => {
    const colors = {
      'not_submitted': 'bg-slate-100 text-slate-600',
      'submitted': 'bg-blue-100 text-blue-600',
      'approved': 'bg-green-100 text-green-600',
      'rejected': 'bg-red-100 text-red-600'
    };
    return colors[status] || 'bg-slate-100 text-slate-600';
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true;
    if (filter === 'active') return task.status !== 'completed';
    if (filter === 'submitted') return task.submissionStatus === 'submitted';
    if (filter === 'completed') return task.status === 'completed';
    return true;
  });

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight">My Tasks</h1>
          <p className="text-lg text-slate-500 mt-2">View and manage tasks assigned to you</p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-xl font-medium transition-all ${
              filter === 'all' 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            All Tasks ({tasks.length})
          </button>
          <button
            onClick={() => setFilter('active')}
            className={`px-4 py-2 rounded-xl font-medium transition-all ${
              filter === 'active' 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Active ({tasks.filter(t => t.status !== 'completed').length})
          </button>
          <button
            onClick={() => setFilter('submitted')}
            className={`px-4 py-2 rounded-xl font-medium transition-all ${
              filter === 'submitted' 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Submitted ({tasks.filter(t => t.submissionStatus === 'submitted').length})
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-4 py-2 rounded-xl font-medium transition-all ${
              filter === 'completed' 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Completed ({tasks.filter(t => t.status === 'completed').length})
          </button>
        </div>

        {/* Tasks List */}
        {filteredTasks.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-16 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-900">No tasks found</h3>
            <p className="mt-2 text-slate-500">You don't have any {filter !== 'all' ? filter : ''} tasks at the moment.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTasks.map((task) => (
              <div key={task.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 hover:shadow-md transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Link 
                        to={`/projects/${task.project.id}`}
                        className="text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        {task.project.name}
                      </Link>
                      <span className={`px-2 py-1 rounded-lg text-xs font-semibold uppercase ${getStatusColor(task.status)}`}>
                        {task.status}
                      </span>
                      <span className={`px-2 py-1 rounded-lg text-xs font-semibold uppercase ${getSubmissionStatusColor(task.submissionStatus)}`}>
                        {task.submissionStatus.replace('_', ' ')}
                      </span>
                    </div>
                    
                    <h3 className="text-lg font-bold text-slate-900 mb-1">{task.name}</h3>
                    
                    {task.description && (
                      <p className="text-sm text-slate-600 mb-3 line-clamp-2">{task.description}</p>
                    )}

                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      {task.priority && (
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
                          </svg>
                          <span className="capitalize">{task.priority}</span>
                        </span>
                      )}
                      {task.endDate && (
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          Due: {new Date(task.endDate).toLocaleDateString()}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                        </svg>
                        Progress: {task.progress}%
                      </span>
                    </div>

                    {/* Submission Info */}
                    {task.submissionStatus === 'submitted' && task.submittedAt && (
                      <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                        <p className="text-sm text-blue-700">
                          <span className="font-medium">Submitted:</span> {new Date(task.submittedAt).toLocaleString()}
                        </p>
                      </div>
                    )}

                    {task.submissionStatus === 'rejected' && task.reviewNotes && (
                      <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg">
                        <p className="text-sm text-red-700">
                          <span className="font-medium">Feedback:</span> {task.reviewNotes}
                        </p>
                      </div>
                    )}

                    {task.submissionStatus === 'approved' && (
                      <div className="mt-3 p-3 bg-green-50 border border-green-100 rounded-lg">
                        <p className="text-sm text-green-700 font-medium">✓ Task approved and completed!</p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    {(task.submissionStatus === 'not_submitted' || task.submissionStatus === 'rejected') && 
                     task.status !== 'completed' && (
                      <button
                        onClick={() => handleSubmitClick(task)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-medium shadow-lg shadow-blue-200 whitespace-nowrap"
                      >
                        {task.submissionStatus === 'rejected' ? 'Resubmit' : 'Submit Task'}
                      </button>
                    )}
                    <Link
                      to={`/projects/${task.project.id}`}
                      className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-all font-medium text-center"
                    >
                      View Project
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submission Modal */}
      {showSubmissionModal && selectedTask && (
        <TaskSubmissionModal
          task={selectedTask}
          onClose={handleModalClose}
        />
      )}
    </Layout>
  );
}

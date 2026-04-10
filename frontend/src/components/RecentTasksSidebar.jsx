import { useEffect, useState } from 'react';
import axios from '../utils/axios';
import { Link } from 'react-router-dom';

export default function RecentTasksSidebar() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecentTasks();
  }, []);

  const fetchRecentTasks = async () => {
    try {
      const response = await axios.get('/api/tasks/recent');
      setTasks(response.data);
    } catch (error) {
      console.error('Failed to fetch recent tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'text-slate-500',
      medium: 'text-blue-500',
      high: 'text-orange-500',
      critical: 'text-red-500',
    };
    return colors[priority] || colors.medium;
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    
    if (isToday) {
      return `Today ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="w-80 bg-white border-r border-slate-100 flex flex-col h-full shrink-0">
      <div className="p-6 border-b border-slate-100">
        <div className="flex items-center justify-between mb-6">
          <button className="p-2 hover:bg-slate-50 rounded-lg transition-colors">
            <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
            </svg>
          </button>
        </div>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Your recent tasks</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse">
                <div className="h-24 bg-slate-50 rounded-xl"></div>
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-sm">
            No recent tasks found
          </div>
        ) : (
          tasks.map(task => (
            <div key={task.id} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-all group cursor-pointer">
              <div className="flex justify-between items-start mb-2">
                <span className={`text-xs font-medium ${getPriorityColor(task.priority)}`}>
                  {task.priority?.charAt(0).toUpperCase() + task.priority?.slice(1)}
                </span>
                <button className="text-slate-300 hover:text-slate-500">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                  </svg>
                </button>
              </div>
              <h3 className="text-sm font-semibold text-slate-800 mb-1 group-hover:text-blue-600 transition-colors line-clamp-2">
                {task.name}
              </h3>
              <p className="text-xs text-slate-400 mb-3">
                {task.project?.name || 'No Project'}
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {formatTime(task.updatedAt)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

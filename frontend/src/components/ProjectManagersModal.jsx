import { useState, useEffect } from 'react';
import axios from '../utils/axios';
import { useToast } from '../context/ToastContext';

export default function ProjectManagersModal({ project, onClose }) {
  const [managers, setManagers] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    fetchManagers();
    fetchUsers();
  }, [project.id]);

  const fetchManagers = async () => {
    try {
      const response = await axios.get(`/api/projects/${project.id}/managers`);
      setManagers(response.data);
    } catch (error) {
      console.error('Failed to fetch managers:', error);
      toast.error('Failed to fetch project managers');
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/api/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const handleAddManager = async () => {
    if (!selectedUser) {
      toast.error('Please select a user');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`/api/projects/${project.id}/managers`, {
        userId: parseInt(selectedUser)
      });
      toast.success('Project manager added successfully');
      setSelectedUser('');
      fetchManagers();
    } catch (error) {
      console.error('Failed to add manager:', error);
      toast.error(error.response?.data?.error || 'Failed to add project manager');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveManager = async (userId) => {
    if (!confirm('Are you sure you want to remove this project manager?')) {
      return;
    }

    setLoading(true);
    try {
      await axios.delete(`/api/projects/${project.id}/managers/${userId}`);
      toast.success('Project manager removed successfully');
      fetchManagers();
    } catch (error) {
      console.error('Failed to remove manager:', error);
      toast.error(error.response?.data?.error || 'Failed to remove project manager');
    } finally {
      setLoading(false);
    }
  };

  // Filter out users who are already managers
  const availableUsers = users.filter(
    user => !managers.some(manager => manager.id === user.id)
  );

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-100">
        <div className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 px-8 py-5 flex items-center justify-between z-10">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Project Managers</h2>
            <p className="text-sm text-slate-500 mt-1">{project.name}</p>
          </div>
          <button 
            onClick={() => onClose(false)} 
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-8 space-y-6">
          {/* Add Manager Section */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-blue-900 mb-3">Add Project Manager</h3>
            <div className="flex gap-2">
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="flex-1 px-4 py-2 bg-white border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-slate-900"
                disabled={loading}
              >
                <option value="">Select a user...</option>
                {availableUsers.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
              <button
                onClick={handleAddManager}
                disabled={loading || !selectedUser}
                className="px-6 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium"
              >
                Add
              </button>
            </div>
          </div>

          {/* Current Managers List */}
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Current Managers ({managers.length})</h3>
            {managers.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                No project managers assigned yet
              </div>
            ) : (
              <div className="space-y-2">
                {managers.map(manager => (
                  <div key={manager.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                        {manager.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{manager.name}</p>
                        <p className="text-sm text-slate-500">{manager.email}</p>
                      </div>
                    </div>
                    {manager.id !== project.ownerId && (
                      <button
                        onClick={() => handleRemoveManager(manager.id)}
                        disabled={loading}
                        className="px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-all text-sm font-medium disabled:opacity-50"
                      >
                        Remove
                      </button>
                    )}
                    {manager.id === project.ownerId && (
                      <span className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium">
                        Owner
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-sm text-slate-600">
              <span className="font-semibold">Note:</span> Project managers can review and approve/reject task submissions. The project owner cannot be removed as a manager.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

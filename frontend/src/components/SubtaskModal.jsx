import { useState } from 'react';
import axios from '../utils/axios';
import { useModal } from '../context/ModalContext';
import { useToast } from '../context/ToastContext';
import { isNonWorkingDay, addWorkingDays } from '../utils/dateUtils';

export default function SubtaskModal({ task, onClose }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    dueDate: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { confirm } = useModal();
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // 1. Validate against Parent Task End Date
    if (task && task.endDate && formData.dueDate) {
      if (new Date(formData.dueDate) > new Date(task.endDate)) {
        toast.error('Subtask due date cannot exceed parent task end date');
        return;
      }
    }

    // 2. Check for Weekends/Holidays
    if (formData.dueDate) {
      if (isNonWorkingDay(formData.dueDate)) {
        const shouldAutoAdjust = await confirm(
          'The due date falls on a non-working day (weekend/holiday). Do you want to auto-adjust to the next working day?',
          'Non-working Day Detected',
          {
            confirmText: 'Auto Adjust',
            cancelText: 'Keep Date',
            confirmButtonColor: 'blue'
          }
        );

        if (shouldAutoAdjust) {
          // Find next working day
          const newDueDate = addWorkingDays(formData.dueDate, 1); // Add 1 working day effectively moves to next working day if current is non-working? No, addWorkingDays logic adds N working days.
          // We want to find the *next* working day.
          // Let's use a simple loop here or update helper. 
          // Actually, addWorkingDays(date, 0) in my helper might not work as expected if date is non-working.
          // Let's use a simple loop to find next working day.
          let nextWorking = new Date(formData.dueDate);
          while (isNonWorkingDay(nextWorking)) {
            nextWorking.setDate(nextWorking.getDate() + 1);
          }

          // Re-validate new due date against task end date
          if (task && task.endDate && nextWorking > new Date(task.endDate)) {
            toast.error('Auto-adjusted date would exceed parent task end date. Cannot adjust.');
            return;
          }

          const adjustedFormData = {
            ...formData,
            dueDate: nextWorking.toISOString().split('T')[0]
          };
          
          await submitSubtask(adjustedFormData);
          return;
        }
      }
    }

    await submitSubtask(formData);
  };

  const submitSubtask = async (data) => {
    setLoading(true);
    try {
      await axios.post(`/api/subtasks/tasks/${task.id}/subtasks`, data);
      toast.success('Subtask created successfully');
      onClose(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create subtask');
      toast.error('Failed to create subtask');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 transition-all duration-300">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100">
        <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between bg-white/80 backdrop-blur-md rounded-t-2xl">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Add Subtask</h2>
          <button 
            onClick={() => onClose(false)} 
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
              <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Subtask Name <span className="text-red-500">*</span></label>
            <input
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:bg-white focus:border-blue-500 outline-none transition-all placeholder-slate-400 text-slate-900"
              placeholder="Enter subtask name"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
            <textarea
              name="description"
              rows={2}
              value={formData.description}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:bg-white focus:border-blue-500 outline-none transition-all resize-none placeholder-slate-400 text-slate-900"
              placeholder="Optional description..."
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Due Date</label>
            <input
              type="date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:bg-white focus:border-blue-500 outline-none transition-all text-slate-900"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onClose(false)}
              className="px-6 py-2.5 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 hover:text-slate-900 transition-all font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium shadow-lg shadow-blue-200"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating...
                </span>
              ) : (
                'Create Subtask'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

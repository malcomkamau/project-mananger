import { useState } from 'react';
import axios from '../utils/axios';
import { useToast } from '../context/ToastContext';

export default function SubmissionReviewModal({ task, onClose }) {
  const [reviewNotes, setReviewNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleReview = async (approved) => {
    if (!approved && !reviewNotes.trim()) {
      toast.error('Please provide feedback when rejecting a submission');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`/api/tasks/${task.id}/review`, {
        approved,
        reviewNotes: reviewNotes.trim()
      });
      
      toast.success(approved ? 'Submission approved!' : 'Submission rejected');
      onClose(true);
    } catch (error) {
      console.error('Review error:', error);
      toast.error(error.response?.data?.error || 'Failed to review submission');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-slate-100">
        <div className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 px-8 py-5 flex items-center justify-between z-10">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Review Submission</h2>
            <p className="text-sm text-slate-500 mt-1">{task.name}</p>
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
          {/* Task Info */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-blue-900 mb-2">Task Information</h3>
            <div className="text-sm text-blue-700 space-y-1">
              <p><span className="font-medium">Project:</span> {task.project?.name}</p>
              <p><span className="font-medium">Assigned to:</span> {task.assignee?.firstName} {task.assignee?.lastName}</p>
              <p><span className="font-medium">Submitted:</span> {new Date(task.submittedAt).toLocaleString()}</p>
            </div>
          </div>

          {/* Submission Description */}
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Submission Notes</h3>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <p className="text-slate-700 whitespace-pre-wrap">{task.submissionDescription || 'No description provided'}</p>
            </div>
          </div>

          {/* Submission Links */}
          {task.submissionLinks && task.submissionLinks.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Links</h3>
              <div className="space-y-2">
                {task.submissionLinks.map((link, index) => (
                  <a
                    key={index}
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-all text-blue-600 hover:text-blue-700"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    <span className="text-sm truncate">{link}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Submission Files */}
          {task.submissionFiles && task.submissionFiles.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Attached Files</h3>
              <div className="space-y-2">
                {task.submissionFiles.map((file, index) => (
                  <a
                    key={index}
                    href={`/api/tasks/${task.id}/files/${file.filename}`}
                    download
                    className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-all"
                  >
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <div>
                        <p className="text-sm font-medium text-slate-700">{file.originalName}</p>
                        <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                    <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Review Notes */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Review Feedback {!reviewNotes.trim() && <span className="text-slate-400 font-normal">(Required for rejection)</span>}
            </label>
            <textarea
              rows={4}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:bg-white focus:border-blue-500 outline-none transition-all resize-none placeholder-slate-400 text-slate-900"
              placeholder="Provide feedback to the user (required if rejecting)..."
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onClose(false)}
              className="px-6 py-2.5 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 hover:text-slate-900 transition-all font-medium"
            >
              Cancel
            </button>
            <button
              onClick={() => handleReview(false)}
              disabled={loading}
              className="px-6 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium"
            >
              {loading ? 'Processing...' : 'Reject'}
            </button>
            <button
              onClick={() => handleReview(true)}
              disabled={loading}
              className="px-8 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium shadow-lg shadow-green-200"
            >
              {loading ? 'Processing...' : 'Approve'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

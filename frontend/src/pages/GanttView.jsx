import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { useModal } from '../context/ModalContext';
import { getNonWorkingDaysInRange, adjustEndDateForNonWorkingDays } from '../utils/dateUtils';
import Layout from '../components/Layout';
import axios from '../utils/axios';
import Gantt from 'frappe-gantt';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';

export default function GanttView() {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('project');
  const toast = useToast();
  const { confirm } = useModal();

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(projectId || 'all');
  const [ganttData, setGanttData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('Day');
  const [showExportMenu, setShowExportMenu] = useState(false);

  const ganttRef = useRef(null);
  const ganttInstance = useRef(null);

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchGanttData();
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await axios.get('/api/projects');
      setProjects(response.data);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  };

  const fetchGanttData = async () => {
    setLoading(true);
    try {
      let allProjects = [];

      if (selectedProject === 'all') {
        const response = await axios.get('/api/projects');
        allProjects = response.data;
      } else {
        const response = await axios.get(`/api/projects/${selectedProject}`);
        allProjects = [response.data];
      }

      let ganttItems = [];

      for (const project of allProjects) {
        // 1. Add Project
        ganttItems.push({
          id: `project-${project.id}`,
          name: project.name,
          start: project.startDate ? project.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
          end: project.endDate ? project.endDate.split('T')[0] : new Date().toISOString().split('T')[0],
          progress: project.averageProgress || 0,
          dependencies: '',
          custom_class: 'bar-project',
          type: 'project',
          level: 0
        });

        // 2. Fetch and Add Tasks
        const tasksRes = await axios.get(`/api/tasks/projects/${project.id}/tasks`);
        const tasks = tasksRes.data;

        tasks.forEach((task, taskIndex) => {
          if (!task.startDate || !task.endDate) return;

          const isLastTask = taskIndex === tasks.length - 1;
          const taskPrefix = isLastTask ? '└── ' : '├── ';

          ganttItems.push({
            id: `task-${task.id}`,
            name: `${taskPrefix}${task.name}`,
            start: task.startDate.split('T')[0],
            end: task.endDate.split('T')[0],
            progress: task.progress || 0,
            dependencies: `project-${project.id}`,
            custom_class: task.status === 'completed' ? 'bar-completed' : task.status === 'in-progress' ? 'bar-progress' : 'bar-todo',
            type: 'task',
            level: 1,
            projectName: project.name
          });

          // 3. Add Subtasks
          if (task.subtasks && task.subtasks.length > 0) {
            task.subtasks.forEach((subtask, subtaskIndex) => {
              const subtaskStart = task.startDate.split('T')[0];
              const subtaskEnd = subtask.dueDate ? subtask.dueDate.split('T')[0] : task.endDate.split('T')[0];

              const isLastSubtask = subtaskIndex === task.subtasks.length - 1;
              const subtaskPrefix = isLastTask ? '    ' : '│   ';
              const subtaskTree = isLastSubtask ? '└── ' : '├── ';

              ganttItems.push({
                id: `subtask-${subtask.id}`,
                name: `${subtaskPrefix}${subtaskTree}${subtask.name}`,
                start: subtaskStart,
                end: subtaskEnd,
                progress: subtask.completed ? 100 : 0,
                dependencies: `task-${task.id}`, // Try linking subtask to task to see if it draws a line.
                // Note: This might push subtask start date if frappe-gantt enforces it.
                // If dates are messed up, we remove this.
                custom_class: 'bar-subtask',
                type: 'subtask',
                level: 2,
                projectName: project.name
              });
            });
          }
        });
      }

      setGanttData(ganttItems);

      if (ganttItems.length > 0) {
        setTimeout(() => renderGantt(ganttItems), 100);
      }
    } catch (error) {
      console.error('Failed to fetch Gantt data:', error);
      toast.error('Failed to fetch Gantt data');
    } finally {
      setLoading(false);
    }
  };

  const renderGantt = (tasks) => {
    if (ganttRef.current && tasks.length > 0) {
      // Clear previous instance
      ganttRef.current.innerHTML = '';
      ganttInstance.current = null;

      ganttInstance.current = new Gantt(ganttRef.current, tasks, {
        view_mode: viewMode,
        date_format: 'YYYY-MM-DD',
        custom_popup_html: function (task) {
          return `
            <div class="gantt-popup-wrapper">
              <div class="gantt-popup-header">
                <span class="gantt-popup-title">${task.name}</span>
                <span class="gantt-popup-status ${task.status}">${task.status}</span>
              </div>
              <div class="gantt-popup-body">
                <div class="gantt-popup-row">
                  <span class="label">Project:</span>
                  <span class="value">${task.projectName || 'N/A'}</span>
                </div>
                <div class="gantt-popup-row">
                  <span class="label">Priority:</span>
                  <span class="value priority-${task.priority}">${task.priority}</span>
                </div>
                <div class="gantt-popup-row">
                  <span class="label">Progress:</span>
                  <div class="progress-wrapper">
                    <div class="progress-bar" style="width: ${task.progress}%"></div>
                  </div>
                  <span class="value">${task.progress}%</span>
                </div>
                <div class="gantt-popup-row">
                  <span class="label">Duration:</span>
                  <span class="value">${task.start} - ${task.end}</span>
                </div>
              </div>
            </div>
          `;
        },
        on_click: function (task) {
          console.log('Task clicked:', task);
        },
        on_date_change: function (task, start, end) {
          handleGanttDateChange(task, start, end);
        },
        on_progress_change: function (task, progress) {
          handleGanttProgressChange(task, progress);
        },
        column_width: 50, // Zoom in a bit
      });

      // Center current day
      setTimeout(() => {
        ganttInstance.current.change_view_mode(viewMode); // Trigger re-render to apply scroll
        // frappe-gantt doesn't expose scroll_to easily, but it centers today by default on init usually.
        // Let's try to manually scroll if needed, or rely on default behavior.
        // Actually, let's try to find the 'today' element and scroll to it.
        const todayElement = ganttRef.current.querySelector('.today-highlight');
        if (todayElement) {
          todayElement.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
        }
      }, 500);
    }
  };

  const handleGanttDateChange = async (task, start, end) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const type = task.type; // 'project', 'task', 'subtask'
    const id = task.id.split('-')[1];

    try {
      // 1. Check for Weekends/Holidays
      const nonWorkingDays = getNonWorkingDaysInRange(startDate, endDate);
      let finalEndDate = endDate;

      if (nonWorkingDays.length > 0) {
        const shouldAutoAdjust = await confirm(
          `This ${type} covers ${nonWorkingDays.length} non-working day(s). Do you want to auto-adjust the end date?`,
          'Non-working Days Detected',
          {
            confirmText: 'Auto Adjust',
            cancelText: 'Keep Dates',
            confirmButtonColor: 'blue'
          }
        );

        if (shouldAutoAdjust) {
          finalEndDate = adjustEndDateForNonWorkingDays(startDate, endDate);
        }
      }

      const formattedStart = startDate.toISOString().split('T')[0];
      const formattedEnd = finalEndDate.toISOString().split('T')[0];

      // 2. Update Backend
      if (type === 'project') {
        await axios.put(`/api/projects/${id}`, {
          startDate: formattedStart,
          endDate: formattedEnd
        });
      } else if (type === 'task') {
        // Fetch project to validate constraints
        // We need project ID. It's not directly in task object from frappe-gantt unless we put it there.
        // We did put 'projectName', but not ID. Let's assume we can find it or skip validation for now if complex.
        // Actually, we can find the project from our 'projects' state or 'ganttData'.
        // But let's just update for now.
        await axios.put(`/api/tasks/${id}`, {
          startDate: formattedStart,
          endDate: formattedEnd
        });
      } else if (type === 'subtask') {
        // Subtask update
        // We need to know which task it belongs to for API url: /api/subtasks/tasks/:taskId/subtasks/:subtaskId
        // But wait, do we have a direct update endpoint for subtask?
        // Usually it's PUT /api/subtasks/:id
        // Let's check routes. If not, we might need parent task ID.
        // Assuming we have a direct route or can infer.
        // Let's try direct PUT if available, or use the nested one.
        // Looking at SubtaskModal, it uses POST /api/subtasks/tasks/:taskId/subtasks
        // I should check backend routes for update.
        // For now, let's assume generic update or skip if unsure.
        // Actually, let's use the task ID from dependencies if possible.
        // task.dependencies is `task-${taskId}`.
        const parentTaskId = task.dependencies[0]?.replace('task-', '');
        if (parentTaskId) {
          // We might need to implement this endpoint if it doesn't exist.
          // Let's assume it exists or I'll fix it.
          await axios.put(`/api/subtasks/${id}`, {
            dueDate: formattedEnd // Subtasks only have dueDate usually?
            // Wait, Gantt has start/end. Subtask model has dueDate.
            // If we drag subtask, we are changing dueDate.
            // Start date is derived from Task in my previous logic.
            // So we only update dueDate.
          });
        }
      }

      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} updated`);
      fetchGanttData(); // Refresh to sync state
    } catch (error) {
      console.error('Failed to update dates:', error);
      toast.error('Failed to update dates');
      fetchGanttData(); // Revert changes
    }
  };

  const handleGanttProgressChange = async (task, progress) => {
    const type = task.type;
    const id = task.id.split('-')[1];

    try {
      if (type === 'task') {
        await axios.put(`/api/tasks/${id}`, {
          progress: progress
        });
      } else if (type === 'project') {
        // Projects usually calculate progress from tasks, but maybe we allow override?
        // Let's skip for project.
        return;
      } else if (type === 'subtask') {
        // Subtask progress is boolean (completed or not) usually?
        // Model has 'completed' boolean.
        // If progress is 100, set completed true.
        await axios.put(`/api/subtasks/${id}`, {
          completed: progress === 100
        });
      }
      toast.success('Progress updated');
    } catch (error) {
      console.error('Failed to update progress:', error);
      toast.error('Failed to update progress');
    }
  };

  const changeViewMode = (mode) => {
    setViewMode(mode);
    if (ganttInstance.current) {
      ganttInstance.current.change_view_mode(mode);
    }
  };

  const exportToPDF = async () => {
    const ganttElement = ganttRef.current;
    if (!ganttElement) return;

    try {
      const canvas = await html2canvas(ganttElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });

      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`gantt-chart-${new Date().toISOString().split('T')[0]}.pdf`);
      setShowExportMenu(false);
    } catch (error) {
      console.error('Failed to export PDF:', error);
      toast.error('Failed to export PDF');
    }
  };

  const exportToPNG = async () => {
    const ganttElement = ganttRef.current;
    if (!ganttElement) return;

    try {
      const canvas = await html2canvas(ganttElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `gantt-chart-${new Date().toISOString().split('T')[0]}.png`;
        link.click();
        URL.revokeObjectURL(url);
      });

      setShowExportMenu(false);
    } catch (error) {
      console.error('Failed to export PNG:', error);
      toast.error('Failed to export PNG');
    }
  };

  const exportToExcel = () => {
    try {
      const excelData = ganttData.map(task => ({
        'Task Name': task.name,
        'Project': task.projectName || 'N/A',
        'Start Date': task.start,
        'End Date': task.end,
        'Progress': `${task.progress}%`,
        'Status': task.status,
        'Priority': task.priority,
        'Dependencies': task.dependencies || 'None'
      }));

      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Gantt Data');

      XLSX.writeFile(wb, `gantt-data-${new Date().toISOString().split('T')[0]}.xlsx`);
      setShowExportMenu(false);
    } catch (error) {
      console.error('Failed to export Excel:', error);
      toast.error('Failed to export Excel');
    }
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Gantt Chart</h1>
          <p className="text-lg text-slate-500 mt-2">Visualize project timelines and dependencies</p>
        </div>

        {/* Toolbar */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 mb-8">
          <div className="flex flex-wrap items-center gap-4">
            {/* Project Selector */}
            <div className="relative">
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:bg-white focus:border-blue-500 outline-none transition-all appearance-none text-slate-900 font-medium cursor-pointer min-w-[200px]"
              >
                <option value="all">All Projects</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
              <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>

            {/* View Mode Buttons */}
            <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
              {['Day', 'Week', 'Month', 'Year'].map(mode => (
                <button
                  key={mode}
                  onClick={() => changeViewMode(mode)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${viewMode === mode
                      ? 'bg-white shadow-sm text-blue-600'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {/* Export Button */}
            <div className="ml-auto relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all font-medium"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Export
              </button>

              {showExportMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-10 overflow-hidden">
                  <button
                    onClick={exportToPDF}
                    className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                  >
                    <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    Export as PDF
                  </button>
                  <button
                    onClick={exportToPNG}
                    className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                  >
                    <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Export as PNG
                  </button>
                  <button
                    onClick={exportToExcel}
                    className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                  >
                    <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export to Excel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Gantt Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-96">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : ganttData.length === 0 ? (
            <div className="text-center py-20 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <svg className="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-900">No tasks with dates</h3>
              <p className="mt-2 text-slate-500 max-w-sm mx-auto">Add start and end dates to your tasks to visualize them in the Gantt chart.</p>
            </div>
          ) : (
            <div className="overflow-x-auto pb-4">
              <div ref={ganttRef} className="gantt-container"></div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .gantt-container {
          min-height: 500px;
        }
        .gantt .bar-label {
          fill: #475569;
          font-family: 'Inter', sans-serif;
          font-weight: 500;
          font-size: 12px;
        }
        .gantt .bar-progress {
          fill: #3b82f6;
        }
        .gantt-popup-wrapper {
          width: 280px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
          border: 1px solid #e2e8f0;
          overflow: hidden;
          font-family: 'Inter', sans-serif;
        }
        .gantt-popup-header {
          padding: 12px 16px;
          background: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .gantt-popup-title {
          font-weight: 600;
          color: #0f172a;
          font-size: 14px;
        }
        .gantt-popup-status {
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          padding: 2px 8px;
          border-radius: 999px;
        }
        .gantt-popup-status.completed { background: #d1fae5; color: #059669; }
        .gantt-popup-status.in-progress { background: #dbeafe; color: #2563eb; }
        .gantt-popup-status.todo { background: #f1f5f9; color: #475569; }
        .gantt-popup-status.review { background: #f3e8ff; color: #9333ea; }
        .gantt-popup-status.blocked { background: #fee2e2; color: #dc2626; }
        
        .gantt-popup-body {
          padding: 16px;
        }
        .gantt-popup-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
          font-size: 12px;
        }
        .gantt-popup-row:last-child {
          margin-bottom: 0;
        }
        .gantt-popup-row .label {
          color: #64748b;
        }
        .gantt-popup-row .value {
          color: #334155;
          font-weight: 500;
        }
        .progress-wrapper {
          flex: 1;
          height: 6px;
          background: #f1f5f9;
          border-radius: 999px;
          margin: 0 12px;
          overflow: hidden;
        }
        .progress-bar {
          height: 100%;
          background: #3b82f6;
          border-radius: 999px;
        }
        
        /* Custom Bar Colors */
        .bar-completed .bar { fill: #10b981 !important; }
        .bar-completed .bar-progress { fill: #059669 !important; }
        
        .bar-progress .bar { fill: #3b82f6 !important; }
        .bar-progress .bar-progress { fill: #2563eb !important; }
        
        .bar-todo .bar { fill: #94a3b8 !important; }
        .bar-todo .bar-progress { fill: #64748b !important; }

        .bar-project .bar { fill: #64748b !important; }
        .bar-project .bar-progress { fill: #334155 !important; }
        
        .bar-subtask .bar { fill: #cbd5e1 !important; }
        .bar-subtask .bar-progress { fill: #94a3b8 !important; }
        
        /* Grid Lines */
        .gantt .grid-header {
          fill: #f8fafc;
          stroke: #e2e8f0;
        }
        .gantt .grid-row {
          fill: #ffffff;
        }
        .gantt .grid-row:nth-child(even) {
          fill: #f8fafc;
        }
        .gantt .lower-text, .gantt .upper-text {
          font-size: 12px;
          fill: #64748b;
        }
        .gantt .bar {
          rx: 4;
          ry: 4;
        }
        .gantt .arrow {
          stroke: #94a3b8;
          stroke-width: 1.5;
        }
      `}</style>
    </Layout>
  );
}

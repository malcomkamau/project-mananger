import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { useModal } from '../context/ModalContext';
import { getNonWorkingDaysInRange, adjustEndDateForNonWorkingDays } from '../utils/dateUtils';
import Layout from '../components/Layout';
import RecentTasksSidebar from '../components/RecentTasksSidebar';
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
  const [viewMode, setViewMode] = useState('Week'); // Default to Week as per design
  const [showExportMenu, setShowExportMenu] = useState(false);

  const ganttRef = useRef(null);
  const ganttInstance = useRef(null);
  const containerRef = useRef(null);
  const leftPanelRef = useRef(null);
  const [tasksMap, setTasksMap] = useState({}); // Map to store task details for the left column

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
      let tMap = {};

      for (const project of allProjects) {
        // 1. Add Project
        const projectId = `project-${project.id}`;
        tMap[projectId] = {
          id: projectId,
          name: project.name,
          type: 'project',
          icon: project.icon || 'layer-group', // Placeholder icon name
          color: project.color || '#3b82f6'
        };

        ganttItems.push({
          id: projectId,
          name: project.name,
          start: project.startDate ? project.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
          end: project.endDate ? project.endDate.split('T')[0] : new Date().toISOString().split('T')[0],
          progress: project.averageProgress || 0,
          dependencies: '',
          custom_class: 'bar-project',
          type: 'project'
        });

        // 2. Fetch and Add Tasks
        const tasksRes = await axios.get(`/api/tasks/projects/${project.id}/tasks`);
        const tasks = tasksRes.data;

        tasks.forEach((task) => {
          if (!task.startDate || !task.endDate) return;

          const taskId = `task-${task.id}`;
          tMap[taskId] = {
            id: taskId,
            name: task.name,
            type: 'task',
            assignee: task.assignee,
            priority: task.priority,
            status: task.status,
            projectColor: project.color
          };

          ganttItems.push({
            id: taskId,
            name: task.name,
            start: task.startDate.split('T')[0],
            end: task.endDate.split('T')[0],
            progress: task.progress || 0,
            dependencies: `project-${project.id}`,
            custom_class: `bar-task priority-${task.priority}`,
            type: 'task',
            assignee: task.assignee // Pass assignee to use in render
          });

          // 3. Add Subtasks
          if (task.subtasks && task.subtasks.length > 0) {
            task.subtasks.forEach((subtask) => {
              const subtaskId = `subtask-${subtask.id}`;
              const subtaskStart = task.startDate.split('T')[0];
              const subtaskEnd = subtask.dueDate ? subtask.dueDate.split('T')[0] : task.endDate.split('T')[0];

              tMap[subtaskId] = {
                id: subtaskId,
                name: subtask.name,
                type: 'subtask',
                assignee: subtask.assignee,
                priority: task.priority, // Inherit
                status: subtask.completed ? 'completed' : 'todo'
              };

              ganttItems.push({
                id: subtaskId,
                name: subtask.name,
                start: subtaskStart,
                end: subtaskEnd,
                progress: subtask.completed ? 100 : 0,
                dependencies: taskId,
                custom_class: 'bar-subtask',
                type: 'subtask'
              });
            });
          }
        });
      }

      setTasksMap(tMap);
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
      ganttRef.current.innerHTML = '';
      ganttInstance.current = null;

      ganttInstance.current = new Gantt(ganttRef.current, tasks, {
        view_mode: viewMode,
        date_format: 'YYYY-MM-DD',
        popup_trigger: 'click', // Disable hover popup to use our own or just click
        on_click: (task) => {
           console.log('Clicked', task);
        },
        on_date_change: (task, start, end) => {
          handleGanttDateChange(task, start, end);
        },
        on_progress_change: (task, progress) => {
          handleGanttProgressChange(task, progress);
        },
        column_width: 50,
        header_height: 60,
        bar_height: 36,
        padding: 24, // Total row height = 36 + 24 = 60px
      });

      enhanceGanttVisuals(tasks);
    }
  };

  const enhanceGanttVisuals = (tasks) => {
    // 1. Add Avatars to bars
    setTimeout(() => {
        const bars = ganttRef.current.querySelectorAll('.bar-group');
        bars.forEach(bar => {
            const taskId = bar.getAttribute('data-id');
            const taskData = tasks.find(t => t.id === taskId);
            
            if (taskData && taskData.assignee) {
                // Create foreignObject for avatar
                const rect = bar.querySelector('.bar');
                if (rect) {
                    const x = parseFloat(rect.getAttribute('x'));
                    const y = parseFloat(rect.getAttribute('y'));
                    const width = parseFloat(rect.getAttribute('width'));
                    const height = parseFloat(rect.getAttribute('height'));

                    // Check if width is enough for avatar
                    if (width > 30) {
                        const avatarSize = 24;
                        const avatarX = x + 6; // Padding left
                        const avatarY = y + (height - avatarSize) / 2;

                        const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
                        img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', `https://ui-avatars.com/api/?name=${taskData.assignee.firstName}+${taskData.assignee.lastName}&background=random&color=fff`);
                        img.setAttribute('x', avatarX);
                        img.setAttribute('y', avatarY);
                        img.setAttribute('width', avatarSize);
                        img.setAttribute('height', avatarSize);
                        img.setAttribute('class', 'bar-avatar');
                        img.style.clipPath = 'circle(50%)';
                        
                        // Append to bar group
                        bar.appendChild(img);
                        
                        // Move label if needed
                        const label = bar.querySelector('.bar-label');
                        if (label) {
                            label.setAttribute('x', x + 36); // Shift label
                        }
                    }
                }
            }
        });

        // 2. Highlight Current Day Line
        // Frappe Gantt has a 'today-highlight' path, we can style it via CSS
    }, 100);
  };

  const handleGanttDateChange = async (task, start, end) => {
    // ... (Keep existing logic)
    const startDate = new Date(start);
    const endDate = new Date(end);
    const type = task.type; 
    const id = task.id.split('-')[1];

    try {
      const nonWorkingDays = getNonWorkingDaysInRange(startDate, endDate);
      let finalEndDate = endDate;

      if (nonWorkingDays.length > 0) {
        const shouldAutoAdjust = await confirm(
          `This ${type} covers ${nonWorkingDays.length} non-working day(s). Do you want to auto-adjust the end date?`,
          'Non-working Days Detected',
          { confirmText: 'Auto Adjust', cancelText: 'Keep Dates', confirmButtonColor: 'blue' }
        );
        if (shouldAutoAdjust) finalEndDate = adjustEndDateForNonWorkingDays(startDate, endDate);
      }

      const formattedStart = startDate.toISOString().split('T')[0];
      const formattedEnd = finalEndDate.toISOString().split('T')[0];

      if (type === 'project') {
        await axios.put(`/api/projects/${id}`, { startDate: formattedStart, endDate: formattedEnd });
      } else if (type === 'task') {
        await axios.put(`/api/tasks/${id}`, { startDate: formattedStart, endDate: formattedEnd });
      } else if (type === 'subtask') {
         // Subtask update logic if needed
      }

      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} updated`);
      fetchGanttData(); 
    } catch (error) {
      console.error('Failed to update dates:', error);
      toast.error('Failed to update dates');
      fetchGanttData(); 
    }
  };

  const handleGanttProgressChange = async (task, progress) => {
    // ... (Keep existing logic)
    const type = task.type;
    const id = task.id.split('-')[1];
    try {
      if (type === 'task') {
        await axios.put(`/api/tasks/${id}`, { progress });
      } else if (type === 'subtask') {
        await axios.put(`/api/subtasks/${id}`, { completed: progress === 100 });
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
      enhanceGanttVisuals(ganttData);
    }
  };

  // ... (Keep export functions)
  const exportToPDF = async () => { /* ... */ };
  const exportToPNG = async () => { /* ... */ };
  const exportToExcel = () => { /* ... */ };

  return (
    <Layout>
      <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-white">
        {/* Sidebar */}
        <RecentTasksSidebar />

        {/* Main Gantt Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header Toolbar */}
          <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white z-10">
             <div>
                 <h1 className="text-2xl font-bold text-slate-900">Project Timeline</h1>
                 <p className="text-sm text-slate-500 mt-1">Manage tasks and dependencies</p>
             </div>
             
             <div className="flex items-center gap-4">
                {/* View Mode */}
                <div className="flex bg-slate-100 rounded-lg p-1">
                    {['Day', 'Week', 'Month'].map(mode => (
                        <button
                            key={mode}
                            onClick={() => changeViewMode(mode)}
                            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                                viewMode === mode ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            {mode}
                        </button>
                    ))}
                </div>
                
                {/* Project Selector */}
                 <select
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="all">All Projects</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
             </div>
          </div>

          {/* Split Pane: Left Axis + Gantt */}
          <div className="flex-1 flex overflow-hidden relative">
             {/* Left Axis (Project/Task Names) */}
             <div className="w-64 shrink-0 border-r border-slate-100 bg-white overflow-hidden flex flex-col">
                {/* Header Spacer to align with Gantt Header */}
                <div className="h-[60px] border-b border-slate-100 bg-slate-50 flex items-center px-6 font-semibold text-sm text-slate-500">
                    Project Name
                </div>
                
                {/* Rows Container - Sync Scroll */}
                <div className="flex-1 overflow-hidden relative">
                    <div 
                        ref={leftPanelRef}
                        className="absolute top-0 left-0 w-full"
                        // style={{ transform: `translateY(-${containerRef.current?.scrollTop || 0}px)` }} // Handled by scroll event
                    >
                        {ganttData.map((item) => {
                            const meta = tasksMap[item.id];
                            if (!meta) return null;
                            
                            return (
                                <div 
                                    key={item.id} 
                                    className="h-[60px] border-b border-slate-50 flex items-center px-6 hover:bg-slate-50 transition-colors group"
                                >
                                    {meta.type === 'project' && (
                                        <div className="flex items-center gap-3 font-bold text-slate-800">
                                            <div className="w-2 h-8 rounded-full" style={{ backgroundColor: meta.color }}></div>
                                            {meta.name}
                                        </div>
                                    )}
                                    {meta.type === 'task' && (
                                        <div className="flex items-center gap-3 pl-4 w-full">
                                            {meta.assignee ? (
                                                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600 shrink-0">
                                                    {meta.assignee.firstName[0]}
                                                </div>
                                            ) : (
                                                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                                                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                    </svg>
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <div className="text-sm font-medium text-slate-700 truncate">{meta.name}</div>
                                                <div className={`text-[10px] uppercase font-bold tracking-wider ${
                                                    meta.priority === 'critical' ? 'text-red-500' : 
                                                    meta.priority === 'high' ? 'text-orange-500' : 'text-slate-400'
                                                }`}>
                                                    {meta.priority}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {meta.type === 'subtask' && (
                                        <div className="pl-12 text-sm text-slate-500 flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                                            {meta.name}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
             </div>

             {/* Gantt Chart Container */}
             <div 
                ref={containerRef}
                className="flex-1 overflow-auto bg-slate-50/50 relative"
                onScroll={(e) => {
                    if (leftPanelRef.current) {
                        leftPanelRef.current.style.transform = `translateY(-${e.target.scrollTop}px)`;
                    }
                }}
             >
                <div ref={ganttRef} className="gantt-target"></div>
             </div>
          </div>
        </div>
      </div>

      <style>{`
        .gantt-target .gantt .grid-header {
            fill: #f8fafc;
            stroke: #e2e8f0;
            height: 60px;
        }
        .gantt-target .gantt .grid-row {
            fill: #fff;
            stroke: #f1f5f9;
            height: 60px;
        }
        .gantt-target .gantt .grid-row:nth-child(even) {
            fill: #fafafa;
        }
        .gantt-target .gantt .bar-label {
            fill: #fff;
            font-weight: 500;
            font-size: 12px;
        }
        .gantt-target .gantt .bar {
            fill: #3b82f6;
            rx: 4;
            ry: 4;
        }
        
        /* Custom Colors */
        .priority-critical .bar { fill: #ef4444 !important; }
        .priority-high .bar { fill: #f97316 !important; }
        .priority-medium .bar { fill: #3b82f6 !important; }
        .priority-low .bar { fill: #94a3b8 !important; }
        
        .bar-project .bar { fill: #475569 !important; opacity: 0.8; }
        .bar-subtask .bar { fill: #cbd5e1 !important; }
        
        .today-highlight {
            fill: #bfdbfe;
            opacity: 0.5;
        }
      `}</style>
    </Layout>
  );
}

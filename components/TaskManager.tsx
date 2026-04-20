
import React, { useState, useRef } from 'react';
import { Search, CheckCircle2, Circle, Clock, User, GripVertical, Inbox } from 'lucide-react';
import { Meeting, ActionItem } from '../types';

interface TaskManagerProps {
  meetings: Meeting[];
  onUpdateMeeting: (meeting: Meeting) => void;
}

type KanbanStatus = 'Pending' | 'Completed';
type TaskWithMeeting = ActionItem & { meetingTitle: string; meetingId: string };

const COLUMNS: { key: KanbanStatus; label: string; icon: React.ReactNode; color: string; bg: string }[] = [
  { key: 'Pending', label: 'To Do', icon: <Circle size={16} />, color: 'var(--warning)', bg: 'var(--warning-bg)' },
  { key: 'Completed', label: 'Done', icon: <CheckCircle2 size={16} />, color: 'var(--success)', bg: 'var(--success-bg)' },
];

const TaskManager: React.FC<TaskManagerProps> = ({ meetings, onUpdateMeeting }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [draggedTask, setDraggedTask] = useState<TaskWithMeeting | null>(null);
  const dragOverCol = useRef<string | null>(null);
  const [activeDropCol, setActiveDropCol] = useState<string | null>(null);

  const allTasks: TaskWithMeeting[] = meetings.flatMap(m =>
    m.actionItems
      .filter(ai => ai.status !== 'Rejected')
      .map(ai => ({ ...ai, meetingTitle: m.title, meetingId: m.id }))
  );

  const filtered = allTasks.filter(t =>
    t.task.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.owner.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const moveTask = (task: TaskWithMeeting, newStatus: KanbanStatus) => {
    const meeting = meetings.find(m => m.id === task.meetingId);
    if (!meeting) return;
    const updated = meeting.actionItems.map(ai =>
      ai.id === task.id ? { ...ai, status: newStatus } : ai
    );
    onUpdateMeeting({ ...meeting, actionItems: updated });
  };

  const handleDragStart = (task: TaskWithMeeting) => setDraggedTask(task);
  const handleDragEnd = () => { setDraggedTask(null); setActiveDropCol(null); };
  const handleDragOver = (e: React.DragEvent, colKey: string) => {
    e.preventDefault();
    dragOverCol.current = colKey;
    setActiveDropCol(colKey);
  };
  const handleDragLeave = () => setActiveDropCol(null);
  const handleDrop = (e: React.DragEvent, colKey: KanbanStatus) => {
    e.preventDefault();
    setActiveDropCol(null);
    if (draggedTask && draggedTask.status !== colKey) moveTask(draggedTask, colKey);
    setDraggedTask(null);
  };

  const getConfColor = (c: number) => {
    if (c >= 85) return 'var(--success)';
    if (c >= 70) return 'var(--info)';
    return 'var(--warning)';
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Search Bar */}
      <div className="glass-card-static p-4 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2" size={16} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search tasks or owners..."
            className="input-field pl-10"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
          <span className="font-semibold">{filtered.length} task{filtered.length !== 1 ? 's' : ''}</span>
          <span>•</span>
          <span>{filtered.filter(t => t.status === 'Completed').length} done</span>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {COLUMNS.map(col => {
          const colTasks = filtered.filter(t => t.status === col.key);
          const isDropTarget = activeDropCol === col.key;
          return (
            <div
              key={col.key}
              className="glass-card-static kanban-column overflow-hidden transition-all"
              style={{
                borderColor: isDropTarget ? 'rgba(99,102,241,0.4)' : undefined,
                background: isDropTarget ? 'rgba(99,102,241,0.04)' : undefined,
              }}
              onDragOver={e => handleDragOver(e, col.key)}
              onDragLeave={handleDragLeave}
              onDrop={e => handleDrop(e, col.key)}
            >
              {/* Column Header */}
              <div className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--surface-border)' }}>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: col.bg, color: col.color }}>
                    {col.icon}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{col.label}</h3>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded-full" style={{
                  background: col.bg, color: col.color
                }}>
                  {colTasks.length}
                </span>
              </div>

              {/* Cards */}
              <div className="p-3 space-y-3 min-h-[180px]">
                {colTasks.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-10" style={{ color: 'var(--text-muted)' }}>
                    <Inbox size={28} className="mb-2 opacity-30" />
                    <p className="text-xs font-medium">No tasks</p>
                    <p className="text-[10px]">Drag items here</p>
                  </div>
                )}
                {colTasks.map(task => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => handleDragStart(task)}
                    onDragEnd={handleDragEnd}
                    className="kanban-card p-4 rounded-xl transition-all"
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid var(--surface-border)',
                      opacity: draggedTask?.id === task.id ? 0.4 : 1,
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                      e.currentTarget.style.borderColor = 'var(--surface-border-hover)';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                      e.currentTarget.style.borderColor = 'var(--surface-border)';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    {/* Drag handle */}
                    <div className="flex items-start gap-2 mb-3">
                      <GripVertical size={14} className="shrink-0 mt-0.5 cursor-grab" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
                      <p className="font-semibold text-xs leading-relaxed" style={{
                        color: task.status === 'Completed' ? 'var(--text-muted)' : 'var(--text-primary)',
                        textDecoration: task.status === 'Completed' ? 'line-through' : 'none'
                      }}>
                        {task.task}
                      </p>
                    </div>

                    {/* Meta row */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold" style={{
                            background: 'rgba(99,102,241,0.15)', color: 'var(--primary-400)'
                          }}>
                            {task.owner[0]?.toUpperCase() || '?'}
                          </div>
                          <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>{task.owner}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                          <Clock size={10} /> {task.dueDate}
                        </div>
                        <div className="w-1.5 h-1.5 rounded-full" style={{ background: getConfColor(task.confidence) }}></div>
                      </div>
                    </div>

                    {/* Confidence bar */}
                    <div className="mt-3 confidence-bar">
                      <div className="confidence-bar-fill" style={{
                        width: `${task.confidence}%`,
                        background: getConfColor(task.confidence)
                      }}></div>
                    </div>

                    {/* Meeting source */}
                    <p className="text-[9px] mt-2 font-medium" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
                      from: {task.meetingTitle}
                    </p>

                    {task.confidence < 70 && (
                      <span className="badge badge-warning mt-2" style={{ fontSize: '8px' }}>NEEDS REVIEW</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TaskManager;

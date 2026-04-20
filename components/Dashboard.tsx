
import React from 'react';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  TrendingUp, 
  AlertCircle,
  FileText,
  ChevronRight,
  Zap,
  Shield
} from 'lucide-react';
import { Meeting } from '../types';

interface DashboardProps {
  meetings: Meeting[];
  onViewMeeting: (id: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ meetings, onViewMeeting }) => {
  const stats = {
    totalMeetings: meetings.length,
    pendingReviews: meetings.filter(m => m.actionItems.some(ai => ai.confidence < 70)).length,
    completedTasks: meetings.reduce((acc, m) => acc + m.actionItems.filter(ai => ai.status === 'Completed').length, 0),
    avgConfidence: meetings.length > 0 ? Math.round(meetings.reduce((acc, m) => acc + m.overallConfidence, 0) / meetings.length) : 0
  };

  const statCards = [
    { icon: <FileText size={22} />, label: 'Total Meetings', value: stats.totalMeetings.toString(), color: '#3b82f6', bgColor: 'rgba(59, 130, 246, 0.12)' },
    { icon: <AlertCircle size={22} />, label: 'Needs Review', value: stats.pendingReviews.toString(), color: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.12)' },
    { icon: <CheckCircle2 size={22} />, label: 'Tasks Done', value: stats.completedTasks.toString(), color: '#22c55e', bgColor: 'rgba(34, 197, 94, 0.12)' },
    { icon: <TrendingUp size={22} />, label: 'Avg Confidence', value: `${stats.avgConfidence}%`, color: '#a78bfa', bgColor: 'rgba(167, 139, 250, 0.12)' },
  ];

  return (
    <div className="space-y-8 stagger-children">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((stat, i) => (
          <div key={i} className="glass-card p-5 group cursor-default">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110" style={{ background: stat.bgColor, color: stat.color }}>
                {stat.icon}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
                <p className="text-2xl font-extrabold mt-0.5" style={{ color: 'var(--text-primary)' }}>{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Meetings */}
        <div className="lg:col-span-2 glass-card-static overflow-hidden">
          <div className="p-5 flex justify-between items-center" style={{ borderBottom: '1px solid var(--surface-border)' }}>
            <h2 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Recent Meetings</h2>
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{meetings.length} total</span>
          </div>
          <div>
            {meetings.length === 0 ? (
              <div className="p-12 text-center" style={{ color: 'var(--text-muted)' }}>
                <Zap size={40} className="mx-auto mb-3 opacity-30" />
                <p className="font-medium">No meetings yet</p>
                <p className="text-sm mt-1">Upload your first transcript to get started</p>
              </div>
            ) : (
              meetings.map((meeting, i) => (
                <div 
                  key={meeting.id} 
                  onClick={() => onViewMeeting(meeting.id)}
                  className="p-5 cursor-pointer transition-all group flex items-center justify-between"
                  style={{ 
                    borderBottom: i < meetings.length - 1 ? '1px solid var(--surface-border)' : 'none',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-card-hover)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center transition-all" style={{ 
                      background: 'rgba(99, 102, 241, 0.1)',
                      color: 'var(--primary-400)'
                    }}>
                      <Clock size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{meeting.title}</h3>
                      <div className="flex items-center gap-3 mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                        <span className="flex items-center gap-1">
                          <Calendar size={12} />
                          {meeting.date}
                        </span>
                        <span>•</span>
                        <span>{meeting.uploadedBy}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{
                          background: meeting.overallConfidence >= 80 ? 'var(--success)' : meeting.overallConfidence >= 60 ? 'var(--warning)' : 'var(--danger)'
                        }}></div>
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{meeting.overallConfidence}%</span>
                      </div>
                      <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{meeting.actionItems.length} actions</p>
                    </div>
                    <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} className="transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sidebar Widgets */}
        <div className="space-y-6">
          {/* Confidence Alerts */}
          <div className="rounded-xl p-6 relative overflow-hidden" style={{
            background: 'linear-gradient(135deg, var(--primary-800), var(--primary-900))',
            boxShadow: 'var(--shadow-glow)'
          }}>
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-10" style={{
              background: 'radial-gradient(circle, white, transparent)',
              transform: 'translate(30%, -30%)'
            }}></div>
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <Shield size={20} className="text-indigo-300" />
                <h3 className="font-bold text-white">Review Alerts</h3>
              </div>
              <p className="text-indigo-200 text-sm mb-5 leading-relaxed">
                {stats.pendingReviews > 0 
                  ? `${stats.pendingReviews} item(s) need human verification due to low AI confidence.`
                  : 'All items have high confidence scores. Looking good!'}
              </p>
              <button 
                className="w-full py-2.5 rounded-lg font-bold text-sm transition-all"
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  color: 'white',
                  border: '1px solid rgba(255,255,255,0.2)'
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.25)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.15)')}
                onClick={() => {
                  const lowConf = meetings.find(m => m.actionItems.some(ai => ai.confidence < 70));
                  if (lowConf) onViewMeeting(lowConf.id);
                }}
              >
                Start Review
              </button>
            </div>
          </div>

          {/* Upcoming Deadlines */}
          <div className="glass-card-static overflow-hidden">
            <div className="p-5" style={{ borderBottom: '1px solid var(--surface-border)' }}>
              <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>Upcoming Deadlines</h3>
            </div>
            <div className="p-4 space-y-3">
              {meetings.flatMap(m => m.actionItems).filter(ai => ai.status === 'Pending').slice(0, 4).map(item => (
                <div key={item.id} className="flex items-start gap-3 p-3 rounded-xl transition-all" style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--surface-border)'
                }}>
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium leading-tight truncate" style={{ color: 'var(--text-primary)' }}>{item.task}</p>
                    <div className="flex justify-between items-center mt-1.5">
                      <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>{item.owner}</span>
                      <span className="text-[10px] font-bold" style={{ color: 'var(--warning)' }}>{item.dueDate}</span>
                    </div>
                  </div>
                </div>
              ))}
              {meetings.flatMap(m => m.actionItems).length === 0 && (
                <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>No tasks tracked yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

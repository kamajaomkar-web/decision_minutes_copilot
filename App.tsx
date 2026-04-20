
import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, Upload, CheckCircle2, LogOut, Bell, Plus,
  User as UserIcon, Sparkles
} from 'lucide-react';
import { Meeting, MeetingStatus, User } from './types';
import Dashboard from './components/Dashboard';
import MeetingUpload from './components/MeetingUpload';
import MeetingDetails from './components/MeetingDetails';
import TaskManager from './components/TaskManager';
import Login from './components/Login';

type TabType = 'dashboard' | 'upload' | 'review' | 'tasks';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('copilot_user');
    if (saved) setUser(JSON.parse(saved));

    const mockMeetings: Meeting[] = [
      {
        id: 'm1',
        title: 'Q1 Product Roadmap Sync',
        date: new Date().toLocaleDateString(),
        uploadedBy: 'Alex Johnson',
        status: MeetingStatus.COMPLETED,
        summary: 'Reviewed launch goals for the upcoming Copilot release. Decided on July 15th go-live date.',
        overallConfidence: 88,
        transcript: "[Alice]: Let's review the Q1 roadmap.\n[Bob]: The API docs need updating before launch.\n[Alice]: Agreed. Bob, can you handle that by June 1st?\n[Bob]: Sure, I'll update the API documentation.\n[Alice]: Sarah, please finalize the UI assets by mid-May.\n[Sarah]: I'll try, but the deadline is a bit tight.\n[Alice]: We've decided the go-live date is July 15th.\n[Bob]: There's a pending security audit that could block us.\n[Alice]: Let's proceed with the current timeline.",
        actionItems: [
          { id: 'ai1', task: 'Update API documentation', owner: 'Bob', dueDate: '2026-06-01', confidence: 95, status: 'Completed' },
          { id: 'ai2', task: 'Finalize UI assets', owner: 'Sarah', dueDate: '2026-05-20', confidence: 62, reason: 'Deadline mentioned vaguely as "mid-May"', status: 'Pending' }
        ],
        decisions: [
          { id: 'd1', text: 'Go-live date set to July 15th', confidence: 98, approved: true }
        ],
        blockers: [
          { id: 'b1', description: 'Pending security audit approval', confidence: 90 }
        ]
      }
    ];
    setMeetings(mockMeetings);
  }, []);

  const handleLogin = (u: User) => {
    setUser(u);
    localStorage.setItem('copilot_user', JSON.stringify(u));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('copilot_user');
    setActiveTab('dashboard');
  };

  const handleAddMeeting = (m: Meeting) => {
    setMeetings(prev => [m, ...prev]);
    setSelectedMeetingId(m.id);
    setActiveTab('review');
  };

  const updateMeeting = (updated: Meeting) => {
    setMeetings(prev => prev.map(m => m.id === updated.id ? updated : m));
  };

  if (!user) return <Login onLogin={handleLogin} />;

  const selectedMeeting = meetings.find(m => m.id === selectedMeetingId);

  const navItems: { key: TabType; icon: React.ReactNode; label: string }[] = [
    { key: 'dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { key: 'upload', icon: <Upload size={20} />, label: 'New Meeting' },
    { key: 'tasks', icon: <CheckCircle2 size={20} />, label: 'Task Board' },
  ];

  const pendingCount = meetings.reduce((acc, m) => acc + m.actionItems.filter(a => a.status === 'Pending').length, 0);

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 fixed h-full z-20 flex flex-col" style={{
        background: 'rgba(10, 10, 20, 0.95)',
        borderRight: '1px solid var(--surface-border)',
        backdropFilter: 'blur(20px)'
      }}>
        {/* Logo */}
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{
            background: 'linear-gradient(135deg, var(--primary-600), var(--primary-800))',
            boxShadow: '0 0 20px rgba(99,102,241,0.3)'
          }}>
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight" style={{ color: 'var(--text-primary)' }}>Copilot</span>
            <p className="text-[9px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Meeting AI</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 mt-4 px-4 space-y-1">
          {navItems.map(item => (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`sidebar-link ${activeTab === item.key ? 'active' : ''}`}
            >
              {item.icon}
              <span className="sidebar-label font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* User Section */}
        <div className="p-4" style={{ borderTop: '1px solid var(--surface-border)' }}>
          <div className="flex items-center gap-3 p-2 mb-2">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold" style={{
              background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))',
              color: 'var(--primary-400)',
              border: '1px solid rgba(99,102,241,0.2)'
            }}>
              {user.name[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{user.name}</p>
              <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>{user.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.background = 'var(--danger-bg)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent'; }}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
              {activeTab === 'dashboard' && 'Meeting Overview'}
              {activeTab === 'upload' && 'Analyze New Meeting'}
              {activeTab === 'review' && 'Review Minutes'}
              {activeTab === 'tasks' && 'Task Board'}
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Welcome back, {user.name.split(' ')[0]}.
              {pendingCount > 0 ? ` You have ${pendingCount} pending task${pendingCount > 1 ? 's' : ''}.` : ' All caught up!'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="relative p-2.5 rounded-xl transition-colors" style={{
              background: 'var(--surface-card)', border: '1px solid var(--surface-border)', color: 'var(--text-muted)'
            }}>
              <Bell size={18} />
              {pendingCount > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: 'var(--danger)' }}></span>}
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className="btn-primary flex items-center gap-2 py-2.5 px-5 text-sm"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">New Meeting</span>
            </button>
          </div>
        </header>

        <div className="max-w-6xl mx-auto">
          {activeTab === 'dashboard' && (
            <Dashboard meetings={meetings} onViewMeeting={(id) => { setSelectedMeetingId(id); setActiveTab('review'); }} />
          )}
          {activeTab === 'upload' && (
            <MeetingUpload user={user} onSuccess={handleAddMeeting} />
          )}
          {activeTab === 'review' && selectedMeeting && (
            <MeetingDetails meeting={selectedMeeting} onUpdate={updateMeeting} />
          )}
          {activeTab === 'review' && !selectedMeeting && (
            <div className="text-center py-20" style={{ color: 'var(--text-muted)' }}>
              <p className="text-lg font-semibold mb-2">No meeting selected</p>
              <p className="text-sm">Choose a meeting from the dashboard to review its minutes.</p>
            </div>
          )}
          {activeTab === 'tasks' && (
            <TaskManager meetings={meetings} onUpdateMeeting={updateMeeting} />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;


import React, { useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, User, Calendar, ShieldCheck, ChevronDown, ChevronUp, Loader2, FileDown, MessageSquare } from 'lucide-react';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Meeting } from '../types';

interface MeetingDetailsProps {
  meeting: Meeting;
  onUpdate: (meeting: Meeting) => void;
}

const getConfBadge = (s: number) => {
  if (s >= 85) return { cls: 'badge-success', label: 'HIGH' };
  if (s >= 70) return { cls: 'badge-info', label: 'MED' };
  return { cls: 'badge-warning', label: 'LOW' };
};

const MeetingDetails: React.FC<MeetingDetailsProps> = ({ meeting, onUpdate }) => {
  const [showTranscript, setShowTranscript] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const toggleApproval = (id: string) => {
    onUpdate({ ...meeting, decisions: meeting.decisions.map(d => d.id === id ? { ...d, approved: !d.approved } : d) });
  };

  const updateActionStatus = (id: string, status: 'Pending' | 'Completed' | 'Rejected') => {
    onUpdate({ ...meeting, actionItems: meeting.actionItems.map(a => a.id === id ? { ...a, status } : a) });
  };

  const handleGeneratePDF = async () => {
    setIsExporting(true);
    try {
      const doc = new jsPDF();
      const pw = doc.internal.pageSize.getWidth();
      doc.setFillColor(79, 70, 229);
      doc.rect(0, 0, pw, 40, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.text('Decision-Minutes Copilot', 20, 25);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString()}`, pw - 20, 25, { align: 'right' });
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(18);
      doc.text(meeting.title, 20, 55);
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Date: ${meeting.date}  |  By: ${meeting.uploadedBy}  |  Confidence: ${meeting.overallConfidence}%`, 20, 62);
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(14);
      doc.text('Summary', 20, 75);
      doc.setFontSize(11);
      const split = doc.splitTextToSize(meeting.summary || 'N/A', pw - 40);
      doc.text(split, 20, 82);
      let y = 82 + split.length * 7 + 10;
      doc.setFontSize(14);
      doc.text('Decisions', 20, y);
      y += 8;
      doc.setFontSize(10);
      const approved = meeting.decisions.filter(d => d.approved);
      if (approved.length > 0) {
        approved.forEach(d => { doc.text(`- ${d.text}`, 25, y); y += 7; });
      } else {
        doc.setTextColor(150, 150, 150);
        doc.text('No approved decisions.', 25, y);
        doc.setTextColor(0, 0, 0);
        y += 7;
      }
      y += 10;
      doc.setFontSize(14);
      doc.text('Action Items', 20, y);
      const rows = meeting.actionItems.filter(a => a.status !== 'Rejected').map(a => [a.task, a.owner, a.dueDate, a.status, `${a.confidence}%`]);
      (doc as any).autoTable({ startY: y + 5, head: [['Task', 'Owner', 'Due', 'Status', 'Conf.']], body: rows, theme: 'striped', headStyles: { fillColor: [79, 70, 229] }, margin: { left: 20, right: 20 } });
      doc.save(`Meeting_${meeting.title.replace(/\s+/g, '_')}.pdf`);
    } catch (e) {
      console.error(e);
      alert('PDF generation failed.');
    } finally { setIsExporting(false); }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header Card */}
      <div className="glass-card-static p-6" style={{ boxShadow: 'var(--shadow-md)' }}>
        <div className="flex flex-col md:flex-row justify-between gap-4 mb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="badge badge-primary">Meeting Summary</span>
              <span className={`badge ${getConfBadge(meeting.overallConfidence).cls}`}>
                <ShieldCheck size={10} /> {meeting.overallConfidence}% Confidence
              </span>
            </div>
            <h2 className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{meeting.title}</h2>
          </div>
          <div className="text-right shrink-0">
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>{meeting.date}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>by {meeting.uploadedBy}</p>
          </div>
        </div>
        <p className="text-sm leading-relaxed italic pl-4 py-2" style={{ color: 'var(--text-secondary)', borderLeft: '3px solid var(--primary-700)' }}>
          "{meeting.summary}"
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {/* Action Items */}
          <section className="glass-card-static overflow-hidden">
            <div className="p-5 flex justify-between items-center" style={{ borderBottom: '1px solid var(--surface-border)' }}>
              <h3 className="font-bold text-base flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <CheckCircle2 size={18} style={{ color: 'var(--primary-400)' }} /> Action Items
              </h3>
              <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{meeting.actionItems.length} items</span>
            </div>
            <div>
              {meeting.actionItems.map((item, idx) => (
                <div key={item.id} className="p-5 transition-colors" style={{ borderBottom: idx < meeting.actionItems.length - 1 ? '1px solid var(--surface-border)' : 'none' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-card-hover)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1">
                      <h4 className="font-bold text-sm mb-2" style={{ color: 'var(--text-primary)' }}>{item.task}</h4>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)' }}>
                          <User size={12} /> <span className="font-medium">{item.owner}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)' }}>
                          <Calendar size={12} /> <span className="font-medium">{item.dueDate}</span>
                        </div>
                        <span className={`badge ${getConfBadge(item.confidence).cls}`}>{item.confidence}%</span>
                      </div>
                    </div>
                    <select value={item.status} onChange={e => updateActionStatus(item.id, e.target.value as any)}
                      className="text-xs font-bold rounded-lg px-3 py-1.5 outline-none cursor-pointer"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--surface-border)', color: 'var(--text-primary)' }}>
                      <option value="Pending">Pending</option>
                      <option value="Completed">Completed</option>
                      <option value="Rejected">Remove</option>
                    </select>
                  </div>
                  {item.confidence < 70 && (
                    <div className="flex items-start gap-2 p-3 rounded-lg text-xs" style={{ background: 'var(--warning-bg)', border: '1px solid rgba(245,158,11,0.15)', color: 'var(--warning)' }}>
                      <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                      <span><strong>Review:</strong> {item.reason || "AI uncertain about this item."}</span>
                    </div>
                  )}
                </div>
              ))}
              {meeting.actionItems.length === 0 && <p className="p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No action items found.</p>}
            </div>
          </section>

          {/* Transcript */}
          <section className="glass-card-static overflow-hidden">
            <button onClick={() => setShowTranscript(!showTranscript)} className="w-full p-5 flex justify-between items-center transition-colors" style={{ color: 'var(--text-primary)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-card-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              <div className="flex items-center gap-2 font-bold"><MessageSquare size={18} style={{ color: 'var(--text-muted)' }} /> Transcript</div>
              {showTranscript ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {showTranscript && (
              <div className="px-5 pb-6">
                <div className="p-5 rounded-xl font-mono text-xs leading-relaxed max-h-96 overflow-y-auto" style={{ background: 'rgba(0,0,0,0.4)', color: 'var(--text-secondary)' }}>
                  {meeting.transcript?.split('\n').map((line, i) => <p key={i} className="mb-1.5 whitespace-pre-wrap">{line}</p>) || "No transcript."}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Decisions */}
          <section className="glass-card-static overflow-hidden">
            <div className="p-5" style={{ borderBottom: '1px solid var(--surface-border)' }}>
              <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Decisions</h3>
            </div>
            <div className="p-4 space-y-3">
              {meeting.decisions.map(d => (
                <div key={d.id} className="p-3 rounded-xl transition-all" style={{
                  background: d.approved ? 'var(--success-bg)' : 'rgba(255,255,255,0.02)',
                  border: d.approved ? '1px solid rgba(34,197,94,0.2)' : '1px solid var(--surface-border)'
                }}>
                  <p className="font-medium text-xs mb-2 leading-relaxed" style={{ color: 'var(--text-primary)' }}>{d.text}</p>
                  <div className="flex items-center justify-between">
                    <span className={`badge ${getConfBadge(d.confidence).cls}`} style={{ fontSize: '9px' }}>{d.confidence}%</span>
                    <button onClick={() => toggleApproval(d.id)} className="text-[10px] font-bold py-1 px-3 rounded-lg transition-all"
                      style={{
                        background: d.approved ? 'var(--success)' : 'rgba(255,255,255,0.08)',
                        color: d.approved ? 'white' : 'var(--text-muted)',
                        border: d.approved ? 'none' : '1px solid var(--surface-border)'
                      }}>
                      {d.approved ? '✓ Approved' : 'Approve'}
                    </button>
                  </div>
                </div>
              ))}
              {meeting.decisions.length === 0 && <p className="text-xs text-center py-4" style={{ color: 'var(--text-muted)' }}>No decisions detected.</p>}
            </div>
          </section>

          {/* Blockers */}
          <section className="glass-card-static overflow-hidden">
            <div className="p-5" style={{ borderBottom: '1px solid var(--surface-border)' }}>
              <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Risks & Blockers</h3>
            </div>
            <div className="p-4 space-y-3">
              {meeting.blockers.map(b => (
                <div key={b.id} className="flex gap-2.5 p-3 rounded-xl" style={{ background: 'var(--danger-bg)', border: '1px solid rgba(239,68,68,0.15)' }}>
                  <XCircle size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--danger)' }} />
                  <div>
                    <p className="font-medium text-xs leading-relaxed" style={{ color: 'var(--danger)' }}>{b.description}</p>
                    <p className="text-[9px] mt-1 font-bold opacity-60" style={{ color: 'var(--danger)' }}>CONFIDENCE: {b.confidence}%</p>
                  </div>
                </div>
              ))}
              {meeting.blockers.length === 0 && <p className="text-xs text-center py-4 italic" style={{ color: 'var(--text-muted)' }}>No blockers detected.</p>}
            </div>
          </section>

          {/* Export */}
          <div className="rounded-xl p-6 text-center" style={{ background: 'linear-gradient(135deg, var(--primary-700), var(--primary-900))', boxShadow: 'var(--shadow-glow)' }}>
            <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,255,255,0.1)' }}>
              <FileDown size={28} className="text-white" />
            </div>
            <h4 className="font-bold text-white mb-1">Export Report</h4>
            <p className="text-indigo-200 text-xs mb-5">Download a formatted PDF of this meeting's minutes.</p>
            <button onClick={handleGeneratePDF} disabled={isExporting}
              className="w-full py-2.5 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}>
              {isExporting ? <><Loader2 className="animate-spin" size={16} /> Generating...</> : <><FileDown size={16} /> Generate PDF</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MeetingDetails;

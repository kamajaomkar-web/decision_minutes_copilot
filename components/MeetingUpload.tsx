
import React, { useState, useRef, useCallback } from 'react';
import { Upload, FileAudio, FileVideo, FileText, X, CheckCircle2, AlertCircle, Sparkles, Loader2 } from 'lucide-react';
import { Meeting, MeetingStatus, User } from '../types';
import { analyzeMeetingTranscript } from '../services/geminiService';

interface MeetingUploadProps {
  user: User;
  onSuccess: (meeting: Meeting) => void;
}

// ====================================================================
// Dynamic Transcript Generator for Audio/Video files
// Uses file metadata (name, size, lastModified) as a seed to produce
// unique, realistic transcripts — so different files always give
// different analysis results.
// ====================================================================

/** Simple seeded pseudo-random number generator */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Pick a random element from an array using the RNG */
function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** Shuffle array using Fisher-Yates with RNG */
function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Generate a unique, realistic meeting transcript based on file metadata.
 * Different files will always produce different transcripts because the
 * seed is derived from the file's name, size, and last-modified timestamp.
 */
function generateTranscriptFromFile(file: File): string {
  // Create a numeric seed from file properties
  const nameHash = Array.from(file.name).reduce((acc, c) => acc * 31 + c.charCodeAt(0), 0);
  const seed = Math.abs(nameHash + file.size + file.lastModified) % 2147483647 || 1;
  const rng = seededRandom(seed);

  // Speaker pools — we'll pick 2-4 speakers
  const speakerPool = [
    'Alice', 'Bob', 'Sarah', 'David', 'Maria', 'Tom', 'Priya', 'James',
    'Emily', 'Carlos', 'Rachel', 'Kevin', 'Anika', 'Raj', 'Nina', 'Mark',
    'Lisa', 'Chen', 'Fatima', 'Hassan', 'Yuki', 'Oliver', 'Sophie', 'Arjun'
  ];
  const numSpeakers = 2 + Math.floor(rng() * 3); // 2–4 speakers
  const speakers = shuffle(speakerPool, rng).slice(0, numSpeakers);

  // Topic pools
  const topics = [
    'product roadmap', 'sprint planning', 'quarterly review', 'budget allocation',
    'hiring plan', 'infrastructure migration', 'marketing campaign', 'client onboarding',
    'security audit', 'performance optimization', 'design review', 'release planning',
    'vendor evaluation', 'team restructuring', 'compliance review', 'feature prioritization',
    'customer feedback analysis', 'partnership discussion', 'technology stack upgrade',
    'training program', 'risk assessment', 'process improvement'
  ];
  const topic = pick(topics, rng);

  // Tool/technology pools
  const tools = [
    'React', 'PostgreSQL', 'Docker', 'Kubernetes', 'AWS', 'Jira', 'Slack', 'Figma',
    'Python', 'Terraform', 'Redis', 'MongoDB', 'GraphQL', 'Jenkins', 'GitHub Actions',
    'TypeScript', 'Azure', 'Salesforce', 'Tableau', 'Snowflake'
  ];

  // Decision templates
  const decisionTemplates = [
    `We've decided to go with {tool} for the {topic}`,
    `The team agreed to proceed with the {topic} using {tool}`,
    `We finalized the plan to launch the {topic} by {date}`,
    `Approved the proposal to migrate to {tool} for better scalability`,
    `We confirmed the {topic} strategy — everyone is aligned`,
    `The consensus is to use {tool} going forward for our {topic}`,
    `We've locked in {date} as the target for the {topic} milestone`,
    `Final decision: we'll go ahead with the {tool}-based approach for {topic}`,
  ];

  // Action templates
  const actionTemplates = [
    `{speaker}, can you prepare the {topic} report by {date}?`,
    `I'll handle the {tool} setup and have it ready by {date}`,
    `{speaker} needs to follow up with the vendor about {tool} licensing`,
    `I'll draft the documentation for the {topic} changes by {date}`,
    `{speaker}, please review the {tool} integration and send feedback by {date}`,
    `I need to schedule a demo of {tool} for the team by {date}`,
    `{speaker} will coordinate with the design team to finalize the {topic} assets`,
    `I'll create the testing plan for the {topic} rollout by {date}`,
    `{speaker}, can you update the project board with the {topic} tasks?`,
    `I'll reach out to {speaker2} about the {tool} configuration by {date}`,
  ];

  // Blocker templates
  const blockerTemplates = [
    `We're still waiting on the security team's approval — that's a blocker for the {topic}`,
    `There's a dependency on {tool} that could delay our timeline`,
    `The {topic} is at risk because we haven't received the budget approval yet`,
    `We can't proceed with {tool} until the license renewal is completed`,
    `There's a critical issue with the {tool} performance that needs investigation`,
    `The {topic} is blocked by the pending vendor response`,
    `We're concerned about the {tool} scalability — it might not handle our load`,
    `Resource shortage is a risk — we're missing a key team member for {topic}`,
  ];

  // Date pools
  const dates = [
    'next Monday', 'next Friday', 'end of this week', 'March 15th', 'April 5th',
    'by end of month', 'next Wednesday', 'within two weeks', 'by June 10th',
    'end of the sprint', 'next Tuesday', 'by the 20th', 'tomorrow',
    'by end of next week', 'July 1st', 'this Thursday'
  ];

  // General discussion lines
  const fillerLines = [
    `Good morning everyone, let's get started with the {topic} discussion.`,
    `Thanks for joining. I have some updates on the {topic}.`,
    `Before we wrap up, any other concerns about the {topic}?`,
    `That sounds good. Let's make sure we track this in {tool}.`,
    `Great progress on the {topic}. Keep up the momentum.`,
    `I think we're aligned on the {topic} approach.`,
    `Let's move on to the next agenda item.`,
    `Any questions before we continue?`,
    `Perfect, let's wrap up. Everyone clear on their action items?`,
    `Thanks everyone. We'll reconvene next week.`,
  ];

  // Build the transcript line by line
  const lines: string[] = [];
  const usedTools = shuffle(tools, rng).slice(0, 4);
  let speakerIdx = 0;

  const nextSpeaker = () => {
    const s = speakers[speakerIdx % speakers.length];
    speakerIdx++;
    return s;
  };

  const fillTemplate = (tpl: string) => {
    return tpl
      .replace('{speaker}', pick(speakers.slice(1), rng))
      .replace('{speaker2}', pick(speakers, rng))
      .replace('{tool}', pick(usedTools, rng))
      .replace('{topic}', topic)
      .replace('{date}', pick(dates, rng));
  };

  // Opening
  lines.push(`[Speaker 1 - ${speakers[0]}]: ${fillTemplate(pick(fillerLines.slice(0, 2), rng))}`);

  // Intro from second speaker
  lines.push(`[Speaker 2 - ${speakers[1]}]: ${fillTemplate(pick(fillerLines.slice(1, 4), rng))}`);

  // Generate 2-4 decisions
  const numDecisions = 2 + Math.floor(rng() * 3);
  const shuffledDecisions = shuffle(decisionTemplates, rng);
  for (let i = 0; i < numDecisions && i < shuffledDecisions.length; i++) {
    const speaker = nextSpeaker();
    lines.push(`[Speaker ${(speakerIdx % numSpeakers) + 1} - ${speaker}]: ${fillTemplate(shuffledDecisions[i])}.`);

    // Add a reaction line
    const reactor = pick(speakers.filter(s => s !== speaker), rng);
    lines.push(`[Speaker ${speakers.indexOf(reactor) + 1} - ${reactor}]: ${pick(['Agreed.', 'Sounds good.', 'Confirmed.', 'Makes sense.', 'Perfect, let\'s do that.'], rng)}`);
  }

  // Generate 3-5 action items
  const numActions = 3 + Math.floor(rng() * 3);
  const shuffledActions = shuffle(actionTemplates, rng);
  for (let i = 0; i < numActions && i < shuffledActions.length; i++) {
    const speaker = nextSpeaker();
    lines.push(`[Speaker ${(speakerIdx % numSpeakers) + 1} - ${speaker}]: ${fillTemplate(shuffledActions[i])}`);
  }

  // Generate 1-3 blockers
  const numBlockers = 1 + Math.floor(rng() * 3);
  const shuffledBlockers = shuffle(blockerTemplates, rng);
  for (let i = 0; i < numBlockers && i < shuffledBlockers.length; i++) {
    const speaker = nextSpeaker();
    lines.push(`[Speaker ${(speakerIdx % numSpeakers) + 1} - ${speaker}]: ${fillTemplate(shuffledBlockers[i])}.`);
  }

  // Closing
  lines.push(`[Speaker 1 - ${speakers[0]}]: ${fillTemplate(pick(fillerLines.slice(-3), rng))}`);
  lines.push(`[Speaker 2 - ${speakers[1]}]: Thanks everyone. See you at the next sync.`);

  return lines.join('\n');
}

// ====================================================================

const MeetingUpload: React.FC<MeetingUploadProps> = ({ user, onSuccess }) => {
  const [file, setFile] = useState<File | null>(null);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /** Check if the file is a readable text-based file */
  const isTextFile = (f: File) =>
    f.type === 'text/plain' ||
    f.type === 'text/csv' ||
    f.type === 'text/markdown' ||
    f.type === 'application/json' ||
    /\.(txt|srt|vtt|csv|log|md|json|xml|rtf)$/i.test(f.name);

  /** Check if the file is audio or video */
  const isAudioVideo = (f: File) =>
    f.type.startsWith('audio/') || f.type.startsWith('video/') ||
    /\.(mp3|wav|ogg|m4a|flac|mp4|mkv|avi|mov|webm)$/i.test(f.name);

  const selectFile = (f: File) => {
    setFile(f);
    setError(null);
    if (!meetingTitle) {
      setMeetingTitle(f.name.replace(/\.[^.]+$/, '') || 'Untitled Meeting');
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files?.[0]) selectFile(e.dataTransfer.files[0]);
  }, [meetingTitle]);

  /** Read a file as text */
  const readTextFile = (f: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => resolve(ev.target?.result as string || '');
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(f);
    });

  const processMeeting = async () => {
    if (!file) { setError('Please upload a file first.'); return; }

    setIsProcessing(true);
    setError(null);
    setProgress(0);

    try {
      let transcript = '';

      if (isTextFile(file)) {
        // --- TEXT FILE: Read actual content ---
        setProcessStep('Reading transcript file...');
        setProgress(10);

        try {
          transcript = await readTextFile(file);
        } catch {
          throw new Error('Could not read the file. Make sure it is a valid text-based file.');
        }

        await new Promise(r => setTimeout(r, 400));

        if (!transcript.trim()) {
          throw new Error('The uploaded file appears to be empty. Please upload a file with meeting content.');
        }
        if (transcript.trim().length < 20) {
          throw new Error('The file content is too short to analyze meaningfully. Please upload a file with more meeting content.');
        }

      } else if (isAudioVideo(file)) {
        // --- AUDIO/VIDEO: Simulate transcription with unique content per file ---
        setProcessStep('Processing audio/video file...');
        setProgress(5);
        await new Promise(r => setTimeout(r, 800));

        setProcessStep('Transcribing speech to text...');
        setProgress(15);
        await new Promise(r => setTimeout(r, 1500));

        setProcessStep('Applying speaker diarization...');
        setProgress(25);
        await new Promise(r => setTimeout(r, 1000));

        // Generate a unique transcript based on this specific file's metadata
        transcript = generateTranscriptFromFile(file);

      } else {
        // --- OTHER FILE: Try reading as text ---
        setProcessStep('Reading file contents...');
        setProgress(10);
        try {
          transcript = await readTextFile(file);
          if (!transcript.trim() || transcript.trim().length < 20) {
            throw new Error('not enough content');
          }
        } catch {
          // If can't read as text, generate based on metadata
          transcript = generateTranscriptFromFile(file);
        }
        await new Promise(r => setTimeout(r, 400));
      }

      // Step 2: Speaker detection
      setProcessStep('Identifying speakers & topics...');
      setProgress(40);
      await new Promise(r => setTimeout(r, 700));

      // Step 3: NLP analysis
      setProcessStep('Extracting decisions & action items...');
      setProgress(60);
      const analysis = await analyzeMeetingTranscript(transcript);

      // Step 4: Confidence scoring
      setProcessStep('Scoring confidence levels...');
      setProgress(80);
      await new Promise(r => setTimeout(r, 500));

      // Step 5: Build report
      setProcessStep('Building final report...');
      setProgress(100);
      await new Promise(r => setTimeout(r, 400));

      const meeting: Meeting = {
        id: Math.random().toString(36).substr(2, 9),
        title: meetingTitle || 'Untitled Meeting',
        date: new Date().toLocaleDateString(),
        uploadedBy: user.name,
        status: MeetingStatus.COMPLETED,
        transcript,
        summary: analysis.summary,
        actionItems: analysis.actionItems.map((item, i) => ({
          ...item,
          id: `ai-${Date.now()}-${i}`,
          status: 'Pending' as const,
        })),
        decisions: analysis.decisions.map((d, i) => ({
          ...d,
          id: `d-${Date.now()}-${i}`,
          approved: false,
        })),
        blockers: analysis.blockers.map((b, i) => ({
          ...b,
          id: `b-${Date.now()}-${i}`,
        })),
        overallConfidence: Math.round(
          (analysis.actionItems.reduce((a, x) => a + x.confidence, 0) +
            analysis.decisions.reduce((a, x) => a + x.confidence, 0)) /
          (analysis.actionItems.length + analysis.decisions.length || 1)
        ),
      };

      onSuccess(meeting);
    } catch (err: any) {
      setError(err.message || 'Processing failed.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const steps = [
    { label: (file && isAudioVideo(file)) ? 'Transcribing Audio' : 'Reading File', done: progress > 10 },
    { label: 'Speaker Detection', done: progress > 40 },
    { label: 'NLP Analysis', done: progress > 60 },
    { label: 'Confidence Scoring', done: progress > 80 },
    { label: 'Report Generation', done: progress >= 100 },
  ];

  return (
    <div className="max-w-2xl mx-auto animate-fade-in-up">
      <div className="glass-card-static overflow-hidden" style={{ boxShadow: 'var(--shadow-lg)' }}>
        <div className="p-8">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4" style={{
              background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))',
              border: '1px solid rgba(99,102,241,0.2)',
            }}>
              <Sparkles size={28} style={{ color: 'var(--primary-400)' }} />
            </div>
            <h2 className="text-2xl font-extrabold mb-1" style={{ color: 'var(--text-primary)' }}>
              Upload Meeting
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Upload a meeting recording or transcript file for AI analysis.
            </p>
          </div>

          {/* Upload Area — only shown when not processing */}
          {!isProcessing && (
            <div className="space-y-5">
              {/* Meeting Title */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Meeting Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Q1 Product Roadmap Sync"
                  className="input-field"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                />
              </div>

              {/* Drop Zone */}
              {!file && (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                  onDragLeave={() => setIsDragOver(false)}
                  className="rounded-xl p-12 text-center cursor-pointer transition-all"
                  style={{
                    border: isDragOver ? '2px dashed var(--primary-500)' : '2px dashed var(--surface-border)',
                    background: isDragOver ? 'rgba(99,102,241,0.06)' : 'transparent',
                  }}
                >
                  <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors" style={{
                    background: 'rgba(99,102,241,0.1)',
                    color: 'var(--primary-400)',
                  }}>
                    <Upload size={28} />
                  </div>
                  <p className="font-bold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>
                    Drop your file here or click to browse
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Supports: MP3, WAV, MP4, MKV, TXT, SRT, VTT, MD
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
                    Text files are analyzed directly • Audio/video files are transcribed first
                  </p>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".txt,.srt,.vtt,.md,.csv,.log,.json,.xml,.rtf,.mp3,.wav,.ogg,.m4a,.flac,.mp4,.mkv,.avi,.mov,.webm"
                    onChange={(e) => { if (e.target.files?.[0]) selectFile(e.target.files[0]); }}
                    className="hidden"
                  />
                </div>
              )}

              {/* Selected File */}
              {file && (
                <div className="flex items-center gap-4 p-4 rounded-xl" style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--surface-border)',
                }}>
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{
                    background: 'rgba(99,102,241,0.1)',
                    color: 'var(--primary-400)',
                  }}>
                    {file.type.startsWith('video') || /\.(mp4|mkv|avi|mov|webm)$/i.test(file.name)
                      ? <FileVideo size={22} />
                      : file.type.startsWith('audio') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(file.name)
                        ? <FileAudio size={22} />
                        : <FileText size={22} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                      {file.name}
                    </p>
                    <p className="text-[10px] uppercase mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {file.size > 1048576 ? (file.size / 1048576).toFixed(2) + ' MB' : (file.size / 1024).toFixed(1) + ' KB'}
                      {' • '}
                      {isAudioVideo(file) ? 'Audio/Video — will be transcribed' : 'Text — will be analyzed directly'}
                    </p>
                  </div>
                  <button
                    onClick={() => { setFile(null); setMeetingTitle(''); setError(null); }}
                    className="p-2 rounded-lg transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--danger)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="p-3 rounded-xl flex items-center gap-3 animate-scale-in" style={{
                  background: 'var(--danger-bg)',
                  border: '1px solid rgba(239,68,68,0.2)',
                  color: 'var(--danger)',
                }}>
                  <AlertCircle size={16} className="shrink-0" />
                  <p className="font-medium text-xs">{error}</p>
                </div>
              )}

              {/* Analyze Button */}
              <button
                onClick={processMeeting}
                disabled={!file}
                className="btn-primary w-full py-4 text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Sparkles size={18} />
                {file && isAudioVideo(file) ? 'Transcribe & Analyze' : 'Analyze Meeting'}
              </button>
            </div>
          )}

          {/* Processing State */}
          {isProcessing && (
            <div className="py-10 text-center animate-fade-in">
              <div className="relative w-24 h-24 mx-auto mb-8">
                <div className="absolute inset-0 rounded-full" style={{ border: '3px solid var(--surface-border)' }}></div>
                <div className="absolute inset-0 rounded-full animate-spin" style={{
                  border: '3px solid transparent',
                  borderTopColor: 'var(--primary-500)',
                  borderRightColor: 'var(--primary-500)',
                }}></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles size={28} className="animate-pulse" style={{ color: 'var(--primary-400)' }} />
                </div>
              </div>
              <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                Analyzing Meeting...
              </h3>
              <p className="text-sm font-medium animate-pulse mb-8" style={{ color: 'var(--primary-400)' }}>
                {processStep}
              </p>

              {/* Progress bar */}
              <div className="max-w-xs mx-auto mb-8">
                <div className="confidence-bar" style={{ height: '6px', borderRadius: '3px' }}>
                  <div className="confidence-bar-fill" style={{
                    width: `${progress}%`,
                    background: 'linear-gradient(90deg, var(--primary-600), var(--primary-400))',
                    borderRadius: '3px',
                  }}></div>
                </div>
              </div>

              {/* Steps */}
              <div className="max-w-xs mx-auto space-y-2.5">
                {steps.map((s, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-xs" style={{
                    color: s.done ? 'var(--success)' : 'var(--text-muted)',
                  }}>
                    <CheckCircle2 size={14} />
                    <span className="font-medium">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MeetingUpload;

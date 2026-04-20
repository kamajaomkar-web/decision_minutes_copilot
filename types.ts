
export enum ConfidenceStatus {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

export enum MeetingStatus {
  UPLOADING = 'UPLOADING',
  TRANSCRIBING = 'TRANSCRIBING',
  ANALYZING = 'ANALYZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'User';
}

export interface ActionItem {
  id: string;
  task: string;
  owner: string;
  dueDate: string;
  confidence: number;
  reason?: string;
  status: 'Pending' | 'Completed' | 'Rejected';
}

export interface Decision {
  id: string;
  text: string;
  confidence: number;
  approved: boolean;
}

export interface Blocker {
  id: string;
  description: string;
  confidence: number;
}

export interface Meeting {
  id: string;
  title: string;
  date: string;
  uploadedBy: string;
  transcript?: string;
  status: MeetingStatus;
  summary?: string;
  actionItems: ActionItem[];
  decisions: Decision[];
  blockers: Blocker[];
  overallConfidence: number;
}

export interface AnalysisResult {
  summary: string;
  decisions: Array<{ text: string; confidence: number }>;
  actionItems: Array<{ task: string; owner: string; dueDate: string; confidence: number; reason?: string }>;
  blockers: Array<{ description: string; confidence: number }>;
}

export type NavTab = 'mission' | 'skills' | 'jobs' | 'review' | 'mentor' | 'vault';

export type ChatPersonaId = 'soc-mentor' | 'mock-interviewer' | 'triage-drill';

export interface ChatMessageItem {
  id: number | string;
  persona: ChatPersonaId;
  role: 'user' | 'model';
  content: string;
  createdAt: string;
}

export type PhaseId = 1 | 2 | 3 | 4;

export interface MissionDay {
  day: number;
  phaseId: PhaseId;
  phaseLabel: string;
  title: string;
  desc: string;
  targetHours: number;
  xpReward: number;
  milestone: boolean;
}

export interface DayLog {
  hours: number;
  notes: string;
  updatedAt?: string;
}

export interface Habit {
  id: number;
  name: string;
  target: string;
  xp: number;
  active: boolean;
  isCustom?: boolean;
}

export type SkillBranch = 'core' | 'soc' | 'tools';
export type SkillPriority = 'MUST' | 'SHOULD' | 'LOW' | 'SKIP';
export type SkillGate = 'learned' | 'lab' | 'loud';

export interface SkillNode {
  id: number;
  branch: SkillBranch;
  name: string;
  priority: SkillPriority;
  learned: boolean;
  lab: boolean;
  loud: boolean;
  conf: 1 | 2 | 3 | 4 | 5;
}

export interface ProjectStep {
  label: string;
  done: boolean;
}

export interface PortfolioProject {
  id: number;
  code: string;
  title: string;
  phaseDays: string;
  summary: string;
  repoUrl: string;
  steps: ProjectStep[];
}

export type JobStatus = 'Applied' | 'Screen' | 'Technical' | 'Offer' | 'Rejected';

export interface JobApplication {
  id: number;
  company: string;
  role: string;
  location: string;
  source: string;
  appliedDate: string;
  status: JobStatus;
  notes: string;
}

export interface WeeklyReview {
  week: number;
  label: string;
  wins: string;
  blocker: string;
  nextPriority: string;
  hoursLogged: number;
  savedAt: string;
}

export interface ResourceItem {
  id: string;
  category: 'Windows & Sysmon' | 'Network & Wireshark' | 'Linux & CLI' | 'SOC Frameworks';
  title: string;
  summary: string;
  snippet: string;
  reference: string;
}

export interface UserProfile {
  name: string;
  initials: string;
  email: string;
  lastSyncedLabel: string;
}

export interface Soc50State {
  xp: number;
  activeDay: number;
  completedDays: number[];
  dayLogs: Record<number, DayLog>;
  habits: Habit[];
  completedHabitsToday: number[];
  skills: SkillNode[];
  projects: PortfolioProject[];
  jobs: JobApplication[];
  jobChecklist: Record<string, boolean>;
  weeklyReviews: WeeklyReview[];
  profile: UserProfile;
}

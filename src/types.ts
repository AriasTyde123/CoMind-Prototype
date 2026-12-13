export type NavKey = "dash" | "proj" | "meet" | "docs" | "track" | "auto"

export type ProjectStatus = "Active" | "Planning" | "On Hold" | "Completed"

export interface CorporateProject {
  id: string
  workspaceId: string
  name: string
  code: string
  owner: string
  division: string
  status: ProjectStatus
  targetDate: string
  budget: string
  progress: number
  description: string
  sheetName: string
}

export type TaskPriority = "High" | "Medium" | "Low"
export type TaskStatus = "To Do" | "In Progress" | "Done"

export interface TeamMember {
  id: string
  initials: string
  name: string
  shortName: string
  handle: string
  role: string
  division: string
  email: string
}

export interface AttendanceRecord {
  memberId: string
  name: string
  initials: string
  role: string
  status: "Present" | "Pending" | "Left"
  joinTime?: string
  leaveTime?: string
  durationMin: number
}

export interface TranscriptLine {
  id: string
  time: string
  speaker: string
  initials: string
  text: string
  isDecision?: boolean
  isAction?: boolean
}

export interface MeetingSession {
  id: string
  title: string
  project: string
  room: string
  meetCode: string
  date: string
  startTime: string
  elapsedSeconds: number
  isLive: boolean
  isPaused: boolean
  attendance: AttendanceRecord[]
  summary: string[]
  transcript: TranscriptLine[]
}

export interface SmartDoc {
  id: string
  title: string
  category: string
  updatedAt: string
  linkedMeetingId?: string
  discussion: string[]
  decisions: string[]
  notes: string
}

export interface ProjectTask {
  id: string
  projectId: string
  title: string
  assignee: string
  assigneeHandle: string
  deadline: string
  priority: TaskPriority
  status: TaskStatus
  progress: number
  sourceMeeting: string
  syncedToSheets: boolean
  lastSyncedAt: string
}

export interface DetectedActionItem {
  id: string
  title: string
  assignee: string
  assigneeHandle: string
  deadline: string
  priority: TaskPriority
  cta: string
  target: "sheets" | "tracker"
  approved: boolean
  sourceMeeting: string
}

export interface AutomationRule {
  id: string
  name: string
  trigger: string
  action: string
  enabled: boolean
  runsCount: number
  lastRun: string
  category: "Google Meet" | "Google Sheets" | "Smart Docs" | "Follow-up"
}

export interface AutomationLog {
  id: string
  time: string
  ruleName: string
  detail: string
  status: "Success" | "Synced"
}

export interface CopilotMessage {
  id: string
  sender: "ai" | "user"
  text: string
  time: string
  copyableText?: string
  actionLabel?: string
  actionDone?: boolean
}

export interface WorkspaceOption {
  id: string
  name: string
  plan: string
  licenses: number
  pricePerLicense: string
  project: string
  accountManager: string
}

export interface ToastNotice {
  id: string
  title: string
  detail?: string
}


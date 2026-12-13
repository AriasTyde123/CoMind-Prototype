import { useEffect, useState } from "react"
import AutomationsView from "./components/AutomationsView"
import CopilotPanel from "./components/CopilotPanel"
import {
  Avatar,
  CoMindLogo,
  LABEL_CLS,
  RenderWithMentions,
  downloadCsv,
  formatElapsed,
  icons,
} from "./components/Icons"
import LiveMeetModal, { type MeetWindowState } from "./components/LiveMeetModal"
import MeetingHubView from "./components/MeetingHubView"
import {
  AttendanceModal,
  CommandPaletteModal,
  MemberDetailModal,
  NewMeetingModal,
  SupportModal,
} from "./components/Modals"
import ProjectTrackerView from "./components/ProjectTrackerView"
import ProjectsView from "./components/ProjectsView"
import SmartDocsView from "./components/SmartDocsView"
import {
  INITIAL_ACTION_ITEMS,
  INITIAL_AUTOMATIONS,
  INITIAL_AUTOMATION_LOGS,
  INITIAL_COPILOT_MESSAGES,
  INITIAL_DOCS,
  INITIAL_MEETINGS,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  SIMULATED_LIVE_LINES,
  TEAM_MEMBERS,
  WORKSPACES,
  type SimulatedSpeechTurn,
} from "./data/mockData"
import type {
  AutomationLog,
  AutomationRule,
  CopilotMessage,
  CorporateProject,
  DetectedActionItem,
  MeetingSession,
  NavKey,
  ProjectTask,
  SmartDoc,
  TaskPriority,
  TaskStatus,
  TeamMember,
  ToastNotice,
} from "./types"

const NAV_ITEMS: { k: NavKey; label: string; sub?: string }[] = [
  { k: "dash", label: "Dashboard" },
  { k: "proj", label: "Projects", sub: "Per Corporate · CRUD" },
  { k: "meet", label: "Meeting Hub", sub: "Google Meet Sync" },
  { k: "docs", label: "Smart Docs & Notes" },
  { k: "track", label: "Project Tracker", sub: "Spreadsheet Sync" },
  { k: "auto", label: "AI Automations" },
]

function nowTimeStr() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

export default function App() {
  // Navigation & workspace state
  const [activeNav, setActiveNav] = useState<NavKey>("dash")
  const [workspaceIdx, setWorkspaceIdx] = useState(0)
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false)

  // Core data state
  const [projects, setProjects] = useState<CorporateProject[]>(INITIAL_PROJECTS)
  const [activeProjectId, setActiveProjectId] = useState<string>(INITIAL_PROJECTS[0].id)
  const [meetings, setMeetings] = useState<MeetingSession[]>(INITIAL_MEETINGS)
  const [activeMeetingId, setActiveMeetingId] = useState<string>(INITIAL_MEETINGS[0].id)
  const [simLineIdx, setSimLineIdx] = useState(0)

  const [docs, setDocs] = useState<SmartDoc[]>(INITIAL_DOCS)
  const [activeDocId, setActiveDocId] = useState<string>(INITIAL_DOCS[0].id)

  const [tasks, setTasks] = useState<ProjectTask[]>(INITIAL_TASKS)
  const [actionItems, setActionItems] = useState<DetectedActionItem[]>(INITIAL_ACTION_ITEMS)
  const [autoUpdatedCount, setAutoUpdatedCount] = useState(2)

  const [rules, setRules] = useState<AutomationRule[]>(INITIAL_AUTOMATIONS)
  const [logs, setLogs] = useState<AutomationLog[]>(INITIAL_AUTOMATION_LOGS)

  // Integrations & sync simulation
  const [meetConnected, setMeetConnected] = useState(true)
  const [sheetsConnected, setSheetsConnected] = useState(true)
  const [isSyncingSheets, setIsSyncingSheets] = useState(false)
  const [lastSheetSync, setLastSheetSync] = useState("09:42")

  // Copilot state
  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>(INITIAL_COPILOT_MESSAGES)
  const [isCopilotThinking, setIsCopilotThinking] = useState(false)
  const [isRefreshingSummary, setIsRefreshingSummary] = useState(false)

  // Live Meet simulation window state
  const [liveMeetOpen, setLiveMeetOpen] = useState(false)
  const [meetWindowState, setMeetWindowState] = useState<MeetWindowState>("restored")

  // Modals & search
  const [showNewMeeting, setShowNewMeeting] = useState(false)
  const [showAttendanceModal, setShowAttendanceModal] = useState(false)
  const [showCommandPalette, setShowCommandPalette] = useState(false)
  const [commandQuery, setCommandQuery] = useState("")
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null)
  const [showSupportModal, setShowSupportModal] = useState(false)

  // Inline quick add on Dashboard doc
  const [quickDecision, setQuickDecision] = useState("")

  // Toast notifications
  const [toasts, setToasts] = useState<ToastNotice[]>([])

  const workspace = WORKSPACES[workspaceIdx]
  const corporateProjects = projects.filter((p) => p.workspaceId === workspace.id)
  const activeProject =
    projects.find((p) => p.id === activeProjectId && p.workspaceId === workspace.id) ??
    corporateProjects[0] ??
    projects[0]
  const activeProjectTasks = activeProject ? tasks.filter((t) => t.projectId === activeProject.id) : tasks
  const activeMeeting = meetings.find((m) => m.id === activeMeetingId) ?? meetings[0]
  const liveMeeting = meetings.find((m) => m.isLive) ?? activeMeeting
  const primaryDoc = docs[0]

  const notify = (title: string, detail?: string) => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((prev) => [...prev.slice(-2), { id, title, detail }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }

  const pushLog = (ruleName: string, detail: string, status: "Success" | "Synced" = "Success") => {
    setLogs((prev) => [{ id: `log-${Date.now()}`, time: nowTimeStr(), ruleName, detail, status }, ...prev])
  }

  // Live ticking elapsed timer for active Google Meet sessions
  useEffect(() => {
    const timer = window.setInterval(() => {
      setMeetings((prev) =>
        prev.map((m) => (m.isLive && !m.isPaused ? { ...m, elapsedSeconds: m.elapsedSeconds + 1 } : m)),
      )
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Keyboard shortcut Cmd+K / Ctrl+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setShowCommandPalette(true)
      }
      if (e.key === "Escape") {
        setShowCommandPalette(false)
        setShowNewMeeting(false)
        setShowAttendanceModal(false)
        setSelectedMember(null)
        setShowSupportModal(false)
        setWsDropdownOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // --- Handlers ---
  const handleExportAttendance = (meeting: MeetingSession) => {
    downloadCsv(
      `comind-attendance-${meeting.id}.csv`,
      ["Name", "Role", "Status", "Join Time", "Leave Time", "Duration (min)"],
      meeting.attendance.map((a) => [a.name, a.role, a.status, a.joinTime ?? "-", a.leaveTime ?? "-", a.durationMin]),
    )
    notify("Attendance Exported", `${meeting.attendance.length} records saved as CSV for HRIS.`)
    pushLog("Auto-Log Google Meet Attendance", `Exported CSV for "${meeting.title}"`, "Success")
  }

  const handleSimulateJoin = (meetingId: string, memberId: string) => {
    const t = nowTimeStr()
    setMeetings((prev) =>
      prev.map((m) => {
        if (m.id !== meetingId) return m
        return {
          ...m,
          attendance: m.attendance.map((a) =>
            a.memberId === memberId ? { ...a, status: "Present", joinTime: t, durationMin: 1 } : a,
          ),
        }
      }),
    )
    const person = activeMeeting.attendance.find((a) => a.memberId === memberId)
    notify("Attendee Checked In", `${person?.name ?? "Participant"} joined Google Meet at ${t}.`)
  }

  const handleCreateMeeting = (title: string, room: string, meetCode: string, invitedIds: string[]) => {
    const t = nowTimeStr()
    const newId = `meet-${Date.now()}`
    const invitedMembers = TEAM_MEMBERS.filter((m) => invitedIds.includes(m.id))
    const newSession: MeetingSession = {
      id: newId,
      title,
      project: workspace.project,
      room,
      meetCode,
      date: "Today",
      startTime: t,
      elapsedSeconds: 0,
      isLive: true,
      isPaused: false,
      attendance: invitedMembers.map((m, idx) => ({
        memberId: m.id,
        name: m.name,
        initials: m.initials,
        role: m.role,
        status: idx < Math.max(1, invitedMembers.length - 1) ? "Present" : "Pending",
        joinTime: idx < Math.max(1, invitedMembers.length - 1) ? t : undefined,
        durationMin: idx < Math.max(1, invitedMembers.length - 1) ? 1 : 0,
      })),
      summary: [
        `Live Google Meet sync initialized for "${title}".`,
        "CoMind AI is listening for key decisions and action items.",
      ],
      transcript: [
        {
          id: `tr-init-${Date.now()}`,
          time: t,
          speaker: "Rahma Hidayat",
          initials: "RH",
          text: `Halo semua, sesi ${title} dimulai. CoMind AI aktif merekam kehadiran dan tindak lanjut.`,
        },
      ],
    }
    setMeetings((prev) => [newSession, ...prev.map((m) => ({ ...m, isLive: false }))])
    setActiveMeetingId(newId)
    setShowNewMeeting(false)
    setActiveNav("meet")
    setLiveMeetOpen(true)
    setMeetWindowState("restored")
    notify("Live AI Meeting Started", `Connected to ${meetCode}`)
    pushLog("Auto-Log Google Meet Attendance", `Started live capture for "${title}"`, "Success")
  }

  const handleOpenLiveMeet = (id?: string) => {
    if (id) setActiveMeetingId(id)
    setLiveMeetOpen(true)
    setMeetWindowState("restored")
  }

  const handleLiveSpeechTurn = (meetingId: string, turn: SimulatedSpeechTurn) => {
    const t = nowTimeStr()
    setMeetings((prev) =>
      prev.map((m) => {
        if (m.id !== meetingId) return m
        const alreadyLogged = m.transcript.some((line) => line.text === turn.text)
        const nextTranscript = alreadyLogged
          ? m.transcript
          : [
              ...m.transcript,
              {
                id: `tr-live-${Date.now()}-${Math.random()}`,
                time: t,
                speaker: turn.speaker,
                initials: turn.initials,
                text: turn.text,
                isDecision: turn.isDecision,
                isAction: turn.isAction,
              },
            ]
        return {
          ...m,
          transcript: nextTranscript,
          summary: turn.isDecision && !m.summary.includes(turn.text) ? [...m.summary.slice(0, 2), turn.text] : m.summary,
        }
      }),
    )
    if (turn.isAction && turn.actionTitle) {
      setActionItems((prev) => {
        if (prev.some((a) => a.title === turn.actionTitle)) return prev
        return [
          {
            id: `ai-live-${Date.now()}`,
            title: turn.actionTitle!,
            assignee: turn.actionAssignee ?? "Budi S.",
            assigneeHandle: turn.actionHandle ?? "@Budi",
            deadline: turn.actionDeadline ?? "20 Nov",
            priority: "High",
            cta: "Approve & Add to Tracker",
            target: "tracker",
            approved: false,
            sourceMeeting: activeMeeting.title,
          },
          ...prev,
        ]
      })
    }
  }

  const handleUserSpeakInMeet = (meetingId: string, text: string) => {
    const t = nowTimeStr()
    const isAction = /@|tolong|mohon|deadline|tugas|action|update|kirim/i.test(text)
    const isDecision = /sepakat|setuju|approve|putuskan|kunci|final/i.test(text)
    setMeetings((prev) =>
      prev.map((m) =>
        m.id === meetingId
          ? {
              ...m,
              transcript: [
                ...m.transcript,
                {
                  id: `tr-self-${Date.now()}`,
                  time: t,
                  speaker: "Rahma Hidayat",
                  initials: "RH",
                  text,
                  isDecision,
                  isAction,
                },
              ],
            }
          : m,
      ),
    )
    notify("Voice Captured", "Ucapan Anda ditambahkan ke Live Transcript.")
  }

  const handleTogglePauseMeeting = (id: string) => {
    setMeetings((prev) => prev.map((m) => (m.id === id ? { ...m, isPaused: !m.isPaused } : m)))
  }

  const handleEndMeeting = (id: string) => {
    const target = meetings.find((m) => m.id === id)
    if (!target) return
    setMeetings((prev) => prev.map((m) => (m.id === id ? { ...m, isLive: false, isPaused: false } : m)))
    const newDoc: SmartDoc = {
      id: `doc-${Date.now()}`,
      title: `Minutes — ${target.title}`,
      category: "Smart Doc",
      updatedAt: "Just now",
      linkedMeetingId: target.id,
      discussion: target.summary,
      decisions: target.transcript.filter((l) => l.isDecision).map((l) => `${l.speaker}: ${l.text}`),
      notes: `Auto-compiled by CoMind AI from ${target.meetCode}. Attendance: ${target.attendance.filter((a) => a.status === "Present").length}/${target.attendance.length}.`,
    }
    setDocs((prev) => [newDoc, ...prev])
    notify("Meeting Ended & Compiled", "Executive Smart Doc generated automatically.")
    pushLog("Executive Minutes Generator", `Compiled Smart Doc for "${target.title}"`, "Success")
  }

  const handleSimulateSpeaker = (id: string) => {
    const line = SIMULATED_LIVE_LINES[simLineIdx % SIMULATED_LIVE_LINES.length]
    setSimLineIdx((n) => n + 1)
    const t = nowTimeStr()
    setMeetings((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              transcript: [...m.transcript, { ...line, id: `tr-${Date.now()}`, time: t }],
              summary: line.isDecision ? [...m.summary.slice(0, 2), line.text] : m.summary,
            }
          : m,
      ),
    )
    if (line.isAction) {
      const item: DetectedActionItem = {
        id: `ai-${Date.now()}`,
        title: "Prepare Division Attendance Recap",
        assignee: "Fajar N.",
        assigneeHandle: "@Fajar",
        deadline: "19 Nov",
        priority: "Medium",
        cta: "Approve & Add to Tracker",
        target: "tracker",
        approved: false,
        sourceMeeting: activeMeeting.title,
      }
      setActionItems((prev) => [item, ...prev])
      notify("AI Detected New Action Item", "Review & approve in CoMind Proactive AI panel.")
    } else {
      notify("Live Transcript Updated", `${line.speaker} spoke (${t}).`)
    }
  }

  // Task handlers
  const handleCycleStatus = (id: string) => {
    const order: TaskStatus[] = ["To Do", "In Progress", "Done"]
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t
        const next = order[(order.indexOf(t.status) + 1) % order.length]
        return {
          ...t,
          status: next,
          progress: next === "Done" ? 100 : next === "In Progress" ? Math.max(50, t.progress) : 0,
          lastSyncedAt: nowTimeStr(),
        }
      }),
    )
    setLastSheetSync(nowTimeStr())
    pushLog("Two-Way Google Sheets Sync", "Updated task status in Q4_Digital_Transformation.gsheet", "Synced")
  }

  const handleCyclePriority = (id: string) => {
    const order: TaskPriority[] = ["High", "Medium", "Low"]
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, priority: order[(order.indexOf(t.priority) + 1) % order.length] } : t)),
    )
  }

  const handleUpdateProgress = (id: string, progress: number) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              progress,
              status: progress === 100 ? "Done" : progress === 0 ? "To Do" : "In Progress",
              lastSyncedAt: nowTimeStr(),
            }
          : t,
      ),
    )
  }

  // Corporate Project CRUD handlers
  const handleSelectProject = (project: CorporateProject) => {
    const wsIndex = WORKSPACES.findIndex((w) => w.id === project.workspaceId)
    if (wsIndex !== -1 && wsIndex !== workspaceIdx) {
      setWorkspaceIdx(wsIndex)
    }
    setActiveProjectId(project.id)
    notify("Active Project Switched", `${project.name} (${project.code})`)
  }

  const handleCreateProject = (project: Omit<CorporateProject, "id">) => {
    const created: CorporateProject = { ...project, id: `proj-${Date.now()}` }
    setProjects((prev) => [created, ...prev])
    if (created.workspaceId === workspace.id) {
      setActiveProjectId(created.id)
    }
    notify("Project Created", `"${created.name}" ditambahkan ke ${WORKSPACES.find((w) => w.id === created.workspaceId)?.name ?? "Corporate"}.`)
    pushLog("Corporate Portfolio", `Created project "${created.name}" (${created.code})`, "Success")
  }

  const handleUpdateProject = (updated: CorporateProject) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
    notify("Project Updated", `"${updated.name}" berhasil diperbarui.`)
    pushLog("Corporate Portfolio", `Updated project "${updated.name}" (${updated.progress}%)`, "Success")
  }

  const handleDeleteProject = (id: string) => {
    const target = projects.find((p) => p.id === id)
    setProjects((prev) => {
      const remaining = prev.filter((p) => p.id !== id)
      if (activeProjectId === id) {
        const nextForWs = remaining.find((p) => p.workspaceId === workspace.id) ?? remaining[0]
        if (nextForWs) setActiveProjectId(nextForWs.id)
      }
      return remaining
    })
    setTasks((prev) => prev.filter((t) => t.projectId !== id))
    if (target) {
      notify("Project Deleted", `"${target.name}" telah dihapus.`)
      pushLog("Corporate Portfolio", `Deleted project "${target.name}"`, "Success")
    }
  }

  const handleAddTask = (task: Omit<ProjectTask, "id" | "projectId" | "syncedToSheets" | "lastSyncedAt">) => {
    const created: ProjectTask = {
      ...task,
      id: `t-${Date.now()}`,
      projectId: activeProject?.id ?? "proj-nus-1",
      syncedToSheets: sheetsConnected,
      lastSyncedAt: nowTimeStr(),
    }
    setTasks((prev) => [created, ...prev])
    setLastSheetSync(nowTimeStr())
    notify("Task Added & Synced", `"${task.title}" assigned to ${task.assignee}.`)
    pushLog("Two-Way Google Sheets Sync", `Inserted row "${task.title}"`, "Synced")
  }

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
    notify("Task Removed", "Project Tracker and Sheets reference updated.")
  }

  const handleSyncSheets = () => {
    setIsSyncingSheets(true)
    window.setTimeout(() => {
      setIsSyncingSheets(false)
      const t = nowTimeStr()
      setLastSheetSync(t)
      setTasks((prev) => prev.map((task) => ({ ...task, syncedToSheets: true, lastSyncedAt: t })))
      notify("Google Sheets Synced", `${tasks.length} tasks verified in Q4_Digital_Transformation.gsheet.`)
      pushLog("Two-Way Google Sheets Sync", `Full sync completed (${tasks.length} rows)`, "Synced")
    }, 850)
  }

  const handleExportTasksCsv = () => {
    downloadCsv(
      "comind-project-tracker.csv",
      ["Task Name", "Assignee", "Deadline", "Priority", "Status", "Progress %", "Source Meeting"],
      tasks.map((t) => [t.title, t.assignee, t.deadline, t.priority, t.status, t.progress, t.sourceMeeting]),
    )
    notify("Project Tracker Exported", `${tasks.length} tasks saved to CSV.`)
  }

  // Action item approval in Copilot
  const handleApproveAction = (id: string) => {
    const item = actionItems.find((a) => a.id === id)
    if (!item || item.approved) return
    setActionItems((prev) => prev.map((a) => (a.id === id ? { ...a, approved: true } : a)))
    setAutoUpdatedCount((c) => c + 1)
    setLastSheetSync(nowTimeStr())

    // Update existing similar task or add new one
    const exists = tasks.some((t) => t.title.toLowerCase().includes(item.title.toLowerCase().slice(0, 12)))
    if (!exists) {
      setTasks((prev) => [
        {
          id: `t-ai-${Date.now()}`,
          projectId: activeProject?.id ?? "proj-nus-1",
          title: item.title,
          assignee: item.assignee,
          assigneeHandle: item.assigneeHandle,
          deadline: item.deadline,
          priority: item.priority,
          status: "In Progress",
          progress: 25,
          sourceMeeting: item.sourceMeeting,
          syncedToSheets: true,
          lastSyncedAt: nowTimeStr(),
        },
        ...prev,
      ])
    }

    notify(
      item.target === "sheets" ? "Synced to Google Sheets" : "Added to Project Tracker",
      `"${item.title}" assigned to ${item.assigneeHandle}.`,
    )
    pushLog("Two-Way Google Sheets Sync", `Approved AI action "${item.title}" → ${item.assigneeHandle}`, "Synced")
  }

  // Copilot chat simulation
  const handleSendPrompt = (prompt: string) => {
    const userMsg: CopilotMessage = {
      id: `msg-u-${Date.now()}`,
      sender: "user",
      text: prompt,
      time: nowTimeStr(),
    }
    setCopilotMessages((prev) => [...prev, userMsg])
    setIsCopilotThinking(true)

    window.setTimeout(() => {
      const lower = prompt.toLowerCase()
      const highPending = tasks.filter((t) => t.priority === "High" && t.status !== "Done")
      const presentCount = liveMeeting.attendance.filter((a) => a.status === "Present").length
      let reply = ""
      let copyableText: string | undefined

      if (lower.includes("email") || lower.includes("follow-up") || lower.includes("draft")) {
        copyableText = `Subject: Follow-up & Action Items — ${liveMeeting.title}\n\nHalo Tim,\n\nTerima kasih atas partisipasinya (${presentCount}/${liveMeeting.attendance.length} hadir). Berikut ringkasan tindak lanjut prioritas:\n${highPending.map((t) => `- ${t.title} (${t.assignee}, tenggat ${t.deadline})`).join("\n")}\n\nSeluruh status telah tersinkronisasi otomatis ke Google Sheets.\n\nSalam,\nRahma Hidayat`
        reply = `Saya telah menyusun draf email follow-up berdasarkan rapat "${liveMeeting.title}":\n\n${copyableText}`
      } else if (lower.includes("attendance") || lower.includes("hadir") || lower.includes("absen")) {
        const pendingNames = liveMeeting.attendance.filter((a) => a.status !== "Present").map((a) => a.name)
        reply = `Status Kehadiran "${liveMeeting.title}":\n• Hadir: ${presentCount}/${liveMeeting.attendance.length} (${Math.round((presentCount / liveMeeting.attendance.length) * 100)}%)\n• Belum bergabung: ${pendingNames.length ? pendingNames.join(", ") : "Semua peserta sudah hadir!"}\n\nAnda dapat klik "Export Attendance" untuk mengunduh laporan CSV HRIS.`
      } else if (lower.includes("blocker") || lower.includes("ringkas") || lower.includes("summary") || lower.includes("tugas")) {
        reply = `Analisis Prioritas ${workspace.project}:\n• Tugas High-Priority aktif: ${highPending.length} item (${highPending.map((t) => t.title).join("; ")}).\n• Blocker utama: Vendor security assessment sebelum 20 Nov.\n• Sinkronisasi Sheets terakhir: ${lastSheetSync}.`
      } else {
        reply = `CoMind AI memeriksa workspace ${workspace.name}:\n• Rapat aktif: "${liveMeeting.title}" (${presentCount}/${liveMeeting.attendance.length} hadir).\n• Progres Project Tracker: ${tasks.filter((t) => t.status === "Done").length}/${tasks.length} selesai.\n• ${actionItems.filter((a) => !a.approved).length} action item menunggu persetujuan Anda di panel kanan.`
      }

      setCopilotMessages((prev) => [
        ...prev,
        { id: `msg-a-${Date.now()}`, sender: "ai", text: reply, time: nowTimeStr(), copyableText },
      ])
      setIsCopilotThinking(false)
    }, 550)
  }

  const handleRefreshSummary = () => {
    setIsRefreshingSummary(true)
    window.setTimeout(() => {
      setIsRefreshingSummary(false)
      notify("AI Summary Refreshed", `Re-analyzed ${liveMeeting.transcript.length} transcript lines.`)
    }, 650)
  }

  // Smart Docs handlers
  const handleCreateDoc = (title: string, category: string) => {
    const newDoc: SmartDoc = {
      id: `doc-${Date.now()}`,
      title,
      category,
      updatedAt: "Just now",
      discussion: ["Initial alignment notes captured in CoMind workspace."],
      decisions: ["@Rahma coordinates next milestone review with division leads."],
      notes: "",
    }
    setDocs((prev) => [newDoc, ...prev])
    setActiveDocId(newDoc.id)
    notify("Smart Doc Created", `"${title}" added to workspace.`)
  }

  const handleUpdateDoc = (updated: SmartDoc) => {
    setDocs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
  }

  const handleExtractFromDoc = (doc: SmartDoc) => {
    const item: DetectedActionItem = {
      id: `ai-doc-${Date.now()}`,
      title: `Follow up: ${doc.title.slice(0, 28)}`,
      assignee: "Andi P.",
      assigneeHandle: "@Andi",
      deadline: "24 Nov",
      priority: "Medium",
      cta: "Approve & Add to Tracker",
      target: "tracker",
      approved: false,
      sourceMeeting: doc.title,
    }
    setActionItems((prev) => [item, ...prev])
    notify("Action Item Extracted", "Added to CoMind Proactive AI panel for approval.")
  }

  const handleCopyText = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {})
    notify("Copied to Clipboard", "Ready to paste into email or Slack.")
  }

  const handleCopyDocMarkdown = (doc: SmartDoc) => {
    const md = `# ${doc.title}\n\n## Discussion\n${doc.discussion.map((x) => `- ${x}`).join("\n")}\n\n## Key Decisions\n${doc.decisions.map((x, i) => `${i + 1}. ${x}`).join("\n")}\n\n## Notes\n${doc.notes}`
    handleCopyText(md)
  }

  // Automations handlers
  const handleToggleRule = (id: string) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)))
  }

  const handleRunRule = (id: string) => {
    const rule = rules.find((r) => r.id === id)
    if (!rule) return
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, runsCount: r.runsCount + 1, lastRun: "Just now" } : r)))
    pushLog(rule.name, `Manual simulation executed: ${rule.action}`, "Success")
    notify("Automation Executed", `${rule.name} completed successfully.`)
  }

  const handleCreateRule = (name: string, trigger: string, action: string, category: AutomationRule["category"]) => {
    const created: AutomationRule = {
      id: `auto-${Date.now()}`,
      name,
      trigger,
      action,
      category,
      enabled: true,
      runsCount: 0,
      lastRun: "Never",
    }
    setRules((prev) => [created, ...prev])
    notify("Automation Created", `"${name}" is now active in the background.`)
  }

  const presentCount = liveMeeting.attendance.filter((a) => a.status === "Present").length
  const pendingCount = liveMeeting.attendance.length - presentCount

  return (
    <div className="grid h-screen min-w-[1280px] grid-cols-[240px_1fr_340px] overflow-hidden text-[13px] text-[#111]">
      {/* Sidebar */}
      <aside className="flex h-full min-h-0 flex-col overflow-y-auto border-r border-[#DCDAD5] bg-[#F3F2EF]/80 px-4 py-5">
        <button
          type="button"
          onClick={() => setActiveNav("dash")}
          className="flex items-center gap-3 px-1 text-left"
        >
          <CoMindLogo size={38} />
          <span className="text-[17px] font-medium tracking-[0.32em]">COMIND</span>
        </button>

        {/* Workspace Switcher */}
        <div className="relative mt-6">
          <button
            type="button"
            onClick={() => setWsDropdownOpen((v) => !v)}
            className="flex w-full items-center justify-between border border-[#111] bg-white px-3 py-2.5 text-left hover:bg-[#F3F2EF]/40"
          >
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-medium leading-tight">{workspace.name}</span>
              <span className={`${LABEL_CLS} text-[9px]`}>{workspace.plan}</span>
            </span>
            <span className="text-[#6B6B6B]">⌄</span>
          </button>
          {wsDropdownOpen && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1 border border-[#111] bg-white shadow-[4px_4px_0_#111]">
              {WORKSPACES.map((ws, idx) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    setWorkspaceIdx(idx)
                    const firstProj = projects.find((p) => p.workspaceId === ws.id)
                    if (firstProj) setActiveProjectId(firstProj.id)
                    setWsDropdownOpen(false)
                    notify("Workspace Switched", `Active organization: ${ws.name}`)
                  }}
                  className={`block w-full border-b border-[#DCDAD5] px-3 py-2 text-left last:border-0 hover:bg-[#F3F2EF] ${idx === workspaceIdx ? "bg-[#F3F2EF] font-medium" : ""}`}
                >
                  <div className="text-[12px]">{ws.name}</div>
                  <div className="text-[10px] text-[#6B6B6B]">{ws.plan}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={`${LABEL_CLS} mb-2 mt-7 px-1`}>Workspace</div>
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((n) => {
            const isActive = activeNav === n.k
            return (
              <button
                key={n.k}
                type="button"
                onClick={() => setActiveNav(n.k)}
                className={`flex w-full items-center gap-3 border px-3 py-2.5 text-left transition-colors ${
                  isActive
                    ? "border-[#111] bg-[#F3F2EF] font-medium"
                    : "border-transparent text-[#262626] hover:border-[#DCDAD5] hover:bg-white"
                }`}
              >
                {icons[n.k]}
                <span className="leading-tight">
                  {n.label}
                  {n.sub && <span className="block text-[10px] tracking-wide text-[#6B6B6B]">{n.sub}</span>}
                </span>
              </button>
            )
          })}
        </nav>

        <div className="mt-auto">
          <div className={`${LABEL_CLS} mb-2 px-1`}>Integrations</div>
          <button
            type="button"
            onClick={() => {
              setMeetConnected((v) => !v)
              notify(meetConnected ? "Google Meet Paused" : "Google Meet Connected", "Click anytime to toggle live sync.")
            }}
            className="flex w-full items-center justify-between border-t border-[#DCDAD5] px-1 py-2 text-left text-[12px] text-[#262626] hover:text-[#111]"
          >
            <span className="flex items-center gap-2">
              <span className={`h-2 w-2 rotate-45 border border-[#111] ${meetConnected ? "bg-[#111]" : "bg-white"}`} />
              Google Meet {meetConnected ? "Connected" : "Paused"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSheetsConnected((v) => !v)
              if (!sheetsConnected) handleSyncSheets()
              else notify("Google Sheets Paused", "Auto-sync temporarily paused.")
            }}
            className="flex w-full items-center justify-between border-t border-[#DCDAD5] px-1 py-2 text-left text-[12px] text-[#262626] hover:text-[#111]"
          >
            <span className="flex items-center gap-2">
              <span className={`h-2 w-2 rotate-45 border border-[#111] ${sheetsConnected ? "bg-[#111]" : "bg-white"}`} />
              Google Sheets {sheetsConnected ? "Synced" : "Paused"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowSupportModal(true)}
            className="mt-3 flex w-full items-center gap-3 border border-[#111] bg-white p-3 text-left transition-colors hover:bg-[#F3F2EF]"
          >
            <Avatar i="RH" className="h-9 w-9 !bg-[#111] !text-white" />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate font-medium">Rahma Hidayat</div>
              <div className="truncate text-[11px] text-[#6B6B6B]">Head of Operations</div>
            </div>
            <span className="text-[#6B6B6B]" title="Enterprise Support & Licenses">
              {icons.help}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex min-h-0 min-w-0 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center gap-4 border-b border-[#DCDAD5] px-6">
          <div className="text-[12px] text-[#6B6B6B]">
            <button
              type="button"
              onClick={() => setActiveNav("proj")}
              className="hover:text-[#111] hover:underline"
            >
              Projects ({corporateProjects.length})
            </button>{" "}
            <span className="mx-1">/</span>{" "}
            <span className="font-medium text-[#111]">{activeProject?.name ?? workspace.project}</span>
            {activeNav !== "dash" && (
              <>
                <span className="mx-1">/</span>
                <span className="text-[#111]">{NAV_ITEMS.find((n) => n.k === activeNav)?.label}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowCommandPalette(true)}
            className="ml-auto flex w-[340px] items-center gap-2 border border-[#111] bg-white px-3 py-2 text-left hover:bg-[#F3F2EF]/40"
          >
            {icons.search}
            <span className="w-full text-[13px] text-[#6B6B6B]">Ask CoMind AI or search docs...</span>
            <kbd className="border border-[#DCDAD5] px-1 text-[10px] text-[#6B6B6B]">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={() => setShowNewMeeting(true)}
            className="bg-[#111] px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-white hover:bg-[#262626]"
          >
            + New AI Meeting
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-auto p-6">
          {activeNav === "dash" && (
            <>
              {/* Live Meeting Banner */}
              <section className="relative border border-[#111] bg-white p-6">
                <div
                  className="pointer-events-none absolute right-0 top-0 h-full w-64 opacity-60"
                  style={{ backgroundImage: "repeating-radial-gradient(circle at 100% 0, transparent 0 14px, #DCDAD5 14px 15px)" }}
                />
                <div className="relative flex items-start justify-between gap-8">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenLiveMeet(liveMeeting.id)}
                        className="inline-flex items-center gap-2 border border-[#111] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.2em] hover:bg-[#111] hover:text-white"
                      >
                        <span className="h-2 w-2 rotate-45 border border-current bg-current" />
                        {liveMeeting.isLive ? "LIVE SYNC • GOOGLE MEET" : "LAST SYNC • GOOGLE MEET"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenLiveMeet(liveMeeting.id)}
                        className="bg-[#111] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-white hover:bg-[#262626]"
                      >
                        ▶ Join Live Meet
                      </button>
                    </div>
                    <h1
                      onClick={() => handleOpenLiveMeet(liveMeeting.id)}
                      className="mt-4 cursor-pointer text-[26px] font-normal leading-tight tracking-tight hover:underline"
                    >
                      {liveMeeting.title}
                    </h1>
                    <p className="mt-1 text-[12px] text-[#6B6B6B]">
                      Started {liveMeeting.startTime} · Elapsed{" "}
                      <span className="font-medium text-[#111] tabular-nums">{formatElapsed(liveMeeting.elapsedSeconds)}</span> ·{" "}
                      {liveMeeting.room} ·{" "}
                      <button
                        type="button"
                        onClick={() => handleOpenLiveMeet(liveMeeting.id)}
                        className="text-[#111] underline decoration-dotted hover:font-medium"
                      >
                        {liveMeeting.meetCode}
                      </button>
                    </p>
                  </div>

                  <div className="w-[410px] border border-[#DCDAD5] bg-[#F3F2EF]/70 p-4">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setShowAttendanceModal(true)}
                        className={`${LABEL_CLS} hover:text-[#111] hover:underline`}
                      >
                        Automated Attendance →
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportAttendance(liveMeeting)}
                        className="border border-[#111] bg-white px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] hover:bg-[#111] hover:text-white"
                      >
                        Export Attendance
                      </button>
                    </div>
                    <div
                      onClick={() => setShowAttendanceModal(true)}
                      className="mt-3 flex cursor-pointer items-center gap-3"
                    >
                      <div className="flex -space-x-2">
                        {liveMeeting.attendance.slice(0, 5).map((a) => (
                          <Avatar key={a.memberId} i={a.initials} />
                        ))}
                        {liveMeeting.attendance.length > 5 && (
                          <Avatar i={`+${liveMeeting.attendance.length - 5}`} className="!bg-[#111] !text-white" />
                        )}
                      </div>
                      <div>
                        <span className="text-[22px] font-medium tabular-nums">
                          {presentCount}/{liveMeeting.attendance.length}
                        </span>{" "}
                        <span className="text-[12px] text-[#6B6B6B]">Attendees Present</span>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-5 border-t border-[#DCDAD5] pt-2 text-[12px]">
                      {liveMeeting.attendance
                        .filter((a) => a.status === "Present")
                        .slice(1, 3)
                        .map((a) => (
                          <span key={a.memberId}>
                            {a.name.split(" ")[0]} {a.name.split(" ")[1]?.[0]}.{" "}
                            <b className="font-medium tabular-nums">{a.joinTime}</b>
                          </span>
                        ))}
                      <button
                        type="button"
                        onClick={() => setShowAttendanceModal(true)}
                        className="text-[#6B6B6B] underline decoration-dotted hover:text-[#111]"
                      >
                        {pendingCount} pending
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-5">
                {/* Smart Doc Summary Card */}
                <section className="border border-[#111] bg-white">
                  <div className="flex items-center justify-between border-b border-[#DCDAD5] px-5 py-3">
                    <h2 className="text-[15px] font-medium">{primaryDoc.title}</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDocId(primaryDoc.id)
                        setActiveNav("docs")
                      }}
                      className={`${LABEL_CLS} hover:text-[#111] hover:underline`}
                    >
                      Open Smart Doc →
                    </button>
                  </div>
                  <div className="space-y-4 px-5 py-4 leading-relaxed text-[#262626]">
                    <div>
                      <div className={`${LABEL_CLS} mb-1.5`}>01 · Discussion</div>
                      <ul className="list-['—_'] space-y-1.5 pl-4">
                        {primaryDoc.discussion.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className={`${LABEL_CLS} mb-1.5`}>02 · Key Decisions</div>
                      <ol className="space-y-2">
                        {primaryDoc.decisions.map((d, i) => (
                          <li key={i} className="flex gap-3 border-l-2 border-[#111] bg-[#F3F2EF]/60 py-1.5 pl-3 pr-2">
                            <span className="text-[#6B6B6B]">D{i + 1}</span>
                            <span>
                              <RenderWithMentions text={d} members={TEAM_MEMBERS} onSelectMember={setSelectedMember} />
                            </span>
                          </li>
                        ))}
                      </ol>
                      <form
                        className="mt-3 flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault()
                          if (!quickDecision.trim()) return
                          handleUpdateDoc({
                            ...primaryDoc,
                            updatedAt: "Just now",
                            decisions: [...primaryDoc.decisions, quickDecision.trim()],
                          })
                          setQuickDecision("")
                          notify("Decision Logged", "Saved to Executive Meeting Minutes.")
                        }}
                      >
                        <input
                          value={quickDecision}
                          onChange={(e) => setQuickDecision(e.target.value)}
                          placeholder="+ Add quick decision (use @Budi, @Citra)..."
                          className="flex-1 border border-[#DCDAD5] px-2.5 py-1.5 text-[12px] outline-none focus:border-[#111]"
                        />
                        <button
                          type="submit"
                          className="border border-[#111] px-3 py-1 text-[10px] font-medium uppercase tracking-wider hover:bg-[#111] hover:text-white"
                        >
                          Add
                        </button>
                      </form>
                    </div>
                  </div>
                </section>

                {/* Project Tracker Card */}
                <section className="border border-[#111] bg-white">
                  <div className="flex items-center justify-between border-b border-[#DCDAD5] px-5 py-3">
                    <button
                      type="button"
                      onClick={() => setActiveNav("track")}
                      className="text-[15px] font-medium hover:underline"
                    >
                      Project Tracker
                    </button>
                    <button
                      type="button"
                      onClick={handleSyncSheets}
                      className="border border-[#111] px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.16em] hover:bg-[#111] hover:text-white"
                    >
                      {isSyncingSheets ? "Syncing Sheets..." : "Auto-extracted by CoMind AI"}
                    </button>
                  </div>
                  <table className="w-full text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-[#DCDAD5] bg-[#F3F2EF]/60">
                        {["Task Name", "Assignee", "Deadline", "Priority", "Synced Status"].map((h) => (
                          <th key={h} className={`${LABEL_CLS} px-3 py-2 text-[9px] font-medium first:pl-5`}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {activeProjectTasks.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-6 text-center text-[12px] text-[#6B6B6B]">
                            Belum ada tugas pada proyek <b>{activeProject?.name}</b>.{" "}
                            <button type="button" onClick={() => setActiveNav("track")} className="underline text-[#111]">
                              Tambah di Project Tracker →
                            </button>
                          </td>
                        </tr>
                      ) : (
                        activeProjectTasks.slice(0, 7).map((t) => (
                        <tr key={t.id} className="border-b border-[#DCDAD5] last:border-0 hover:bg-[#F3F2EF]/50">
                          <td className="py-2.5 pl-5 pr-3 font-medium">{t.title}</td>
                          <td className="px-3 text-[#262626]">{t.assignee}</td>
                          <td className="px-3 tabular-nums text-[#262626]">{t.deadline}</td>
                          <td className="px-3">
                            <button
                              type="button"
                              onClick={() => handleCyclePriority(t.id)}
                              className={`text-[11px] hover:underline ${t.priority === "High" ? "font-medium" : "text-[#6B6B6B]"}`}
                              title="Click to change priority"
                            >
                              {t.priority === "High" ? "▲ " : t.priority === "Medium" ? "■ " : "▽ "}
                              {t.priority}
                            </button>
                          </td>
                          <td className="px-3">
                            <button
                              type="button"
                              onClick={() => handleCycleStatus(t.id)}
                              title="Click to update status"
                              className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[10px] uppercase tracking-wider transition-colors ${
                                t.status === "Done"
                                  ? "border-[#111] bg-[#111] text-white"
                                  : "border-[#6B6B6B] text-[#262626] hover:border-[#111]"
                              }`}
                            >
                              {t.status}
                            </button>
                          </td>
                        </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </section>
              </div>
            </>
          )}

          {activeNav === "proj" && (
            <ProjectsView
              workspaces={WORKSPACES}
              activeWorkspace={workspace}
              projects={projects}
              activeProjectId={activeProject?.id ?? ""}
              tasks={tasks}
              members={TEAM_MEMBERS}
              onSelectProject={handleSelectProject}
              onCreateProject={handleCreateProject}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {activeNav === "meet" && (
            <MeetingHubView
              meetings={meetings}
              activeMeetingId={activeMeeting.id}
              onSelectMeeting={setActiveMeetingId}
              onTogglePause={handleTogglePauseMeeting}
              onEndMeeting={handleEndMeeting}
              onSimulateSpeaker={handleSimulateSpeaker}
              onSimulateJoin={handleSimulateJoin}
              onExportAttendance={handleExportAttendance}
              onOpenNewMeeting={() => setShowNewMeeting(true)}
              onJoinLiveMeet={handleOpenLiveMeet}
            />
          )}

          {activeNav === "docs" && (
            <SmartDocsView
              docs={docs}
              activeDocId={activeDocId}
              members={TEAM_MEMBERS}
              onSelectDoc={setActiveDocId}
              onCreateDoc={handleCreateDoc}
              onUpdateDoc={handleUpdateDoc}
              onSelectMember={setSelectedMember}
              onExtractActions={handleExtractFromDoc}
              onCopyMarkdown={handleCopyDocMarkdown}
            />
          )}

          {activeNav === "track" && (
            <ProjectTrackerView
              projectName={activeProject?.name ?? workspace.project}
              sheetName={activeProject?.sheetName ?? "Q4_Digital_Transformation.gsheet"}
              tasks={activeProjectTasks}
              members={TEAM_MEMBERS}
              isSyncingSheets={isSyncingSheets}
              lastSheetSync={lastSheetSync}
              onCycleStatus={handleCycleStatus}
              onCyclePriority={handleCyclePriority}
              onUpdateProgress={handleUpdateProgress}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onSyncSheets={handleSyncSheets}
              onExportCsv={handleExportTasksCsv}
            />
          )}

          {activeNav === "auto" && (
            <AutomationsView
              rules={rules}
              logs={logs}
              onToggleRule={handleToggleRule}
              onRunRule={handleRunRule}
              onCreateRule={handleCreateRule}
            />
          )}
        </div>
      </main>

      {/* Right Sidebar: CoMind Proactive AI Copilot */}
      <CopilotPanel
        summary={liveMeeting.summary}
        isRefreshingSummary={isRefreshingSummary}
        actionItems={actionItems}
        autoUpdatedCount={autoUpdatedCount}
        messages={copilotMessages}
        isThinking={isCopilotThinking}
        members={TEAM_MEMBERS}
        onRefreshSummary={handleRefreshSummary}
        onApproveAction={handleApproveAction}
        onSendPrompt={handleSendPrompt}
        onCopyText={handleCopyText}
        onSelectMember={setSelectedMember}
      />

      {/* Live Interactive Google Meet Simulation Window */}
      {liveMeetOpen && (
        <LiveMeetModal
          meeting={activeMeeting}
          windowState={meetWindowState}
          onChangeWindowState={setMeetWindowState}
          onClose={() => setLiveMeetOpen(false)}
          onSpeechTurn={(turn) => handleLiveSpeechTurn(activeMeeting.id, turn)}
          onUserSpeak={(text) => handleUserSpeakInMeet(activeMeeting.id, text)}
          onSimulateJoin={(memberId) => handleSimulateJoin(activeMeeting.id, memberId)}
          onExportAttendance={() => handleExportAttendance(activeMeeting)}
          onEndMeeting={() => handleEndMeeting(activeMeeting.id)}
        />
      )}

      {/* Modals */}
      {showNewMeeting && (
        <NewMeetingModal
          project={workspace.project}
          members={TEAM_MEMBERS}
          onClose={() => setShowNewMeeting(false)}
          onCreate={handleCreateMeeting}
        />
      )}

      {showAttendanceModal && (
        <AttendanceModal
          meeting={liveMeeting}
          onClose={() => setShowAttendanceModal(false)}
          onExport={() => handleExportAttendance(liveMeeting)}
          onSimulateJoin={(memberId) => handleSimulateJoin(liveMeeting.id, memberId)}
        />
      )}

      {showCommandPalette && (
        <CommandPaletteModal
          query={commandQuery}
          setQuery={setCommandQuery}
          tasks={tasks}
          docs={docs}
          meetings={meetings}
          onClose={() => {
            setShowCommandPalette(false)
            setCommandQuery("")
          }}
          onNavigate={setActiveNav}
          onSelectDoc={setActiveDocId}
          onAskAi={handleSendPrompt}
        />
      )}

      {selectedMember && (
        <MemberDetailModal
          member={selectedMember}
          tasks={tasks}
          onClose={() => setSelectedMember(null)}
        />
      )}

      {showSupportModal && (
        <SupportModal
          workspace={workspace}
          onClose={() => setShowSupportModal(false)}
          onNotify={notify}
        />
      )}

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto min-w-[300px] border border-[#111] bg-[#111] px-4 py-2.5 text-white shadow-[4px_4px_0_rgba(17,17,17,0.2)]"
            >
              <div className="text-[11px] font-medium uppercase tracking-[0.14em]">{t.title}</div>
              {t.detail && <div className="mt-0.5 text-[11px] text-[#DCDAD5]">{t.detail}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

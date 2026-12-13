import { useState } from "react"
import type { ProjectTask, TaskPriority, TaskStatus, TeamMember } from "../types"
import { LABEL_CLS, icons } from "./Icons"

interface Props {
  projectName: string
  sheetName: string
  tasks: ProjectTask[]
  members: TeamMember[]
  isSyncingSheets: boolean
  lastSheetSync: string
  onCycleStatus: (id: string) => void
  onCyclePriority: (id: string) => void
  onUpdateProgress: (id: string, progress: number) => void
  onAddTask: (task: Omit<ProjectTask, "id" | "projectId" | "syncedToSheets" | "lastSyncedAt">) => void
  onDeleteTask: (id: string) => void
  onSyncSheets: () => void
  onExportCsv: () => void
}

function parseDayOfMonth(deadline: string, fallback: number): number {
  const match = deadline.match(/(\d{1,2})/)
  if (!match) return fallback
  const n = Number(match[1])
  return Number.isFinite(n) && n >= 1 && n <= 31 ? n : fallback
}

const TIMELINE_START_DAY = 8
const TIMELINE_END_DAY = 29
const TIMELINE_DAYS = Array.from(
  { length: TIMELINE_END_DAY - TIMELINE_START_DAY + 1 },
  (_, i) => TIMELINE_START_DAY + i,
)
const TODAY_DAY = 13
const LAUNCH_DAY = 28

export default function ProjectTrackerView({
  projectName,
  sheetName,
  tasks,
  members,
  isSyncingSheets,
  lastSheetSync,
  onCycleStatus,
  onCyclePriority,
  onUpdateProgress,
  onAddTask,
  onDeleteTask,
  onSyncSheets,
  onExportCsv,
}: Props) {
  const [viewMode, setViewMode] = useState<"table" | "board" | "timeline">("table")
  const [statusFilter, setStatusFilter] = useState<"All" | TaskStatus>("All")
  const [priorityFilter, setPriorityFilter] = useState<"All" | TaskPriority>("All")
  const [adding, setAdding] = useState(false)

  const [title, setTitle] = useState("")
  const [assigneeIdx, setAssigneeIdx] = useState(0)
  const [deadline, setDeadline] = useState("26 Nov")
  const [priority, setPriority] = useState<TaskPriority>("Medium")

  const filtered = tasks.filter((t) => {
    if (statusFilter !== "All" && t.status !== statusFilter) return false
    if (priorityFilter !== "All" && t.priority !== priorityFilter) return false
    return true
  })

  const doneCount = tasks.filter((t) => t.status === "Done").length

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <section className="flex flex-wrap items-center justify-between gap-4 border border-[#111] bg-white px-5 py-4">
        <div>
          <div className={LABEL_CLS}>Spreadsheet Sync · {sheetName}</div>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-[20px] font-normal">Project Tracker — {projectName}</h1>
            <span className="border border-[#111] px-2 py-0.5 text-[10px] uppercase tracking-wider">
              {doneCount}/{tasks.length} Done
            </span>
            <span className="text-[11px] text-[#6B6B6B]">Last synced: {lastSheetSync}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex border border-[#111]">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider ${viewMode === "table" ? "bg-[#111] text-white" : "bg-white text-[#111]"}`}
            >
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={`px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider ${viewMode === "board" ? "bg-[#111] text-white" : "bg-white text-[#111]"}`}
            >
              Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              className={`px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider ${viewMode === "timeline" ? "bg-[#111] text-white" : "bg-white text-[#111]"}`}
            >
              Timeline
            </button>
          </div>
          <button
            type="button"
            onClick={onSyncSheets}
            disabled={isSyncingSheets}
            className="inline-flex items-center gap-1.5 border border-[#111] bg-white px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] hover:bg-[#111] hover:text-white disabled:opacity-50"
          >
            <span className={isSyncingSheets ? "animate-spin" : ""}>{icons.sync}</span>
            {isSyncingSheets ? "Syncing Sheets..." : "Sync Google Sheets"}
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 border border-[#111] bg-white px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] hover:bg-[#111] hover:text-white"
          >
            {icons.download} CSV
          </button>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="bg-[#111] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white hover:bg-[#262626]"
          >
            + Add Task
          </button>
        </div>
      </section>

      {/* Add Task Drawer */}
      {adding && (
        <form
          className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] items-end gap-3 border border-[#111] bg-[#F3F2EF] p-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!title.trim()) return
            const m = members[assigneeIdx] ?? members[0]
            onAddTask({
              title: title.trim(),
              assignee: m.shortName,
              assigneeHandle: m.handle,
              deadline: deadline.trim() || "28 Nov",
              priority,
              status: "To Do",
              progress: 0,
              sourceMeeting: "Manual Entry",
            })
            setTitle("")
            setAdding(false)
          }}
        >
          <div>
            <label className={`${LABEL_CLS} mb-1 block`}>Task Name</label>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Review SLA with legal team"
              className="w-full border border-[#111] bg-white px-3 py-1.5 text-[12px] outline-none"
              required
            />
          </div>
          <div>
            <label className={`${LABEL_CLS} mb-1 block`}>Assignee</label>
            <select
              value={assigneeIdx}
              onChange={(e) => setAssigneeIdx(Number(e.target.value))}
              className="w-full border border-[#DCDAD5] bg-white px-2.5 py-1.5 text-[12px] outline-none"
            >
              {members.map((m, i) => (
                <option key={m.id} value={i}>{m.shortName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={`${LABEL_CLS} mb-1 block`}>Deadline</label>
            <input
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full border border-[#DCDAD5] bg-white px-2.5 py-1.5 text-[12px] outline-none"
            />
          </div>
          <div>
            <label className={`${LABEL_CLS} mb-1 block`}>Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full border border-[#DCDAD5] bg-white px-2.5 py-1.5 text-[12px] outline-none"
            >
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </div>
          <button type="submit" className="bg-[#111] px-4 py-2 text-[10px] font-medium uppercase tracking-wider text-white">
            Save
          </button>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-4 text-[12px]">
        <div className="flex items-center gap-1.5">
          <span className={LABEL_CLS}>Status:</span>
          {(["All", "To Do", "In Progress", "Done"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`border px-2.5 py-1 text-[11px] ${statusFilter === st ? "border-[#111] bg-[#111] text-white" : "border-[#DCDAD5] bg-white hover:border-[#111]"}`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <span className={LABEL_CLS}>Priority:</span>
          {(["All", "High", "Medium", "Low"] as const).map((pr) => (
            <button
              key={pr}
              type="button"
              onClick={() => setPriorityFilter(pr)}
              className={`border px-2.5 py-1 text-[11px] ${priorityFilter === pr ? "border-[#111] bg-[#111] text-white" : "border-[#DCDAD5] bg-white hover:border-[#111]"}`}
            >
              {pr}
            </button>
          ))}
        </div>
        <span className="ml-auto text-[11px] text-[#6B6B6B]">Tip: Click status or priority badges to update inline.</span>
      </div>

      {/* Table View */}
      {viewMode === "table" ? (
        <section className="border border-[#111] bg-white">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#DCDAD5] bg-[#F3F2EF]/60">
                {["Task Name", "Assignee", "Deadline", "Priority", "Progress", "Source Meeting", "Synced Status", ""].map((h) => (
                  <th key={h} className={`${LABEL_CLS} px-3 py-2.5 text-[9px] font-medium first:pl-5`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id} className="border-b border-[#DCDAD5] last:border-0 hover:bg-[#F3F2EF]/50">
                  <td className="py-3 pl-5 pr-3 font-medium">{t.title}</td>
                  <td className="px-3 text-[#262626]">{t.assignee}</td>
                  <td className="px-3 tabular-nums text-[#262626]">{t.deadline}</td>
                  <td className="px-3">
                    <button
                      type="button"
                      onClick={() => onCyclePriority(t.id)}
                      className={`text-[11px] hover:underline ${t.priority === "High" ? "font-medium" : "text-[#6B6B6B]"}`}
                      title="Click to cycle priority"
                    >
                      {t.priority === "High" ? "▲ " : t.priority === "Medium" ? "■ " : "▽ "}
                      {t.priority}
                    </button>
                  </td>
                  <td className="px-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={25}
                        value={t.progress}
                        onChange={(e) => onUpdateProgress(t.id, Number(e.target.value))}
                        className="w-16 accent-[#111]"
                      />
                      <span className="w-8 tabular-nums text-[11px] text-[#6B6B6B]">{t.progress}%</span>
                    </div>
                  </td>
                  <td className="px-3 text-[11px] text-[#6B6B6B]">{t.sourceMeeting}</td>
                  <td className="px-3">
                    <button
                      type="button"
                      onClick={() => onCycleStatus(t.id)}
                      title="Click to cycle status"
                      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[10px] uppercase tracking-wider transition-colors ${t.status === "Done" ? "border-[#111] bg-[#111] text-white" : "border-[#6B6B6B] text-[#262626] hover:border-[#111]"}`}
                    >
                      {t.status}
                    </button>
                  </td>
                  <td className="pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteTask(t.id)}
                      className="text-[#6B6B6B] hover:text-[#111]"
                      title="Delete task"
                    >
                      {icons.trash}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : viewMode === "board" ? (
        /* Board View */
        <div className="grid grid-cols-3 gap-4">
          {(["To Do", "In Progress", "Done"] as TaskStatus[]).map((col) => {
            const items = filtered.filter((t) => t.status === col)
            return (
              <div key={col} className="border border-[#111] bg-white">
                <div className="flex items-center justify-between border-b border-[#DCDAD5] bg-[#F3F2EF]/60 px-4 py-2.5">
                  <span className={LABEL_CLS}>{col}</span>
                  <span className="text-[11px] font-medium tabular-nums">{items.length}</span>
                </div>
                <div className="space-y-3 p-3">
                  {items.map((t) => (
                    <div key={t.id} className="border border-[#DCDAD5] p-3 hover:border-[#111]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-medium leading-snug">{t.title}</div>
                        <button type="button" onClick={() => onCyclePriority(t.id)} className="shrink-0 text-[10px]">
                          {t.priority === "High" ? "▲" : t.priority === "Medium" ? "■" : "▽"}
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#6B6B6B]">
                        <span>{t.assignee} · {t.deadline}</span>
                        <span>{t.progress}%</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCycleStatus(t.id)}
                        className="mt-2.5 w-full border border-[#111] py-1 text-[9px] font-medium uppercase tracking-wider hover:bg-[#111] hover:text-white"
                      >
                        Advance Status →
                      </button>
                    </div>
                  ))}
                  {items.length === 0 && <div className="py-6 text-center text-[11px] text-[#6B6B6B]">No tasks</div>}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Timeline / Gantt View */
        <section className="border border-[#111] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCDAD5] bg-[#F3F2EF]/60 px-5 py-3">
            <div className="flex items-center gap-3">
              <span className={LABEL_CLS}>Project Timeline · November 2026</span>
              <span className="border border-[#111] bg-white px-2 py-0.5 text-[10px] font-medium tabular-nums">
                {TIMELINE_START_DAY} Nov – {TIMELINE_END_DAY} Nov
              </span>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[#6B6B6B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-4 bg-[#111]" /> Progress
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-4 border border-[#111] bg-[#F3F2EF]" /> Remaining
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rotate-45 bg-[#111]" /> Today ({TODAY_DAY} Nov)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rotate-45 border border-[#111] bg-white" /> Launch ({LAUNCH_DAY} Nov)
              </span>
            </div>
          </div>

          {/* Timeline Header Row */}
          <div className="overflow-x-auto">
            <div className="min-w-[780px]">
              <div className="grid grid-cols-[240px_1fr] border-b border-[#DCDAD5] bg-[#F3F2EF]/30">
                <div className={`${LABEL_CLS} border-r border-[#DCDAD5] px-5 py-2.5 text-[9px]`}>
                  Deliverable / Owner
                </div>
                <div
                  className="grid"
                  style={{ gridTemplateColumns: `repeat(${TIMELINE_DAYS.length}, minmax(0, 1fr))` }}
                >
                  {TIMELINE_DAYS.map((day) => {
                    const isToday = day === TODAY_DAY
                    const isLaunch = day === LAUNCH_DAY
                    return (
                      <div
                        key={day}
                        className={`border-r border-[#DCDAD5]/70 py-2 text-center text-[10px] tabular-nums last:border-r-0 ${
                          isToday
                            ? "bg-[#111] font-medium text-white"
                            : isLaunch
                              ? "bg-[#F3F2EF] font-medium text-[#111]"
                              : "text-[#6B6B6B]"
                        }`}
                        title={isToday ? "Today" : isLaunch ? "Q4 Launch Window" : `${day} Nov`}
                      >
                        {day}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Task Timeline Rows */}
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-[12px] text-[#6B6B6B]">
                  No tasks match the current filter.
                </div>
              ) : (
                filtered.map((t, idx) => {
                  const endDay = Math.min(
                    TIMELINE_END_DAY,
                    Math.max(TIMELINE_START_DAY + 2, parseDayOfMonth(t.deadline, 18 + (idx % 8))),
                  )
                  const durationDays = t.priority === "High" ? 5 : t.priority === "Medium" ? 4 : 3
                  const startDay = Math.max(TIMELINE_START_DAY, endDay - durationDays + 1)

                  const totalSpan = TIMELINE_DAYS.length
                  const leftPct = ((startDay - TIMELINE_START_DAY) / totalSpan) * 100
                  const widthPct = ((endDay - startDay + 1) / totalSpan) * 100
                  const todayPct = ((TODAY_DAY - TIMELINE_START_DAY + 0.5) / totalSpan) * 100
                  const launchPct = ((LAUNCH_DAY - TIMELINE_START_DAY + 0.5) / totalSpan) * 100

                  return (
                    <div
                      key={t.id}
                      className="grid grid-cols-[240px_1fr] items-center border-b border-[#DCDAD5] last:border-b-0 hover:bg-[#F3F2EF]/40"
                    >
                      {/* Left Task Label */}
                      <div className="border-r border-[#DCDAD5] px-5 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[12px] font-medium" title={t.title}>
                            {t.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => onCyclePriority(t.id)}
                            className="shrink-0 text-[10px] text-[#6B6B6B] hover:text-[#111]"
                            title={`Priority: ${t.priority} (click to cycle)`}
                          >
                            {t.priority === "High" ? "▲" : t.priority === "Medium" ? "■" : "▽"}
                          </button>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10px] text-[#6B6B6B]">
                          <span>
                            {t.assignee} · {startDay}–{endDay} Nov
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onUpdateProgress(t.id, Math.max(0, t.progress - 25))}
                              className="border border-[#DCDAD5] bg-white px-1 text-[9px] hover:border-[#111] hover:text-[#111]"
                              title="Decrease progress"
                            >
                              −
                            </button>
                            <span className="w-7 text-center font-medium tabular-nums text-[#111]">{t.progress}%</span>
                            <button
                              type="button"
                              onClick={() => onUpdateProgress(t.id, Math.min(100, t.progress + 25))}
                              className="border border-[#DCDAD5] bg-white px-1 text-[9px] hover:border-[#111] hover:text-[#111]"
                              title="Increase progress"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Right Gantt Track */}
                      <div className="relative h-full min-h-[56px]">
                        {/* Day gridlines */}
                        <div
                          className="pointer-events-none absolute inset-0 grid"
                          style={{ gridTemplateColumns: `repeat(${TIMELINE_DAYS.length}, minmax(0, 1fr))` }}
                        >
                          {TIMELINE_DAYS.map((day) => (
                            <div
                              key={day}
                              className={`border-r border-[#DCDAD5]/50 last:border-r-0 ${
                                day === TODAY_DAY ? "bg-[#F3F2EF]/60" : ""
                              }`}
                            />
                          ))}
                        </div>

                        {/* Today Vertical Guide */}
                        <div
                          className="pointer-events-none absolute bottom-0 top-0 z-10 w-px bg-[#111]"
                          style={{ left: `${todayPct}%` }}
                        />

                        {/* Launch Milestone Dashed Guide */}
                        <div
                          className="pointer-events-none absolute bottom-0 top-0 z-10 border-l border-dashed border-[#6B6B6B]"
                          style={{ left: `${launchPct}%` }}
                        />

                        {/* Interactive Gantt Bar */}
                        <button
                          type="button"
                          onClick={() => onCycleStatus(t.id)}
                          title={`${t.title} (${t.status} · ${t.progress}%) — Source: ${t.sourceMeeting}. Click to cycle status.`}
                          className="group absolute top-1/2 z-20 flex h-7 -translate-y-1/2 items-center overflow-hidden border border-[#111] bg-[#F3F2EF] text-left transition-all hover:shadow-[2px_2px_0_#111]"
                          style={{ left: `${leftPct}%`, width: `${Math.max(widthPct, 8)}%` }}
                        >
                          <span
                            className="h-full bg-[#111] transition-all"
                            style={{ width: `${t.progress}%` }}
                          />
                          <span
                            className={`pointer-events-none absolute inset-0 flex items-center justify-between px-2 text-[10px] font-medium tracking-wide ${
                              t.progress >= 55 ? "text-white" : "text-[#111]"
                            }`}
                          >
                            <span className="truncate">{t.status}</span>
                            <span className="ml-1 shrink-0 tabular-nums">{t.deadline}</span>
                          </span>
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#DCDAD5] bg-[#F3F2EF]/40 px-5 py-2.5 text-[11px] text-[#6B6B6B]">
            <span>Tip: Klik bar timeline untuk mengubah status, atau gunakan tombol − / + untuk mengatur progres langsung.</span>
            <span className="tabular-nums text-[#111]">
              Showing {filtered.length} deliverables · Launch target 28 Nov
            </span>
          </div>
        </section>
      )}
    </div>
  )
}


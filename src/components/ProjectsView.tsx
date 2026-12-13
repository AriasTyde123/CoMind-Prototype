import { useState } from "react"
import type {
  CorporateProject,
  ProjectStatus,
  ProjectTask,
  TeamMember,
  WorkspaceOption,
} from "../types"
import { LABEL_CLS, icons } from "./Icons"

interface Props {
  workspaces: WorkspaceOption[]
  activeWorkspace: WorkspaceOption
  projects: CorporateProject[]
  activeProjectId: string
  tasks: ProjectTask[]
  members: TeamMember[]
  onSelectProject: (project: CorporateProject) => void
  onCreateProject: (project: Omit<CorporateProject, "id">) => void
  onUpdateProject: (project: CorporateProject) => void
  onDeleteProject: (id: string) => void
}

const STATUSES: ProjectStatus[] = ["Active", "Planning", "On Hold", "Completed"]

export default function ProjectsView({
  workspaces,
  activeWorkspace,
  projects,
  activeProjectId,
  tasks,
  members,
  onSelectProject,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
}: Props) {
  const [scope, setScope] = useState<"current" | "all">("current")
  const [statusFilter, setStatusFilter] = useState<"All" | ProjectStatus>("All")
  const [search, setSearch] = useState("")

  // Create / Edit modal state
  const [editorMode, setEditorMode] = useState<"create" | "edit" | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Form fields
  const [workspaceId, setWorkspaceId] = useState(activeWorkspace.id)
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [owner, setOwner] = useState(members[0]?.name ?? "Rahma Hidayat")
  const [division, setDivision] = useState("Product & Operations")
  const [status, setStatus] = useState<ProjectStatus>("Active")
  const [targetDate, setTargetDate] = useState("15 Dec 2026")
  const [budget, setBudget] = useState("Rp1.500.000.000")
  const [progress, setProgress] = useState(0)
  const [sheetName, setSheetName] = useState("Project_Tracker.gsheet")
  const [description, setDescription] = useState("")

  const openCreate = () => {
    setEditorMode("create")
    setEditingId(null)
    setWorkspaceId(activeWorkspace.id)
    setName("")
    setCode(`PRJ-${Math.floor(100 + Math.random() * 900)}`)
    setOwner(members[0]?.name ?? "Rahma Hidayat")
    setDivision("Operations")
    setStatus("Active")
    setTargetDate("20 Dec 2026")
    setBudget("Rp1.500.000.000")
    setProgress(10)
    setSheetName("New_Corporate_Project.gsheet")
    setDescription("")
  }

  const openEdit = (p: CorporateProject) => {
    setEditorMode("edit")
    setEditingId(p.id)
    setWorkspaceId(p.workspaceId)
    setName(p.name)
    setCode(p.code)
    setOwner(p.owner)
    setDivision(p.division)
    setStatus(p.status)
    setTargetDate(p.targetDate)
    setBudget(p.budget)
    setProgress(p.progress)
    setSheetName(p.sheetName)
    setDescription(p.description)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const payload: Omit<CorporateProject, "id"> = {
      workspaceId,
      name: name.trim(),
      code: code.trim() || "PRJ-001",
      owner: owner.trim() || "Rahma Hidayat",
      division: division.trim() || "Operations",
      status,
      targetDate: targetDate.trim() || "31 Dec 2026",
      budget: budget.trim() || "Rp0",
      progress: Math.max(0, Math.min(100, Number(progress) || 0)),
      sheetName: sheetName.trim() || "Tracker.gsheet",
      description: description.trim() || "Corporate initiative tracked in CoMind.",
    }
    if (editorMode === "edit" && editingId) {
      onUpdateProject({ ...payload, id: editingId })
    } else {
      onCreateProject(payload)
    }
    setEditorMode(null)
    setEditingId(null)
  }

  const scopedProjects = projects.filter((p) => (scope === "all" ? true : p.workspaceId === activeWorkspace.id))
  const filtered = scopedProjects.filter((p) => {
    if (statusFilter !== "All" && p.status !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (
      q &&
      !p.name.toLowerCase().includes(q) &&
      !p.code.toLowerCase().includes(q) &&
      !p.owner.toLowerCase().includes(q) &&
      !p.division.toLowerCase().includes(q)
    ) {
      return false
    }
    return true
  })

  const avgProgress = scopedProjects.length
    ? Math.round(scopedProjects.reduce((acc, p) => acc + p.progress, 0) / scopedProjects.length)
    : 0
  const activeCount = scopedProjects.filter((p) => p.status === "Active").length

  const getCorporateName = (wsId: string) => workspaces.find((w) => w.id === wsId)?.name ?? wsId

  return (
    <div className="space-y-5">
      {/* Header & Corporate Scope */}
      <section className="flex flex-wrap items-center justify-between gap-4 border border-[#111] bg-white px-5 py-4">
        <div>
          <div className={LABEL_CLS}>
            Corporate Portfolio · {scope === "current" ? activeWorkspace.name : "All Enterprise Organizations"}
          </div>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-[20px] font-normal">Projects per Corporate</h1>
            <span className="border border-[#111] px-2 py-0.5 text-[10px] uppercase tracking-wider">
              {scopedProjects.length} Projects
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex border border-[#111]">
            <button
              type="button"
              onClick={() => setScope("current")}
              className={`px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider ${
                scope === "current" ? "bg-[#111] text-white" : "bg-white text-[#111]"
              }`}
            >
              {activeWorkspace.name.replace("PT ", "")}
            </button>
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider ${
                scope === "all" ? "bg-[#111] text-white" : "bg-white text-[#111]"
              }`}
            >
              All Corporates ({projects.length})
            </button>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="bg-[#111] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-[#262626]"
          >
            + New Project
          </button>
        </div>
      </section>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-4 gap-4">
        <div className="border border-[#111] bg-white p-4">
          <div className={LABEL_CLS}>Total Projects</div>
          <div className="mt-1 text-[24px] font-medium tabular-nums">{scopedProjects.length}</div>
        </div>
        <div className="border border-[#DCDAD5] bg-white p-4">
          <div className={LABEL_CLS}>Active Initiatives</div>
          <div className="mt-1 text-[24px] font-medium tabular-nums">{activeCount}</div>
        </div>
        <div className="border border-[#DCDAD5] bg-white p-4">
          <div className={LABEL_CLS}>Average Progress</div>
          <div className="mt-1 text-[24px] font-medium tabular-nums">{avgProgress}%</div>
        </div>
        <div className="border border-[#DCDAD5] bg-white p-4">
          <div className={LABEL_CLS}>Corporate Scope</div>
          <div className="mt-1 truncate text-[14px] font-medium">
            {scope === "current" ? activeWorkspace.name : `${workspaces.length} Corporates`}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={LABEL_CLS}>Status:</span>
          {(["All", ...STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`border px-2.5 py-1 text-[11px] ${
                statusFilter === st ? "border-[#111] bg-[#111] text-white" : "border-[#DCDAD5] bg-white hover:border-[#111]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="flex w-[260px] items-center gap-2 border border-[#111] bg-white px-3 py-1.5">
          {icons.search}
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter project name, code, lead..."
            className="w-full bg-transparent text-[12px] outline-none placeholder:text-[#6B6B6B]"
          />
        </div>
      </div>

      {/* Create / Edit Form Drawer */}
      {editorMode && (
        <form onSubmit={handleSubmit} className="space-y-4 border border-[#111] bg-[#F3F2EF] p-5">
          <div className="flex items-center justify-between border-b border-[#DCDAD5] pb-3">
            <div>
              <div className={LABEL_CLS}>{editorMode === "create" ? "Create Corporate Project" : "Update Corporate Project"}</div>
              <h2 className="text-[16px] font-medium">{editorMode === "create" ? "New Project Record" : name}</h2>
            </div>
            <button
              type="button"
              onClick={() => setEditorMode(null)}
              className="border border-[#111] bg-white p-1.5 hover:bg-[#111] hover:text-white"
            >
              {icons.close}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Corporate Organization</label>
              <select
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="w-full border border-[#111] bg-white px-2.5 py-2 text-[12px] outline-none"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Project Name</label>
              <input
                autoFocus
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Q1 Enterprise AI Rollout"
                className="w-full border border-[#111] bg-white px-3 py-2 text-[12px] outline-none"
              />
            </div>
            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Project Code</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. NUS-AI-01"
                className="w-full border border-[#DCDAD5] bg-white px-3 py-2 text-[12px] outline-none focus:border-[#111]"
              />
            </div>

            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Project Owner / Lead</label>
              <select
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full border border-[#DCDAD5] bg-white px-2.5 py-2 text-[12px] outline-none focus:border-[#111]"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name} ({m.division})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Division</label>
              <input
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="w-full border border-[#DCDAD5] bg-white px-3 py-2 text-[12px] outline-none focus:border-[#111]"
              />
            </div>
            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full border border-[#DCDAD5] bg-white px-2.5 py-2 text-[12px] outline-none focus:border-[#111]"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Target Launch Date</label>
              <input
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full border border-[#DCDAD5] bg-white px-3 py-2 text-[12px] outline-none focus:border-[#111]"
              />
            </div>
            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Budget Allocation</label>
              <input
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full border border-[#DCDAD5] bg-white px-3 py-2 text-[12px] outline-none focus:border-[#111]"
              />
            </div>
            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Progress ({progress}%)</label>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="mt-2 w-full accent-[#111]"
              />
            </div>

            <div className="col-span-2">
              <label className={`${LABEL_CLS} mb-1 block`}>Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ringkasan ruang lingkup & objektif proyek..."
                className="w-full border border-[#DCDAD5] bg-white px-3 py-2 text-[12px] outline-none focus:border-[#111]"
              />
            </div>
            <div>
              <label className={`${LABEL_CLS} mb-1 block`}>Synced Google Sheet</label>
              <input
                value={sheetName}
                onChange={(e) => setSheetName(e.target.value)}
                className="w-full border border-[#DCDAD5] bg-white px-3 py-2 text-[12px] outline-none focus:border-[#111]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#DCDAD5] pt-3">
            <button
              type="button"
              onClick={() => setEditorMode(null)}
              className="border border-[#DCDAD5] bg-white px-4 py-2 text-[10px] uppercase tracking-wider hover:border-[#111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-[#111] px-5 py-2 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-[#262626]"
            >
              {editorMode === "create" ? "Create Project" : "Save Changes"}
            </button>
          </div>
        </form>
      )}

      {/* Project Cards Grid */}
      {filtered.length === 0 ? (
        <div className="border border-dashed border-[#6B6B6B] bg-white p-10 text-center">
          <div className="text-[14px] font-medium">Belum ada proyek yang cocok</div>
          <p className="mt-1 text-[12px] text-[#6B6B6B]">
            Klik &ldquo;+ New Project&rdquo; untuk membuat proyek baru di {activeWorkspace.name}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {filtered.map((p) => {
            const isActive = p.id === activeProjectId
            const projectTaskCount = tasks.filter((t) => t.projectId === p.id).length
            return (
              <article
                key={p.id}
                className={`flex flex-col justify-between border bg-white p-5 transition-colors ${
                  isActive ? "border-[#111] shadow-[4px_4px_0_#111]" : "border-[#DCDAD5] hover:border-[#111]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="border border-[#DCDAD5] bg-[#F3F2EF] px-2 py-0.5 text-[9px] font-medium uppercase tracking-widest">
                          {p.code}
                        </span>
                        <span className="text-[10px] text-[#6B6B6B]">{getCorporateName(p.workspaceId)}</span>
                        {isActive && (
                          <span className="bg-[#111] px-2 py-0.5 text-[9px] font-medium uppercase tracking-widest text-white">
                            Active Workspace
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2.5 text-[17px] font-medium leading-snug">{p.name}</h2>
                    </div>
                    <span
                      className={`shrink-0 border px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                        p.status === "Active" || p.status === "Completed"
                          ? "border-[#111] bg-[#111] text-white"
                          : "border-[#6B6B6B] text-[#262626]"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>

                  <p className="mt-2 text-[12px] leading-relaxed text-[#262626]">{p.description}</p>

                  {/* Progress bar */}
                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className={LABEL_CLS}>Completion</span>
                      <span className="font-medium tabular-nums">{p.progress}%</span>
                    </div>
                    <div className="h-2 w-full border border-[#111] bg-[#F3F2EF]">
                      <div className="h-full bg-[#111] transition-all" style={{ width: `${p.progress}%` }} />
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#DCDAD5] pt-3 text-[11px]">
                    <div>
                      <span className="text-[#6B6B6B]">Lead:</span> <b className="font-medium">{p.owner}</b>
                    </div>
                    <div>
                      <span className="text-[#6B6B6B]">Target:</span> <b className="font-medium tabular-nums">{p.targetDate}</b>
                    </div>
                    <div>
                      <span className="text-[#6B6B6B]">Budget:</span> <b className="font-medium tabular-nums">{p.budget}</b>
                    </div>
                    <div>
                      <span className="text-[#6B6B6B]">Tasks:</span> <b className="font-medium tabular-nums">{projectTaskCount} linked</b>
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#DCDAD5] pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectProject(p)}
                    className={`border px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] transition-colors ${
                      isActive
                        ? "border-[#111] bg-[#F3F2EF] text-[#111]"
                        : "border-[#111] bg-[#111] text-white hover:bg-[#262626]"
                    }`}
                  >
                    {isActive ? "Active Project" : "Open Project →"}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="border border-[#111] bg-white px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-wider hover:bg-[#111] hover:text-white"
                    >
                      Edit
                    </button>
                    {confirmDeleteId === p.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProject(p.id)
                            setConfirmDeleteId(null)
                          }}
                          className="border border-[#111] bg-[#111] px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-wider text-white"
                        >
                          Confirm?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="border border-[#DCDAD5] px-2 py-1.5 text-[10px] uppercase tracking-wider text-[#6B6B6B]"
                        >
                          No
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="border border-[#DCDAD5] bg-white px-2 py-1.5 text-[#6B6B6B] hover:border-[#111] hover:text-[#111]"
                        title="Delete project"
                      >
                        {icons.trash}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}


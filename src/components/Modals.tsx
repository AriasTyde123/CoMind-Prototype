import { useState } from "react"
import type {
  MeetingSession,
  NavKey,
  ProjectTask,
  SmartDoc,
  TeamMember,
  WorkspaceOption,
} from "../types"
import { Avatar, CoMindLogo, LABEL_CLS, icons } from "./Icons"

function ModalShell({
  title,
  subtitle,
  onClose,
  widthClass = "max-w-[560px]",
  children,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  widthClass?: string
  children: React.ReactNode
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className={`w-full ${widthClass} border border-[#111] bg-white shadow-[8px_8px_0_#111]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#DCDAD5] px-5 py-4">
          <div>
            {subtitle && <div className={`${LABEL_CLS} mb-1`}>{subtitle}</div>}
            <h3 className="text-[17px] font-medium leading-tight">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="border border-[#DCDAD5] p-1.5 text-[#111] hover:border-[#111] hover:bg-[#F3F2EF]"
          >
            {icons.close}
          </button>
        </div>
        <div className="max-h-[75vh] overflow-auto p-5">{children}</div>
      </div>
    </div>
  )
}

export function NewMeetingModal({
  project,
  members,
  onClose,
  onCreate,
}: {
  project: string
  members: TeamMember[]
  onClose: () => void
  onCreate: (title: string, room: string, meetCode: string, invitedIds: string[]) => void
}) {
  const [title, setTitle] = useState("Q4 Stakeholder Alignment — Jakarta HQ")
  const [room, setRoom] = useState("Boardroom 2B / Google Meet")
  const [meetCode, setMeetCode] = useState("meet.google.com/cmn-exec-jkt")
  const [selected, setSelected] = useState<string[]>(members.slice(0, 6).map((m) => m.id))

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  return (
    <ModalShell title="Start New AI Meeting" subtitle={`Google Meet Sync · ${project}`} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          onCreate(title.trim(), room.trim() || "Google Meet", meetCode.trim() || "meet.google.com/cmn-live", selected)
        }}
      >
        <div>
          <label className={`${LABEL_CLS} mb-1.5 block`}>Meeting Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border border-[#111] px-3 py-2 text-[13px] outline-none"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={`${LABEL_CLS} mb-1.5 block`}>Room / Location</label>
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="w-full border border-[#DCDAD5] px-3 py-2 text-[13px] outline-none focus:border-[#111]"
            />
          </div>
          <div>
            <label className={`${LABEL_CLS} mb-1.5 block`}>Google Meet URL</label>
            <input
              value={meetCode}
              onChange={(e) => setMeetCode(e.target.value)}
              className="w-full border border-[#DCDAD5] px-3 py-2 text-[13px] outline-none focus:border-[#111]"
            />
          </div>
        </div>
        <div>
          <label className={`${LABEL_CLS} mb-1.5 block`}>Participants ({selected.length} selected)</label>
          <div className="grid max-h-40 grid-cols-2 gap-2 overflow-auto border border-[#DCDAD5] bg-[#F3F2EF]/50 p-2.5">
            {members.map((m) => {
              const active = selected.includes(m.id)
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggle(m.id)}
                  className={`flex items-center gap-2 border px-2 py-1.5 text-left text-[12px] ${active ? "border-[#111] bg-white font-medium" : "border-transparent text-[#6B6B6B] hover:border-[#DCDAD5]"}`}
                >
                  <Avatar i={m.initials} className={active ? "!bg-[#111] !text-white" : ""} />
                  <span className="truncate">{m.name}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-[#DCDAD5] pt-4">
          <span className="text-[11px] text-[#6B6B6B]">CoMind Bot will auto-track attendance &amp; extract tasks.</span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="border border-[#DCDAD5] px-4 py-2 text-[11px] uppercase tracking-[0.14em] hover:border-[#111]">
              Cancel
            </button>
            <button type="submit" className="bg-[#111] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-white hover:bg-[#262626]">
              Launch Live Sync
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  )
}

export function AttendanceModal({
  meeting,
  onClose,
  onExport,
  onSimulateJoin,
}: {
  meeting: MeetingSession
  onClose: () => void
  onExport: () => void
  onSimulateJoin: (memberId: string) => void
}) {
  const presentCount = meeting.attendance.filter((a) => a.status === "Present").length
  const pct = Math.round((presentCount / Math.max(1, meeting.attendance.length)) * 100)

  return (
    <ModalShell title="Automated Attendance Log" subtitle={`${meeting.title} · ${meeting.meetCode}`} onClose={onClose} widthClass="max-w-[680px]">
      <div className="mb-4 flex items-center justify-between border border-[#111] bg-[#F3F2EF]/60 px-4 py-3">
        <div className="flex items-center gap-6">
          <div>
            <div className={LABEL_CLS}>Present</div>
            <div className="text-[20px] font-medium">{presentCount}/{meeting.attendance.length}</div>
          </div>
          <div>
            <div className={LABEL_CLS}>Attendance Rate</div>
            <div className="text-[20px] font-medium">{pct}%</div>
          </div>
          <div>
            <div className={LABEL_CLS}>HRIS Sync</div>
            <div className="text-[12px] font-medium">Ready for CSV Export</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-2 bg-[#111] px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-[#262626]"
        >
          {icons.download} Export CSV
        </button>
      </div>

      <table className="w-full text-left text-[12px]">
        <thead>
          <tr className="border-b border-[#DCDAD5] bg-[#F3F2EF]/60">
            <th className={`${LABEL_CLS} px-3 py-2 text-[9px]`}>Participant</th>
            <th className={`${LABEL_CLS} px-3 py-2 text-[9px]`}>Role</th>
            <th className={`${LABEL_CLS} px-3 py-2 text-[9px]`}>Joined</th>
            <th className={`${LABEL_CLS} px-3 py-2 text-[9px]`}>Duration</th>
            <th className={`${LABEL_CLS} px-3 py-2 text-[9px]`}>Status</th>
          </tr>
        </thead>
        <tbody>
          {meeting.attendance.map((a) => (
            <tr key={a.memberId} className="border-b border-[#DCDAD5] last:border-0">
              <td className="flex items-center gap-2.5 px-3 py-2 font-medium">
                <Avatar i={a.initials} />
                {a.name}
              </td>
              <td className="px-3 text-[#6B6B6B]">{a.role}</td>
              <td className="px-3 tabular-nums">{a.joinTime ?? "—"}</td>
              <td className="px-3 tabular-nums">{a.durationMin > 0 ? `${a.durationMin}m` : "—"}</td>
              <td className="px-3">
                {a.status === "Present" ? (
                  <span className="border border-[#111] bg-[#111] px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">Present</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSimulateJoin(a.memberId)}
                    className="border border-[#111] px-2 py-0.5 text-[10px] uppercase tracking-wider hover:bg-[#111] hover:text-white"
                  >
                    Pending · Check In
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ModalShell>
  )
}

export function CommandPaletteModal({
  query,
  setQuery,
  tasks,
  docs,
  meetings,
  onClose,
  onNavigate,
  onSelectDoc,
  onAskAi,
}: {
  query: string
  setQuery: (q: string) => void
  tasks: ProjectTask[]
  docs: SmartDoc[]
  meetings: MeetingSession[]
  onClose: () => void
  onNavigate: (k: NavKey) => void
  onSelectDoc: (id: string) => void
  onAskAi: (prompt: string) => void
}) {
  const q = query.trim().toLowerCase()
  const matchedTasks = tasks.filter((t) => !q || t.title.toLowerCase().includes(q) || t.assignee.toLowerCase().includes(q)).slice(0, 4)
  const matchedDocs = docs.filter((d) => !q || d.title.toLowerCase().includes(q) || d.notes.toLowerCase().includes(q)).slice(0, 3)
  const matchedMeetings = meetings.filter((m) => !q || m.title.toLowerCase().includes(q)).slice(0, 2)

  return (
    <ModalShell title="CoMind Command & Search" subtitle="Quick Navigation · Docs · Tasks · AI" onClose={onClose} widthClass="max-w-[600px]">
      <div className="flex items-center gap-2 border border-[#111] bg-[#F3F2EF]/50 px-3 py-2.5">
        {icons.search}
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks, smart docs, meetings, or ask CoMind AI..."
          className="w-full bg-transparent text-[13px] outline-none"
        />
      </div>

      {q && (
        <button
          type="button"
          onClick={() => {
            onAskAi(query)
            onClose()
          }}
          className="mt-3 flex w-full items-center justify-between border border-[#111] bg-[#111] px-3.5 py-2.5 text-left text-[12px] text-white hover:bg-[#262626]"
        >
          <span>Ask CoMind Proactive AI: &ldquo;{query}&rdquo;</span>
          <span className="text-[10px] uppercase tracking-widest">Enter ↵</span>
        </button>
      )}

      <div className="mt-4 space-y-4">
        <div>
          <div className={`${LABEL_CLS} mb-1.5`}>Smart Docs ({matchedDocs.length})</div>
          <div className="space-y-1">
            {matchedDocs.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  onSelectDoc(d.id)
                  onNavigate("docs")
                  onClose()
                }}
                className="flex w-full items-center justify-between border border-[#DCDAD5] px-3 py-2 text-left text-[12px] hover:border-[#111] hover:bg-[#F3F2EF]"
              >
                <span className="font-medium">{d.title}</span>
                <span className="text-[10px] text-[#6B6B6B]">{d.category}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className={`${LABEL_CLS} mb-1.5`}>Project Tasks ({matchedTasks.length})</div>
          <div className="space-y-1">
            {matchedTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onNavigate("track")
                  onClose()
                }}
                className="flex w-full items-center justify-between border border-[#DCDAD5] px-3 py-2 text-left text-[12px] hover:border-[#111] hover:bg-[#F3F2EF]"
              >
                <span><b className="font-medium">{t.title}</b> · {t.assignee}</span>
                <span className="text-[10px] uppercase tracking-wider text-[#6B6B6B]">{t.status}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className={`${LABEL_CLS} mb-1.5`}>Meetings ({matchedMeetings.length})</div>
          <div className="space-y-1">
            {matchedMeetings.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onNavigate("meet")
                  onClose()
                }}
                className="flex w-full items-center justify-between border border-[#DCDAD5] px-3 py-2 text-left text-[12px] hover:border-[#111] hover:bg-[#F3F2EF]"
              >
                <span className="font-medium">{m.title}</span>
                <span className="text-[10px] text-[#6B6B6B]">{m.isLive ? "LIVE" : m.date}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </ModalShell>
  )
}

export function MemberDetailModal({
  member,
  tasks,
  onClose,
}: {
  member: TeamMember
  tasks: ProjectTask[]
  onClose: () => void
}) {
  const assigned = tasks.filter((t) => t.assigneeHandle.toLowerCase() === member.handle.toLowerCase())
  return (
    <ModalShell title={member.name} subtitle={`${member.role} · ${member.division}`} onClose={onClose} widthClass="max-w-[440px]">
      <div className="flex items-center gap-4 border border-[#DCDAD5] bg-[#F3F2EF]/60 p-3.5">
        <Avatar i={member.initials} className="h-11 w-11 !bg-[#111] text-[13px] !text-white" />
        <div className="text-[12px]">
          <div className="font-medium">{member.handle}</div>
          <div className="text-[#6B6B6B]">{member.email}</div>
        </div>
      </div>
      <div className={`${LABEL_CLS} mb-2 mt-4`}>Assigned Tasks ({assigned.length})</div>
      {assigned.length === 0 ? (
        <p className="text-[12px] text-[#6B6B6B]">No active tasks assigned yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {assigned.map((t) => (
            <li key={t.id} className="flex items-center justify-between border border-[#DCDAD5] px-3 py-2 text-[12px]">
              <span className="font-medium">{t.title}</span>
              <span className="text-[10px] uppercase tracking-wider text-[#6B6B6B]">{t.status} · {t.deadline}</span>
            </li>
          ))}
        </ul>
      )}
    </ModalShell>
  )
}

export function SupportModal({
  workspace,
  onClose,
  onNotify,
}: {
  workspace: WorkspaceOption
  onClose: () => void
  onNotify: (title: string, detail?: string) => void
}) {
  const [tab, setTab] = useState<"chat" | "ticket" | "guide" | "billing">("chat")
  const [chatInput, setChatInput] = useState("")
  const [chatLog, setChatLog] = useState<{ from: string; text: string }[]>([
    { from: "Support", text: `Halo Ibu Rahma! Saya asisten dukungan Enterprise CoMind untuk ${workspace.name}. Ada yang bisa kami bantu hari ini?` },
  ])
  const [ticketSubject, setTicketSubject] = useState("")
  const [ticketDesc, setTicketDesc] = useState("")

  const sendChat = () => {
    if (!chatInput.trim()) return
    const q = chatInput.trim()
    setChatLog((prev) => [
      ...prev,
      { from: "You", text: q },
      {
        from: "Support",
        text: `Terima kasih! Permintaan "${q}" telah kami catat. Dedicated Account Manager Anda (${workspace.accountManager}) telah dinotifikasi dan akan merespons dalam < 15 menit.`,
      },
    ])
    setChatInput("")
  }

  return (
    <ModalShell title="Enterprise Workspace & Support" subtitle={workspace.name} onClose={onClose} widthClass="max-w-[620px]">
      <div className="mb-4 flex items-center gap-3 border border-[#111] bg-[#F3F2EF]/60 p-3">
        <CoMindLogo size={32} />
        <div className="text-[12px]">
          <div className="font-medium">Dedicated Account Manager: {workspace.accountManager}</div>
          <div className="text-[#6B6B6B]">SLA Response &lt; 15 mins · Jabodetabek &amp; SEA Enterprise Desk</div>
        </div>
      </div>

      <div className="mb-4 flex gap-1 border-b border-[#DCDAD5]">
        {[
          ["chat", "Live Chat"],
          ["ticket", "Email Ticket"],
          ["guide", "Help Center"],
          ["billing", "Licenses"],
        ].map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k as typeof tab)}
            className={`border-b-2 px-3 py-2 text-[11px] font-medium uppercase tracking-[0.14em] ${tab === k ? "border-[#111] text-[#111]" : "border-transparent text-[#6B6B6B] hover:text-[#111]"}`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === "chat" && (
        <div className="space-y-3">
          <div className="h-48 space-y-2 overflow-auto border border-[#DCDAD5] bg-[#F3F2EF]/40 p-3 text-[12px]">
            {chatLog.map((m, i) => (
              <div key={i} className={`p-2.5 ${m.from === "You" ? "ml-10 bg-[#111] text-white" : "mr-10 border border-[#DCDAD5] bg-white"}`}>
                <div className="mb-0.5 text-[9px] uppercase tracking-widest opacity-70">{m.from}</div>
                {m.text}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendChat()}
              placeholder="Tulis pesan ke tim dukungan CoMind..."
              className="w-full border border-[#111] px-3 py-2 text-[12px] outline-none"
            />
            <button type="button" onClick={sendChat} className="bg-[#111] px-4 text-[11px] uppercase tracking-wider text-white">
              Send
            </button>
          </div>
        </div>
      )}

      {tab === "ticket" && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!ticketSubject.trim()) return
            onNotify("Support Ticket Created", `Tiket #CMN-${Math.floor(1000 + Math.random() * 9000)} terkirim ke Enterprise Desk.`)
            setTicketSubject("")
            setTicketDesc("")
            onClose()
          }}
        >
          <input
            value={ticketSubject}
            onChange={(e) => setTicketSubject(e.target.value)}
            placeholder="Subjek tiket (mis. Integrasi SSO / Ekspor HRIS)"
            className="w-full border border-[#111] px-3 py-2 text-[12px] outline-none"
            required
          />
          <textarea
            rows={4}
            value={ticketDesc}
            onChange={(e) => setTicketDesc(e.target.value)}
            placeholder="Jelaskan kebutuhan atau kendala tim Anda..."
            className="w-full border border-[#DCDAD5] px-3 py-2 text-[12px] outline-none focus:border-[#111]"
          />
          <button type="submit" className="bg-[#111] px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-white">
            Submit Email Ticket
          </button>
        </form>
      )}

      {tab === "guide" && (
        <div className="space-y-2 text-[12px]">
          {[
            ["Menghubungkan Google Meet Automated Attendance", "Aktifkan bot CoMind di kalender korporat agar kehadiran & timestamp terekam otomatis."],
            ["Sinkronisasi Dua Arah Google Sheets", "Setiap perubahan status tugas di Project Tracker langsung terbarui ke master spreadsheet."],
            ["Keamanan Data & Kepatuhan Enterprise", "Enkripsi end-to-end dengan opsi residensi data Jakarta (asia-southeast2)."],
          ].map(([h, body]) => (
            <div key={h} className="border border-[#DCDAD5] p-3">
              <div className="font-medium">{h}</div>
              <p className="mt-1 text-[#6B6B6B]">{body}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "billing" && (
        <div className="space-y-3 text-[12px]">
          <div className="grid grid-cols-3 gap-3">
            <div className="border border-[#111] p-3">
              <div className={LABEL_CLS}>Active Licenses</div>
              <div className="mt-1 text-[20px] font-medium">{workspace.licenses}</div>
            </div>
            <div className="border border-[#DCDAD5] p-3">
              <div className={LABEL_CLS}>Rate / License</div>
              <div className="mt-1 text-[16px] font-medium">{workspace.pricePerLicense}</div>
            </div>
            <div className="border border-[#DCDAD5] p-3">
              <div className={LABEL_CLS}>Billing Cycle</div>
              <div className="mt-1 text-[16px] font-medium">Annual B2B</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNotify("License Request Sent", `Permintaan penambahan lisensi untuk ${workspace.name} diteruskan ke ${workspace.accountManager}.`)}
            className="border border-[#111] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] hover:bg-[#111] hover:text-white"
          >
            Request Additional Licenses
          </button>
        </div>
      )}
    </ModalShell>
  )
}


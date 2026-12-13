import type { ReactNode } from "react"
import comindIcon from "../assets/comind-icon.png"
import type { TeamMember } from "../types"

export const LABEL_CLS = "text-[10px] font-medium uppercase tracking-[0.2em] text-[#6B6B6B]"

export function Oct({ size = 16, children }: { size?: number; children?: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
      {children}
    </svg>
  )
}

export function CoMindLogo({ size = 38, className = "" }: { size?: number; className?: string }) {
  return (
    <img
      src={comindIcon}
      alt="CoMind Logo"
      width={size}
      height={Math.round(size * 0.81)}
      className={`select-none object-contain ${className}`}
      draggable={false}
    />
  )
}

export const icons: Record<string, ReactNode> = {
  dash: <Oct><path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z" /></Oct>,
  proj: <Oct><path d="M3 6h6l2 2h10v11H3z" /></Oct>,
  meet: <Oct><rect x="3" y="6" width="12" height="12" /><path d="M15 10l6-3v10l-6-3" /></Oct>,
  docs: <Oct><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5" /></Oct>,
  track: <Oct><path d="M3 4h18v16H3zM3 10h18M3 15h18M9 4v16" /></Oct>,
  auto: <Oct><path d="M13 2L5 13h6l-1 9 9-12h-6z" /></Oct>,
  search: <Oct size={15}><circle cx="11" cy="11" r="6" /><path d="M16 16l5 5" /></Oct>,
  bubble: <Oct size={18}><path d="M8 3h8l5 5v6l-4 4h-4l-3 4v-4H8l-5-4V8z" /></Oct>,
  send: <Oct size={15}><path d="M3 12l18-8-7 17-3-7z" /></Oct>,
  close: <Oct size={15}><path d="M6 6l12 12M18 6L6 18" /></Oct>,
  check: <Oct size={14}><path d="M5 13l4 4L19 7" /></Oct>,
  plus: <Oct size={14}><path d="M12 5v14M5 12h14" /></Oct>,
  sync: <Oct size={14}><path d="M20 11a8 8 0 0 0-14-5M4 5v5h5M4 13a8 8 0 0 0 14 5M20 19v-5h-5" /></Oct>,
  download: <Oct size={14}><path d="M12 4v11M7 11l5 5 5-5M4 19h16" /></Oct>,
  trash: <Oct size={13}><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" /></Oct>,
  help: <Oct size={15}><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5M12 16.5h.01" /></Oct>,
}

export function Avatar({ i, className = "" }: { i: string; className?: string }) {
  return (
    <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center border border-[#111] bg-white text-[10px] font-medium [clip-path:polygon(30%_0,70%_0,100%_30%,100%_70%,70%_100%,30%_100%,0_70%,0_30%)] ${className}`}>
      {i}
    </span>
  )
}

export function Mention({
  children,
  onClick,
}: {
  children: ReactNode
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cursor-pointer border-b border-[#111] bg-[#F3F2EF] px-1 font-medium text-[#111] transition-colors hover:bg-[#111] hover:text-white"
    >
      {children}
    </button>
  )
}

export function RenderWithMentions({
  text,
  members,
  onSelectMember,
}: {
  text: string
  members: TeamMember[]
  onSelectMember: (m: TeamMember) => void
}) {
  const parts = text.split(/(@[A-Za-z]+)/g)
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("@")) {
          const found = members.find((m) => m.handle.toLowerCase() === part.toLowerCase())
          return (
            <Mention
              key={idx}
              onClick={() => {
                if (found) onSelectMember(found)
              }}
            >
              {part}
            </Mention>
          )
        }
        return <span key={idx}>{part}</span>
      })}
    </>
  )
}

export function formatElapsed(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}


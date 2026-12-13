import type { MeetingSession } from "../types"
import { Avatar, LABEL_CLS, formatElapsed, icons } from "./Icons"

interface Props {
  meetings: MeetingSession[]
  activeMeetingId: string
  onSelectMeeting: (id: string) => void
  onTogglePause: (id: string) => void
  onEndMeeting: (id: string) => void
  onSimulateSpeaker: (id: string) => void
  onSimulateJoin: (meetingId: string, memberId: string) => void
  onExportAttendance: (meeting: MeetingSession) => void
  onOpenNewMeeting: () => void
  onJoinLiveMeet: (id: string) => void
}

export default function MeetingHubView({
  meetings,
  activeMeetingId,
  onSelectMeeting,
  onTogglePause,
  onEndMeeting,
  onSimulateSpeaker,
  onSimulateJoin,
  onExportAttendance,
  onOpenNewMeeting,
  onJoinLiveMeet,
}: Props) {
  const active = meetings.find((m) => m.id === activeMeetingId) ?? meetings[0]
  const presentCount = active.attendance.filter((a) => a.status === "Present").length
  const pct = Math.round((presentCount / Math.max(1, active.attendance.length)) * 100)

  return (
    <div className="space-y-5">
      {/* Top Bar: Session Selector */}
      <div className="flex items-center justify-between gap-4 border border-[#111] bg-white px-5 py-3.5">
        <div className="flex items-center gap-2 overflow-auto">
          {meetings.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMeeting(m.id)}
              className={`flex items-center gap-2 border px-3 py-1.5 text-[12px] whitespace-nowrap ${m.id === active.id ? "border-[#111] bg-[#111] font-medium text-white" : "border-[#DCDAD5] bg-[#F3F2EF]/60 text-[#262626] hover:border-[#111]"}`}
            >
              {m.isLive && <span className={`h-2 w-2 rotate-45 ${m.id === active.id ? "bg-white" : "bg-[#111]"}`} />}
              <span>{m.title}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onOpenNewMeeting}
          className="shrink-0 border border-[#111] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.15em] hover:bg-[#111] hover:text-white"
        >
          + Schedule / Join Meet
        </button>
      </div>

      {/* Live Meet Controls */}
      <section className="border border-[#111] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 border border-[#111] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.18em]">
                <span className={`h-2 w-2 rotate-45 border border-[#111] ${active.isLive && !active.isPaused ? "bg-[#111]" : "bg-white"}`} />
                {active.isLive ? (active.isPaused ? "SYNC PAUSED" : "LIVE GOOGLE MEET SYNC") : "RECORDED SESSION"}
              </span>
              <button
                type="button"
                onClick={() => onJoinLiveMeet(active.id)}
                className="text-[11px] text-[#111] underline decoration-dotted hover:font-medium"
                title="Click to open interactive Google Meet simulation"
              >
                {active.meetCode} ↗
              </button>
            </div>
            <h1
              onClick={() => onJoinLiveMeet(active.id)}
              className="mt-3 cursor-pointer text-[22px] font-normal tracking-tight hover:underline"
            >
              {active.title}
            </h1>
            <p className="mt-1 text-[12px] text-[#6B6B6B]">
              {active.date} · Started {active.startTime} · Elapsed <b className="font-medium text-[#111] tabular-nums">{formatElapsed(active.elapsedSeconds)}</b> · {active.room}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onJoinLiveMeet(active.id)}
              className="bg-[#111] px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.14em] text-white hover:bg-[#262626]"
            >
              ▶ Join Live Meet
            </button>
            {active.isLive && (
              <>
                <button
                  type="button"
                  onClick={() => onSimulateSpeaker(active.id)}
                  className="border border-[#111] bg-[#F3F2EF] px-3 py-2 text-[10px] font-medium uppercase tracking-[0.14em] hover:bg-[#111] hover:text-white"
                >
                  Simulate Live Speech
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePause(active.id)}
                  className="border border-[#111] bg-white px-3 py-2 text-[10px] font-medium uppercase tracking-[0.14em] hover:bg-[#111] hover:text-white"
                >
                  {active.isPaused ? "Resume Sync" : "Pause Sync"}
                </button>
                <button
                  type="button"
                  onClick={() => onEndMeeting(active.id)}
                  className="bg-[#111] px-3 py-2 text-[10px] font-medium uppercase tracking-[0.14em] text-white hover:bg-[#262626]"
                >
                  End &amp; Compile Minutes
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onExportAttendance(active)}
              className="inline-flex items-center gap-1.5 border border-[#111] bg-white px-3 py-2 text-[10px] font-medium uppercase tracking-[0.14em] hover:bg-[#111] hover:text-white"
            >
              {icons.download} Export Attendance CSV
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-5">
        {/* Live Transcript */}
        <section className="border border-[#111] bg-white">
          <div className="flex items-center justify-between border-b border-[#DCDAD5] px-5 py-3">
            <h2 className="text-[15px] font-medium">AI Live Transcript &amp; Signals</h2>
            <span className={LABEL_CLS}>{active.transcript.length} utterances</span>
          </div>
          <div className="max-h-[420px] space-y-3 overflow-auto p-5">
            {active.transcript.map((line) => (
              <div key={line.id} className="flex gap-3 border-b border-[#DCDAD5] pb-3 last:border-0">
                <Avatar i={line.initials} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{line.speaker}</span>
                    <span className="text-[11px] tabular-nums text-[#6B6B6B]">{line.time}</span>
                    {line.isDecision && (
                      <span className="border border-[#111] bg-[#F3F2EF] px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider">Decision</span>
                    )}
                    {line.isAction && (
                      <span className="bg-[#111] px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-white">Action Item</span>
                    )}
                  </div>
                  <p className="mt-1 leading-relaxed text-[#262626]">{line.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Automated Attendance Tracker */}
        <section className="border border-[#111] bg-white">
          <div className="flex items-center justify-between border-b border-[#DCDAD5] px-5 py-3">
            <h2 className="text-[15px] font-medium">Automated Attendance Tracker</h2>
            <span className="border border-[#111] px-2 py-0.5 text-[10px] font-medium tabular-nums">{presentCount}/{active.attendance.length} ({pct}%)</span>
          </div>
          <div className="px-5 pt-3">
            <div className="h-2 w-full border border-[#111] bg-[#F3F2EF]">
              <div className="h-full bg-[#111] transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="max-h-[380px] overflow-auto p-5 pt-3">
            <table className="w-full text-left text-[12px]">
              <thead>
                <tr className="border-b border-[#DCDAD5]">
                  <th className={`${LABEL_CLS} py-2 text-[9px]`}>Attendee</th>
                  <th className={`${LABEL_CLS} py-2 text-[9px]`}>Join</th>
                  <th className={`${LABEL_CLS} py-2 text-[9px]`}>Status</th>
                </tr>
              </thead>
              <tbody>
                {active.attendance.map((a) => (
                  <tr key={a.memberId} className="border-b border-[#DCDAD5] last:border-0">
                    <td className="py-2 pr-2">
                      <div className="font-medium leading-tight">{a.name}</div>
                      <div className="text-[10px] text-[#6B6B6B]">{a.role}</div>
                    </td>
                    <td className="py-2 tabular-nums text-[#262626]">{a.joinTime ?? "—"}</td>
                    <td className="py-2">
                      {a.status === "Present" ? (
                        <span className="border border-[#111] bg-[#111] px-2 py-0.5 text-[9px] uppercase tracking-wider text-white">Present</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSimulateJoin(active.id, a.memberId)}
                          className="border border-[#111] px-2 py-0.5 text-[9px] uppercase tracking-wider hover:bg-[#111] hover:text-white"
                        >
                          Simulate Join
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}


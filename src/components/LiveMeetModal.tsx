import { useEffect, useRef, useState } from "react"
import { LIVE_MEETING_SCRIPT, type SimulatedSpeechTurn } from "../data/mockData"
import type { MeetingSession } from "../types"
import { Avatar, CoMindLogo, LABEL_CLS, formatElapsed, icons } from "./Icons"

export type MeetWindowState = "restored" | "maximized" | "minimized"

interface Props {
  meeting: MeetingSession
  windowState: MeetWindowState
  onChangeWindowState: (state: MeetWindowState) => void
  onClose: () => void
  onSpeechTurn: (turn: SimulatedSpeechTurn) => void
  onUserSpeak: (text: string) => void
  onSimulateJoin: (memberId: string) => void
  onExportAttendance: () => void
  onEndMeeting: () => void
}

const STAGE_PARTICIPANTS = [
  { id: "m1", name: "Rahma Hidayat", initials: "RH", role: "Head of Operations (You)", bg: "bg-[#1A1A1A]" },
  { id: "m2", name: "Andi Pratama", initials: "AP", role: "VP of Engineering", bg: "bg-[#222222]" },
  { id: "m3", name: "Sari Wijaya", initials: "SW", role: "Lead Product Manager", bg: "bg-[#1E1E1E]" },
  { id: "m4", name: "Budi Santoso", initials: "BS", role: "Finance Controller", bg: "bg-[#242424]" },
  { id: "m5", name: "Citra Lestari", initials: "CL", role: "IT Security Lead", bg: "bg-[#1C1C1C]" },
  { id: "m6", name: "Dewi Rahmawati", initials: "DR", role: "Operations Manager", bg: "bg-[#202020]" },
]

function AudioWave({ dark = false }: { dark?: boolean }) {
  const barCls = dark ? "bg-[#111]" : "bg-white"
  return (
    <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      <span className={`h-full w-[2.5px] origin-bottom ${barCls} animate-wave-1`} />
      <span className={`h-full w-[2.5px] origin-bottom ${barCls} animate-wave-2`} />
      <span className={`h-full w-[2.5px] origin-bottom ${barCls} animate-wave-3`} />
      <span className={`h-full w-[2.5px] origin-bottom ${barCls} animate-wave-4`} />
    </span>
  )
}

export default function LiveMeetModal({
  meeting,
  windowState,
  onChangeWindowState,
  onClose,
  onSpeechTurn,
  onUserSpeak,
  onSimulateJoin,
  onExportAttendance,
  onEndMeeting,
}: Props) {
  const [isPlaying, setIsPlaying] = useState(true)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)
  const [rightTab, setRightTab] = useState<"both" | "transcript" | "attendance">("both")

  const [turnIndex, setTurnIndex] = useState(0)
  const [activeSpeakerId, setActiveSpeakerId] = useState<string>(LIVE_MEETING_SCRIPT[0].speakerId)
  const [activeCaption, setActiveCaption] = useState<{ speaker: string; text: string; isDecision?: boolean; isAction?: boolean }>({
    speaker: LIVE_MEETING_SCRIPT[0].speaker,
    text: LIVE_MEETING_SCRIPT[0].text,
  })
  const [isSpeakingNow, setIsSpeakingNow] = useState(true)
  const [selfInput, setSelfInput] = useState("")

  const transcriptEndRef = useRef<HTMLDivElement>(null)
  const spokenTurnRef = useRef<number>(-1)
  const onSpeechTurnRef = useRef(onSpeechTurn)
  onSpeechTurnRef.current = onSpeechTurn

  // Auto-scroll transcript inside right panel whenever new lines arrive
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [meeting.transcript.length, rightTab, windowState])

  // Cancel any active browser TTS on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  // Stop voice immediately when user mutes or pauses
  useEffect(() => {
    if ((!voiceEnabled || !isPlaying) && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel()
    }
  }, [voiceEnabled, isPlaying])

  // Drive simulated live speaking turns with optional Web Speech API voice
  useEffect(() => {
    if (!isPlaying) {
      setIsSpeakingNow(false)
      return
    }

    const turn = LIVE_MEETING_SCRIPT[turnIndex % LIVE_MEETING_SCRIPT.length]
    setActiveSpeakerId(turn.speakerId)
    setActiveCaption({
      speaker: turn.speaker,
      text: turn.text,
      isDecision: turn.isDecision,
      isAction: turn.isAction,
    })
    setIsSpeakingNow(true)

    // Append to workspace transcript & extract signals once per turn
    if (spokenTurnRef.current !== turnIndex) {
      spokenTurnRef.current = turnIndex
      onSpeechTurnRef.current(turn)
    }

    let cancelled = false
    let advanceTimer: number | undefined

    const scheduleNext = (delayMs: number) => {
      advanceTimer = window.setTimeout(() => {
        if (!cancelled) {
          setTurnIndex((prev) => prev + 1)
        }
      }, delayMs)
    }

    const estimatedMs = Math.max(4800, Math.min(8500, turn.text.length * 62))

    if (voiceEnabled && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(turn.text)
        const voices = window.speechSynthesis.getVoices()
        const idVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith("id")) ??
          voices.find((v) => v.lang.toLowerCase().startsWith("ms")) ??
          voices[0]
        if (idVoice) utterance.voice = idVoice
        utterance.lang = idVoice?.lang || "id-ID"
        utterance.pitch = turn.pitch ?? 1.0
        utterance.rate = turn.rate ?? 1.02

        let finished = false
        utterance.onend = () => {
          if (finished || cancelled) return
          finished = true
          setIsSpeakingNow(false)
          scheduleNext(1200)
        }
        utterance.onerror = () => {
          if (finished || cancelled) return
          finished = true
          scheduleNext(estimatedMs)
        }

        window.speechSynthesis.speak(utterance)
        // Safety fallback in case browser blocks autoplay TTS or never fires onend
        advanceTimer = window.setTimeout(() => {
          if (!finished && !cancelled) {
            finished = true
            setTurnIndex((prev) => prev + 1)
          }
        }, estimatedMs + 3500)
      } catch {
        scheduleNext(estimatedMs)
      }
    } else {
      scheduleNext(estimatedMs)
    }

    return () => {
      cancelled = true
      if (advanceTimer) window.clearTimeout(advanceTimer)
    }
  }, [turnIndex, isPlaying, voiceEnabled])

  const handleNextSpeaker = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel()
    }
    setIsPlaying(true)
    setTurnIndex((prev) => prev + 1)
  }

  const handleSelfSpeak = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selfInput.trim()) return
    const msg = selfInput.trim()
    setActiveSpeakerId("m1")
    setActiveCaption({ speaker: "Rahma Hidayat (You)", text: msg })
    setIsSpeakingNow(true)
    onUserSpeak(msg)
    setSelfInput("")
  }

  const presentCount = meeting.attendance.filter((a) => a.status === "Present").length
  const pct = Math.round((presentCount / Math.max(1, meeting.attendance.length)) * 100)
  const decisionCount = meeting.transcript.filter((l) => l.isDecision).length
  const actionCount = meeting.transcript.filter((l) => l.isAction).length

  // --- MINIMIZED FLOATING DOCK VIEW ---
  if (windowState === "minimized") {
    return (
      <div className="fixed bottom-4 right-4 z-50 w-[370px] border-2 border-[#111] bg-[#111] text-white shadow-[6px_6px_0_rgba(17,17,17,0.28)]">
        <div className="flex items-center justify-between border-b border-white/15 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2 w-2 shrink-0 rotate-45 bg-white" />
            <span className="truncate text-[11px] font-medium uppercase tracking-[0.14em]">
              LIVE MEET · {formatElapsed(meeting.elapsedSeconds)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeWindowState("restored")}
              title="Restore Meet Window"
              className="border border-white/30 px-2 py-0.5 text-[10px] hover:bg-white hover:text-[#111]"
            >
              ❐ Restore
            </button>
            <button
              type="button"
              onClick={() => onChangeWindowState("maximized")}
              title="Maximize Meet Window"
              className="border border-white/30 px-1.5 py-0.5 text-[10px] hover:bg-white hover:text-[#111]"
            >
              □
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Leave Meet"
              className="border border-white/30 px-1.5 py-0.5 text-[10px] hover:bg-white hover:text-[#111]"
            >
              ×
            </button>
          </div>
        </div>
        <div className="space-y-2 px-3.5 py-3">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <div className="flex min-w-0 items-center gap-2">
              {isPlaying && isSpeakingNow && <AudioWave />}
              <span className="truncate font-medium">{activeCaption.speaker}</span>
            </div>
            <span className="shrink-0 text-[10px] text-white/70 tabular-nums">
              {presentCount}/{meeting.attendance.length} hadir
            </span>
          </div>
          <p className="line-clamp-2 text-[11px] leading-relaxed text-white/80">
            &ldquo;{activeCaption.text}&rdquo;
          </p>
          <div className="flex items-center justify-between pt-1">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                className="border border-white/30 px-2 py-1 text-[10px] uppercase tracking-wider hover:bg-white hover:text-[#111]"
              >
                {isPlaying ? "Pause" : "Resume"}
              </button>
              <button
                type="button"
                onClick={() => setVoiceEnabled((v) => !v)}
                className="border border-white/30 px-2 py-1 text-[10px] uppercase tracking-wider hover:bg-white hover:text-[#111]"
              >
                {voiceEnabled ? "Voice: ON" : "Voice: Muted"}
              </button>
            </div>
            <button
              type="button"
              onClick={handleNextSpeaker}
              className="bg-white px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[#111] hover:bg-[#DCDAD5]"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    )
  }

  // --- RESTORED OR MAXIMIZED WINDOW ---
  const isMax = windowState === "maximized"

  return (
    <div
      className={
        isMax
          ? "fixed inset-0 z-50 flex flex-col bg-[#111]"
          : "fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      }
    >
      <div
        className={
          isMax
            ? "flex h-screen w-screen flex-col overflow-hidden bg-white"
            : "flex h-[86vh] w-[94vw] max-w-[1260px] flex-col overflow-hidden border-2 border-[#111] bg-white shadow-[10px_10px_0_#111]"
        }
      >
        {/* Window Title Bar with Minimize / Maximize-Restore / Close */}
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#111] bg-[#F3F2EF] px-4">
          <div className="flex min-w-0 items-center gap-3">
            <CoMindLogo size={26} />
            <span className="inline-flex items-center gap-1.5 border border-[#111] bg-[#111] px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-white">
              <span className="h-1.5 w-1.5 rotate-45 bg-white" />
              LIVE GOOGLE MEET
            </span>
            <span className="truncate text-[13px] font-medium">{meeting.title}</span>
            <span className="hidden text-[11px] text-[#6B6B6B] sm:inline">
              · {meeting.meetCode} · <b className="font-medium text-[#111] tabular-nums">{formatElapsed(meeting.elapsedSeconds)}</b>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeWindowState("minimized")}
              title="Minimize to Floating Bar"
              className="flex h-7 items-center gap-1 border border-[#111] bg-white px-2.5 text-[10px] font-medium uppercase tracking-wider hover:bg-[#111] hover:text-white"
            >
              <span>—</span>
              <span className="hidden md:inline">Minimize</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeWindowState(isMax ? "restored" : "maximized")}
              title={isMax ? "Restore Window Size" : "Maximize Fullscreen"}
              className="flex h-7 items-center gap-1 border border-[#111] bg-white px-2.5 text-[10px] font-medium uppercase tracking-wider hover:bg-[#111] hover:text-white"
            >
              <span>{isMax ? "❐" : "□"}</span>
              <span className="hidden md:inline">{isMax ? "Restore" : "Maximize"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close Meet Simulation"
              className="flex h-7 w-7 items-center justify-center border border-[#111] bg-[#111] text-white hover:bg-[#262626]"
            >
              {icons.close}
            </button>
          </div>
        </header>

        {/* Body: Left Video Meeting Stage + Right Auto Attendance & Live Transcript Panel */}
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_380px] overflow-hidden">
          {/* LEFT: Google Meet Video Stage */}
          <div className="flex min-h-0 flex-col bg-[#141414] text-white">
            {/* Stage Status Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-2.5 text-[11px]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 border border-white/25 px-2 py-0.5 text-[9px] uppercase tracking-[0.18em]">
                  <span className="h-1.5 w-1.5 rotate-45 bg-white" />
                  CoMind AI Bot Recording
                </span>
                <span className="text-white/60">
                  {voiceEnabled ? "Audio Suara Simulasi Aktif (Web Speech)" : "Audio Dimute (Caption Aktif)"}
                </span>
              </div>
              <div className="text-white/70 tabular-nums">
                Speaker: <b className="font-medium text-white">{activeCaption.speaker}</b>
              </div>
            </div>

            {/* Participant Video Grid */}
            <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-3 p-4">
              {STAGE_PARTICIPANTS.map((p) => {
                const speaking = isPlaying && isSpeakingNow && activeSpeakerId === p.id
                const isSelf = p.id === "m1"
                return (
                  <div
                    key={p.id}
                    className={`relative flex flex-col items-center justify-center border p-4 transition-all ${p.bg} ${
                      speaking
                        ? "border-2 border-white shadow-[0_0_0_2px_rgba(255,255,255,0.22)]"
                        : "border-white/15"
                    }`}
                  >
                    {/* Top-right Speaking indicator */}
                    <div className="absolute right-3 top-3 flex items-center gap-1.5">
                      {speaking ? (
                        <span className="inline-flex items-center gap-1.5 bg-white px-2 py-0.5 text-[9px] font-medium uppercase tracking-widest text-[#111]">
                          <AudioWave dark /> Speaking
                        </span>
                      ) : (
                        <span className="border border-white/20 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-white/50">
                          {isSelf && !micOn ? "Muted" : "Listening"}
                        </span>
                      )}
                    </div>

                    {/* Geometric Octagonal Avatar with pulse ring when speaking */}
                    <div className={`relative flex items-center justify-center ${speaking ? "scale-105 transition-transform" : ""}`}>
                      {speaking && (
                        <span className="absolute -inset-2.5 animate-ping border border-white/30 [clip-path:polygon(30%_0,70%_0,100%_30%,100%_70%,70%_100%,30%_100%,0_70%,0_30%)]" />
                      )}
                      <span
                        className={`inline-flex h-16 w-16 items-center justify-center border text-[18px] font-medium tracking-wider [clip-path:polygon(30%_0,70%_0,100%_30%,100%_70%,70%_100%,30%_100%,0_70%,0_30%)] ${
                          speaking
                            ? "border-white bg-white text-[#111]"
                            : isSelf && !camOn
                              ? "border-white/25 bg-[#111] text-white/50"
                              : "border-white/40 bg-[#2A2A2A] text-white"
                        }`}
                      >
                        {p.initials}
                      </span>
                    </div>

                    {/* Bottom Nameplate */}
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px]">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{p.name}</div>
                        <div className="truncate text-[9px] text-white/55">{p.role}</div>
                      </div>
                      {speaking && <AudioWave />}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Live Closed Captions Bar */}
            <div className="shrink-0 border-t border-white/15 bg-black/75 px-5 py-3">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-white/60">
                    {isPlaying && isSpeakingNow && <AudioWave />}
                    <span>Live Caption · {activeCaption.speaker}</span>
                    {activeCaption.isDecision && (
                      <span className="border border-white bg-white/15 px-1.5 py-0.5 text-[9px] text-white">
                        Decision Signal
                      </span>
                    )}
                    {activeCaption.isAction && (
                      <span className="bg-white px-1.5 py-0.5 text-[9px] font-medium text-[#111]">
                        Action Item Extracted
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[13px] leading-snug text-white">
                    &ldquo;{activeCaption.text}&rdquo;
                  </p>
                </div>
              </div>
            </div>

            {/* Speak-as-You + Call Controls Bar */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/15 bg-[#111] px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((v) => !v)}
                  className="border border-white bg-white px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#111] hover:bg-[#DCDAD5]"
                >
                  {isPlaying ? "Pause Sim" : "▶ Play Sim"}
                </button>
                <button
                  type="button"
                  onClick={handleNextSpeaker}
                  className="border border-white/40 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white hover:border-white hover:bg-white hover:text-[#111]"
                >
                  Next Speaker →
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className={`border px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] ${
                    voiceEnabled
                      ? "border-white bg-white/15 text-white"
                      : "border-white/30 text-white/60 hover:border-white"
                  }`}
                >
                  {voiceEnabled ? "Voice: ON" : "Voice: OFF"}
                </button>
                <button
                  type="button"
                  onClick={() => setMicOn((v) => !v)}
                  className="border border-white/30 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-white/80 hover:border-white"
                >
                  {micOn ? "Mic ON" : "Mic OFF"}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOn((v) => !v)}
                  className="border border-white/30 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-white/80 hover:border-white"
                >
                  {camOn ? "Cam ON" : "Cam OFF"}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <form onSubmit={handleSelfSpeak} className="flex items-center border border-white/30 bg-white/5">
                  <input
                    value={selfInput}
                    onChange={(e) => setSelfInput(e.target.value)}
                    placeholder="Bicara sebagai Rahma..."
                    className="w-44 bg-transparent px-2.5 py-1.5 text-[11px] text-white outline-none placeholder:text-white/45"
                  />
                  <button
                    type="submit"
                    className="border-l border-white/30 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-white hover:bg-white hover:text-[#111]"
                  >
                    Speak
                  </button>
                </form>
                <button
                  type="button"
                  onClick={() => {
                    onEndMeeting()
                    onClose()
                  }}
                  className="border border-white bg-[#2B2B2B] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white hover:bg-white hover:text-[#111]"
                >
                  End Meet
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Auto Attendance + Live Transcript & Signals */}
          <aside className="flex h-full min-h-0 flex-col overflow-hidden border-l border-[#111] bg-white">
            {/* Panel Mode Switcher */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#DCDAD5] bg-[#F3F2EF]/70 px-4 py-2.5">
              <span className={LABEL_CLS}>CoMind Live Monitor</span>
              <div className="flex border border-[#111] bg-white">
                {(
                  [
                    ["both", "Both"],
                    ["attendance", "Attendance"],
                    ["transcript", "Transcript"],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setRightTab(k)}
                    className={`px-2 py-1 text-[9px] font-medium uppercase tracking-wider ${
                      rightTab === k ? "bg-[#111] text-white" : "text-[#111] hover:bg-[#F3F2EF]"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Section 1: Auto Attendance */}
            {(rightTab === "both" || rightTab === "attendance") && (
              <section
                className={`flex min-h-0 flex-col border-b border-[#111] ${
                  rightTab === "both" ? "h-[40%]" : "flex-1"
                }`}
              >
                <div className="flex shrink-0 items-center justify-between border-b border-[#DCDAD5] px-4 py-2.5">
                  <div>
                    <div className={LABEL_CLS}>Auto Attendance</div>
                    <div className="mt-0.5 text-[13px] font-medium tabular-nums">
                      {presentCount}/{meeting.attendance.length} Present ({pct}%)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onExportAttendance}
                    className="inline-flex items-center gap-1 border border-[#111] bg-white px-2.5 py-1 text-[9px] font-medium uppercase tracking-wider hover:bg-[#111] hover:text-white"
                  >
                    {icons.download} CSV
                  </button>
                </div>
                <div className="shrink-0 px-4 pt-2">
                  <div className="h-1.5 w-full border border-[#111] bg-[#F3F2EF]">
                    <div className="h-full bg-[#111] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
                  {meeting.attendance.map((a) => (
                    <div
                      key={a.memberId}
                      className="flex items-center justify-between gap-2 border-b border-[#DCDAD5]/70 py-1.5 text-[11px] last:border-0"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar i={a.initials} className="h-6 w-6 text-[9px]" />
                        <div className="min-w-0">
                          <div className="truncate font-medium leading-tight">{a.name}</div>
                          <div className="truncate text-[9px] text-[#6B6B6B]">{a.role}</div>
                        </div>
                      </div>
                      {a.status === "Present" ? (
                        <span className="shrink-0 tabular-nums text-[10px] font-medium text-[#111]">
                          {a.joinTime ?? "09:00"} · <span className="border border-[#111] bg-[#111] px-1.5 py-0.5 text-[8px] uppercase text-white">In</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSimulateJoin(a.memberId)}
                          className="shrink-0 border border-[#111] px-1.5 py-0.5 text-[9px] uppercase tracking-wider hover:bg-[#111] hover:text-white"
                        >
                          + Check In
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Section 2: Live Transcript + Signals */}
            {(rightTab === "both" || rightTab === "transcript") && (
              <section className="flex min-h-0 flex-1 flex-col">
                <div className="flex shrink-0 items-center justify-between border-b border-[#DCDAD5] px-4 py-2.5">
                  <div>
                    <div className={LABEL_CLS}>Live Transcript + Signals</div>
                    <div className="mt-0.5 text-[11px] text-[#6B6B6B] tabular-nums">
                      {decisionCount} Decisions · {actionCount} Action Items
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 border border-[#111] px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider">
                    <span className="h-1.5 w-1.5 rotate-45 bg-[#111]" />
                    Live
                  </span>
                </div>

                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
                  {meeting.transcript.map((line) => (
                    <div key={line.id} className="border-b border-[#DCDAD5]/70 pb-2.5 last:border-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-medium">{line.speaker}</span>
                        <span className="text-[10px] tabular-nums text-[#6B6B6B]">{line.time}</span>
                        {line.isDecision && (
                          <span className="border border-[#111] bg-[#F3F2EF] px-1.5 py-0.5 text-[8px] font-medium uppercase tracking-wider">
                            Decision
                          </span>
                        )}
                        {line.isAction && (
                          <span className="bg-[#111] px-1.5 py-0.5 text-[8px] font-medium uppercase tracking-wider text-white">
                            Action Item
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-[#262626]">{line.text}</p>
                    </div>
                  ))}
                  <div ref={transcriptEndRef} />
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}


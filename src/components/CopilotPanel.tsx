import { useEffect, useRef, useState } from "react"
import type { CopilotMessage, DetectedActionItem, TeamMember } from "../types"
import { CoMindLogo, LABEL_CLS, Mention, icons } from "./Icons"

interface Props {
  summary: string[]
  isRefreshingSummary: boolean
  actionItems: DetectedActionItem[]
  autoUpdatedCount: number
  messages: CopilotMessage[]
  isThinking: boolean
  members: TeamMember[]
  onRefreshSummary: () => void
  onApproveAction: (id: string) => void
  onSendPrompt: (prompt: string) => void
  onCopyText: (text: string) => void
  onSelectMember: (m: TeamMember) => void
}

const QUICK_PROMPTS = [
  "Draft follow-up email",
  "Summarize blockers",
  "Audit attendance",
]

export default function CopilotPanel({
  summary,
  isRefreshingSummary,
  actionItems,
  autoUpdatedCount,
  messages,
  isThinking,
  members,
  onRefreshSummary,
  onApproveAction,
  onSendPrompt,
  onCopyText,
  onSelectMember,
}: Props) {
  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (messages.length > 0 || isThinking) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
    }
  }, [messages.length, isThinking])

  const handleSend = () => {
    if (!input.trim() || isThinking) return
    onSendPrompt(input.trim())
    setInput("")
  }

  return (
    <aside className="flex h-full min-h-0 flex-col overflow-hidden border-l border-[#111] bg-white">
      <div className="flex shrink-0 items-center gap-3 border-b border-[#DCDAD5] px-5 py-4">
        <span className="flex h-9 w-9 items-center justify-center border border-[#111] bg-[#F3F2EF]/60 p-1">
          <CoMindLogo size={26} />
        </span>
        <div className="leading-tight">
          <div className="text-[14px] font-medium">CoMind Proactive AI</div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#6B6B6B]">
            <span className="h-1.5 w-1.5 rotate-45 bg-[#111]" />
            {isThinking ? "Synthesizing context..." : "Background Sync Active"}
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {/* Instant Meeting Summary */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <span className={LABEL_CLS}>Instant Meeting Summary</span>
            <button
              type="button"
              onClick={onRefreshSummary}
              disabled={isRefreshingSummary}
              className="text-[10px] uppercase tracking-wider text-[#6B6B6B] hover:text-[#111] disabled:opacity-50"
            >
              {isRefreshingSummary ? "Updating..." : "Refresh"}
            </button>
          </div>
          <ul className="space-y-2 text-[#262626]">
            {summary.map((s, i) => (
              <li key={i} className="flex gap-3 leading-snug">
                <span className="tabular-nums text-[#6B6B6B]">0{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Detected Action Items */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <span className={LABEL_CLS}>Detected Action Items</span>
            <span className="text-[10px] tabular-nums text-[#6B6B6B]">
              {actionItems.filter((a) => !a.approved).length} pending
            </span>
          </div>
          <div className="space-y-3">
            {actionItems.map((item) => {
              const member = members.find((m) => m.handle.toLowerCase() === item.assigneeHandle.toLowerCase())
              return (
                <div
                  key={item.id}
                  className={`border p-3 transition-colors ${item.approved ? "border-[#DCDAD5] bg-[#F3F2EF]/60" : "border-[#111] bg-white"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium leading-snug">{item.title}</div>
                    <span className="shrink-0 text-[10px] text-[#6B6B6B]">{item.deadline}</span>
                  </div>
                  <div className="mt-1 text-[12px] text-[#6B6B6B]">
                    →{" "}
                    <Mention onClick={() => member && onSelectMember(member)}>
                      {item.assigneeHandle}
                    </Mention>
                  </div>
                  <button
                    type="button"
                    disabled={item.approved}
                    onClick={() => onApproveAction(item.id)}
                    className={`mt-3 flex w-full items-center justify-center gap-1.5 border py-2 text-[10px] font-medium uppercase tracking-[0.14em] transition-colors ${
                      item.approved
                        ? "border-[#111] bg-[#111] text-white opacity-80"
                        : "border-[#111] hover:bg-[#111] hover:text-white"
                    }`}
                  >
                    {item.approved ? (
                      <>
                        {icons.check} Approved &amp; Synced
                      </>
                    ) : (
                      item.cta
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        </section>

        {/* Smart Follow-up Alert */}
        <section className="border border-dashed border-[#6B6B6B] bg-[#F3F2EF]/70 p-3 text-[12px] leading-snug text-[#262626]">
          <div className={`${LABEL_CLS} mb-1`}>Smart Follow-up Alert</div>
          {autoUpdatedCount} tasks automatically updated in Project Tracker without manual entry.
        </section>

        {/* AI Chat Conversation */}
        {messages.length > 0 && (
          <section className="space-y-2.5 border-t border-[#DCDAD5] pt-4">
            <div className={LABEL_CLS}>Copilot Thread</div>
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3 text-[12px] leading-relaxed ${
                  m.sender === "user"
                    ? "ml-6 bg-[#111] text-white"
                    : "border border-[#DCDAD5] bg-[#F3F2EF]/50 text-[#111]"
                }`}
              >
                <div className="mb-1 flex items-center justify-between text-[9px] uppercase tracking-widest opacity-65">
                  <span>{m.sender === "user" ? "You" : "CoMind AI"}</span>
                  <span>{m.time}</span>
                </div>
                <div className="whitespace-pre-line">{m.text}</div>
                {m.copyableText && (
                  <button
                    type="button"
                    onClick={() => onCopyText(m.copyableText!)}
                    className="mt-2.5 border border-[#111] bg-white px-2.5 py-1 text-[9px] font-medium uppercase tracking-wider text-[#111] hover:bg-[#111] hover:text-white"
                  >
                    Copy Draft
                  </button>
                )}
              </div>
            ))}
            {isThinking && (
              <div className="border border-[#DCDAD5] bg-[#F3F2EF]/50 p-3 text-[12px] text-[#6B6B6B]">
                CoMind AI is analyzing live meeting &amp; tracker data...
              </div>
            )}
          </section>
        )}
      </div>

      {/* Prompt Input & Quick Chips */}
      <div className="shrink-0 border-t border-[#DCDAD5] bg-white p-4">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => onSendPrompt(qp)}
              className="border border-[#DCDAD5] bg-[#F3F2EF]/70 px-2 py-0.5 text-[10px] text-[#262626] hover:border-[#111] hover:bg-white"
            >
              {qp}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 border border-[#111] px-3 py-2.5">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            className="w-full bg-transparent text-[12px] outline-none placeholder:text-[#6B6B6B]"
            placeholder="Ask CoMind to draft a follow-up email or summarize..."
          />
          <button
            type="button"
            onClick={handleSend}
            aria-label="Send"
            className="bg-[#111] p-1.5 text-white hover:bg-[#262626]"
          >
            {icons.send}
          </button>
        </div>
      </div>
    </aside>
  )
}


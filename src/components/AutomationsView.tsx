import { useState } from "react"
import type { AutomationLog, AutomationRule } from "../types"
import { LABEL_CLS } from "./Icons"

interface Props {
  rules: AutomationRule[]
  logs: AutomationLog[]
  onToggleRule: (id: string) => void
  onRunRule: (id: string) => void
  onCreateRule: (name: string, trigger: string, action: string, category: AutomationRule["category"]) => void
}

export default function AutomationsView({ rules, logs, onToggleRule, onRunRule, onCreateRule }: Props) {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState("")
  const [trigger, setTrigger] = useState("When a meeting ends in Google Meet")
  const [action, setAction] = useState("Send executive recap & sync action items to Sheets")
  const [category, setCategory] = useState<AutomationRule["category"]>("Follow-up")

  const activeCount = rules.filter((r) => r.enabled).length

  return (
    <div className="space-y-5">
      <section className="flex items-center justify-between border border-[#111] bg-white px-5 py-4">
        <div>
          <div className={LABEL_CLS}>Proactive Background Workflows</div>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-[20px] font-normal">AI Automations</h1>
            <span className="border border-[#111] bg-[#111] px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">
              {activeCount} Active
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="bg-[#111] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-[#262626]"
        >
          + New Automation Rule
        </button>
      </section>

      {creating && (
        <form
          className="grid grid-cols-2 gap-3 border border-[#111] bg-[#F3F2EF] p-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            onCreateRule(name.trim(), trigger.trim(), action.trim(), category)
            setName("")
            setCreating(false)
          }}
        >
          <div>
            <label className={`${LABEL_CLS} mb-1 block`}>Rule Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Weekly C-Level Digest"
              className="w-full border border-[#111] bg-white px-3 py-1.5 text-[12px] outline-none"
              required
            />
          </div>
          <div>
            <label className={`${LABEL_CLS} mb-1 block`}>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AutomationRule["category"])}
              className="w-full border border-[#DCDAD5] bg-white px-3 py-1.5 text-[12px] outline-none"
            >
              <option>Google Meet</option>
              <option>Google Sheets</option>
              <option>Smart Docs</option>
              <option>Follow-up</option>
            </select>
          </div>
          <div>
            <label className={`${LABEL_CLS} mb-1 block`}>Trigger</label>
            <input value={trigger} onChange={(e) => setTrigger(e.target.value)} className="w-full border border-[#DCDAD5] bg-white px-3 py-1.5 text-[12px] outline-none" />
          </div>
          <div>
            <label className={`${LABEL_CLS} mb-1 block`}>Automated Action</label>
            <input value={action} onChange={(e) => setAction(e.target.value)} className="w-full border border-[#DCDAD5] bg-white px-3 py-1.5 text-[12px] outline-none" />
          </div>
          <div className="col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setCreating(false)} className="border border-[#DCDAD5] bg-white px-3 py-1.5 text-[10px] uppercase tracking-wider">
              Cancel
            </button>
            <button type="submit" className="bg-[#111] px-4 py-1.5 text-[10px] font-medium uppercase tracking-wider text-white">
              Create Rule
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 gap-4">
        {rules.map((r) => (
          <div key={r.id} className="flex flex-col justify-between border border-[#111] bg-white p-5">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`${LABEL_CLS} border border-[#DCDAD5] px-2 py-0.5`}>{r.category}</span>
                  <h2 className="mt-2.5 text-[15px] font-medium">{r.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleRule(r.id)}
                  className={`border px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider transition-colors ${r.enabled ? "border-[#111] bg-[#111] text-white" : "border-[#6B6B6B] bg-white text-[#6B6B6B]"}`}
                >
                  {r.enabled ? "Active" : "Paused"}
                </button>
              </div>
              <div className="mt-3 space-y-1.5 text-[12px] text-[#262626]">
                <div><span className="text-[#6B6B6B]">When:</span> {r.trigger}</div>
                <div><span className="text-[#6B6B6B]">Then:</span> {r.action}</div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#DCDAD5] pt-3 text-[11px] text-[#6B6B6B]">
              <span>{r.runsCount} runs · Last: {r.lastRun}</span>
              <button
                type="button"
                onClick={() => onRunRule(r.id)}
                className="border border-[#111] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[#111] hover:bg-[#111] hover:text-white"
              >
                Run Simulation
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Activity Log */}
      <section className="border border-[#111] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCDAD5] px-5 py-3">
          <h2 className="text-[15px] font-medium">Live Automation Execution Log</h2>
          <span className={LABEL_CLS}>{logs.length} events</span>
        </div>
        <div className="divide-y divide-[#DCDAD5]">
          {logs.map((log) => (
            <div key={log.id} className="flex items-center justify-between px-5 py-2.5 text-[12px]">
              <div className="flex items-center gap-3">
                <span className="tabular-nums text-[#6B6B6B]">{log.time}</span>
                <span className="font-medium">{log.ruleName}</span>
                <span className="text-[#262626]">— {log.detail}</span>
              </div>
              <span className="border border-[#111] px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider">{log.status}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}


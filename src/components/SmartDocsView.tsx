import { useState } from "react"
import type { SmartDoc, TeamMember } from "../types"
import { LABEL_CLS, RenderWithMentions, icons } from "./Icons"

interface Props {
  docs: SmartDoc[]
  activeDocId: string
  members: TeamMember[]
  onSelectDoc: (id: string) => void
  onCreateDoc: (title: string, category: string) => void
  onUpdateDoc: (doc: SmartDoc) => void
  onSelectMember: (m: TeamMember) => void
  onExtractActions: (doc: SmartDoc) => void
  onCopyMarkdown: (doc: SmartDoc) => void
}

export default function SmartDocsView({
  docs,
  activeDocId,
  members,
  onSelectDoc,
  onCreateDoc,
  onUpdateDoc,
  onSelectMember,
  onExtractActions,
  onCopyMarkdown,
}: Props) {
  const active = docs.find((d) => d.id === activeDocId) ?? docs[0]
  const [newDiscussion, setNewDiscussion] = useState("")
  const [newDecision, setNewDecision] = useState("")
  const [creating, setCreating] = useState(false)
  const [newDocTitle, setNewDocTitle] = useState("")
  const [newDocCat, setNewDocCat] = useState("Smart Doc")

  const addDiscussion = () => {
    if (!newDiscussion.trim()) return
    onUpdateDoc({ ...active, updatedAt: "Just now", discussion: [...active.discussion, newDiscussion.trim()] })
    setNewDiscussion("")
  }

  const addDecision = () => {
    if (!newDecision.trim()) return
    onUpdateDoc({ ...active, updatedAt: "Just now", decisions: [...active.decisions, newDecision.trim()] })
    setNewDecision("")
  }

  return (
    <div className="grid grid-cols-[260px_1fr] gap-5">
      {/* Doc List */}
      <section className="border border-[#111] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCDAD5] px-4 py-3">
          <span className={LABEL_CLS}>Smart Docs ({docs.length})</span>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="border border-[#111] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider hover:bg-[#111] hover:text-white"
          >
            + New
          </button>
        </div>

        {creating && (
          <form
            className="space-y-2 border-b border-[#111] bg-[#F3F2EF] p-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (!newDocTitle.trim()) return
              onCreateDoc(newDocTitle.trim(), newDocCat)
              setNewDocTitle("")
              setCreating(false)
            }}
          >
            <input
              autoFocus
              value={newDocTitle}
              onChange={(e) => setNewDocTitle(e.target.value)}
              placeholder="Document title..."
              className="w-full border border-[#111] bg-white px-2.5 py-1.5 text-[12px] outline-none"
            />
            <div className="flex gap-1.5">
              <select
                value={newDocCat}
                onChange={(e) => setNewDocCat(e.target.value)}
                className="flex-1 border border-[#DCDAD5] bg-white px-2 py-1 text-[11px] outline-none"
              >
                <option>Smart Doc</option>
                <option>Operations</option>
                <option>Architecture</option>
                <option>Finance</option>
              </select>
              <button type="submit" className="bg-[#111] px-3 py-1 text-[10px] uppercase tracking-wider text-white">
                Add
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-[#DCDAD5]">
          {docs.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDoc(d.id)}
              className={`block w-full px-4 py-3 text-left transition-colors ${d.id === active.id ? "bg-[#F3F2EF] font-medium" : "hover:bg-[#F3F2EF]/50"}`}
            >
              <div className="text-[13px] leading-snug">{d.title}</div>
              <div className="mt-1 flex items-center justify-between text-[10px] text-[#6B6B6B]">
                <span className="uppercase tracking-wider">{d.category}</span>
                <span>{d.updatedAt}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Active Doc Editor */}
      <section className="border border-[#111] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCDAD5] px-5 py-3.5">
          <div>
            <span className={LABEL_CLS}>{active.category} · {active.updatedAt}</span>
            <input
              value={active.title}
              onChange={(e) => onUpdateDoc({ ...active, updatedAt: "Just now", title: e.target.value })}
              className="mt-1 block w-full text-[18px] font-medium outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onExtractActions(active)}
              className="border border-[#111] bg-[#111] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white hover:bg-[#262626]"
            >
              AI Extract Action Items
            </button>
            <button
              type="button"
              onClick={() => onCopyMarkdown(active)}
              className="border border-[#111] bg-white px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] hover:bg-[#111] hover:text-white"
            >
              Copy Markdown
            </button>
          </div>
        </div>

        <div className="space-y-5 p-5">
          {/* 01 Discussion */}
          <div>
            <div className={`${LABEL_CLS} mb-2`}>01 · Discussion Points</div>
            <ul className="space-y-1.5">
              {active.discussion.map((item, idx) => (
                <li key={idx} className="group flex items-start justify-between gap-3 border border-transparent px-2 py-1 hover:border-[#DCDAD5] hover:bg-[#F3F2EF]/40">
                  <span className="text-[#262626]">— {item}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDoc({
                        ...active,
                        updatedAt: "Just now",
                        discussion: active.discussion.filter((_, i) => i !== idx),
                      })
                    }
                    className="opacity-0 text-[#6B6B6B] hover:text-[#111] group-hover:opacity-100"
                    title="Remove bullet"
                  >
                    {icons.trash}
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-2.5 flex gap-2">
              <input
                value={newDiscussion}
                onChange={(e) => setNewDiscussion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addDiscussion()}
                placeholder="Add a discussion point and press Enter..."
                className="flex-1 border border-[#DCDAD5] px-3 py-1.5 text-[12px] outline-none focus:border-[#111]"
              />
              <button type="button" onClick={addDiscussion} className="border border-[#111] px-3 py-1.5 text-[10px] uppercase tracking-wider hover:bg-[#111] hover:text-white">
                Add Point
              </button>
            </div>
          </div>

          {/* 02 Decisions */}
          <div>
            <div className={`${LABEL_CLS} mb-2`}>02 · Key Decisions (use @Budi, @Citra, @Andi, @Sari)</div>
            <ol className="space-y-2">
              {active.decisions.map((d, i) => (
                <li key={i} className="group flex items-start justify-between gap-3 border-l-2 border-[#111] bg-[#F3F2EF]/60 py-2 pl-3 pr-2.5">
                  <div className="flex gap-3">
                    <span className="text-[#6B6B6B]">D{i + 1}</span>
                    <span>
                      <RenderWithMentions text={d} members={members} onSelectMember={onSelectMember} />
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDoc({
                        ...active,
                        updatedAt: "Just now",
                        decisions: active.decisions.filter((_, idx) => idx !== i),
                      })
                    }
                    className="opacity-0 text-[#6B6B6B] hover:text-[#111] group-hover:opacity-100"
                    title="Remove decision"
                  >
                    {icons.trash}
                  </button>
                </li>
              ))}
            </ol>
            <div className="mt-2.5 flex gap-2">
              <input
                value={newDecision}
                onChange={(e) => setNewDecision(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addDecision()}
                placeholder="Log a key decision (e.g. @Andi finalizes staging cutover)..."
                className="flex-1 border border-[#DCDAD5] px-3 py-1.5 text-[12px] outline-none focus:border-[#111]"
              />
              <button type="button" onClick={addDecision} className="border border-[#111] px-3 py-1.5 text-[10px] uppercase tracking-wider hover:bg-[#111] hover:text-white">
                Add Decision
              </button>
            </div>
          </div>

          {/* 03 Collaborative Notes */}
          <div>
            <div className={`${LABEL_CLS} mb-2`}>03 · Executive Context &amp; Notes</div>
            <textarea
              rows={4}
              value={active.notes}
              onChange={(e) => onUpdateDoc({ ...active, updatedAt: "Just now", notes: e.target.value })}
              className="w-full border border-[#DCDAD5] bg-[#F3F2EF]/40 p-3 text-[12px] leading-relaxed outline-none focus:border-[#111] focus:bg-white"
            />
          </div>
        </div>
      </section>
    </div>
  )
}


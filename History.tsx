import { useMemo, useState } from "react"
import { Trash2, Search, ArrowUpDown, History as Clock, Eraser } from "lucide-react"
import { type DB, dateLabel } from "./model"
import { deletions, records, type Row } from "./recordList"

export function History({
  db,
  today,
  patch,
}: {
  db: DB
  today: string
  patch: (items: DB) => void
}) {
  const [query, setQuery] = useState("")
  const [kind, setKind] = useState("")
  const [date, setDate] = useState("")
  const [ascending, order] = useState(false)
  const [limit, more] = useState(30)
  const [pending, ask] = useState<Row | "all" | null>(null)
  const [message, say] = useState("")
  const rows = useMemo(() => records(db, today), [db, today])
  const kinds = [...new Set(rows.map((r) => r.kind))].sort()
  const matching = rows.filter(
    (r) =>
      (!kind || r.kind === kind) &&
      (!date || r.day === date) &&
      [r.title, r.detail, r.day, r.kind]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  if (ascending) matching.reverse()
  const reset = () => {
    setQuery("")
    setKind("")
    setDate("")
    more(30)
  }
  const day = (s: string) =>
    s ? dateLabel(s, { day: "numeric", month: "short", year: "numeric" }) : "Earlier records"
  if (pending)
    return (
      <div className="account-block">
        <h3>{pending === "all" ? "Clear all study history?" : "Delete this record?"}</h3>
        {pending === "all" ? (
          <p>
            This removes all study records, scores, notes through today, past plans and past exams
            for this profile, including entries hidden by filters. It resets completed tasks and
            topics. Today’s plan, upcoming plans, subjects and settings stay in place.
          </p>
        ) : (
          <>
            <b>{pending.title}</b>
            <p>
              {day(pending.day)} · {pending.kind}
              {pending.task && pending.day === today
                ? " · This task will reopen on your plan."
                : ""}
            </p>
          </>
        )}
        <p>This can’t be undone.</p>
        <div className="form-end">
          <button className="secondary" onClick={() => ask(null)} autoFocus>
            Cancel
          </button>
          <button
            className="primary delete-confirm"
            onClick={() => {
              patch(deletions(db, today, pending === "all" ? undefined : pending))
              if (pending === "all") reset()
              else if (kind && rows.filter((x) => x.kind === kind).length === 1) setKind("")
              say(pending === "all" ? "Study history cleared." : "Record deleted.")
              ask(null)
            }}
          >
            <Trash2 size={16} />
            {pending === "all" ? "Clear all history" : "Delete record"}
          </button>
        </div>
      </div>
    )
  return (
    <div className="history-body">
      <div className="hist-search">
        <Search size={18} />
        <input
          aria-label="Search history"
          value={query}
          placeholder="Search tasks, subjects, notes…"
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="hist-tools">
        <select aria-label="Activity type" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">All activities</option>
          {kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <input
          type="date"
          aria-label="Filter by date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button className="secondary" onClick={() => order(!ascending)}>
          <ArrowUpDown size={15} />
          {ascending ? "Oldest" : "Newest"}
        </button>
      </div>
      <div className="hist-count">
        <span>
          {matching.length} {matching.length === 1 ? "record" : "records"}
        </span>
        {(kind || date || query) && (
          <button className="link" onClick={reset}>
            Reset filters
          </button>
        )}
        {rows.length > 0 && (
          <button className="danger" onClick={() => ask("all")}>
            <Eraser size={15} />
            Clear all
          </button>
        )}
      </div>
      <small role="status">{message}</small>
      {!matching.length && (
        <div className="hist-empty">
          <Clock size={30} />
          <b>{rows.length ? "No matches" : "No study history yet"}</b>
          <p>
            {rows.length
              ? "Try a different search or reset the filters."
              : "Complete a task, finish a timer or log a score. Your records will appear here."}
          </p>
        </div>
      )}
      {matching.slice(0, limit).map((r, i) => (
        <div key={r.key + (r.task || "")}>
          {(!i || matching[i - 1].day !== r.day) && <h3>{day(r.day)}</h3>}
          <div className="hist-item">
            <div className="grow">
              <span>{r.kind}</span>
              <b>{r.title}</b>
              <p>{r.detail}</p>
            </div>
            <button className="icon" aria-label={"Delete " + r.title} onClick={() => ask(r)}>
              <Trash2 size={17} />
            </button>
          </div>
        </div>
      ))}
      {limit < matching.length && (
        <button className="secondary" onClick={() => more(limit + 30)}>
          Show more records
        </button>
      )}
    </div>
  )
}

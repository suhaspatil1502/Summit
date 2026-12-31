import { useState, useRef, useEffect, type ReactNode } from "react"
import { X, RotateCcw, Plus, Trash2 } from "lucide-react"
import { type Subject } from "./content"
import { gradeRows, resetGradeRows, gradeStats, type GradeRow, type GradeRecord } from "./custom"
import {
  type Exam,
  type Config,
  type Task,
  type DB,
  uid,
  attendance,
  minutes,
  md,
  duration,
} from "./model"

export function Dialog({
  title,
  children,
  close,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    el?.showModal()
    document.body.style.overflow = "hidden"
    return () => {
      el?.close()
      document.body.style.overflow = ""
    }
  }, [])
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-labelledby="modal-title"
    >
      <div className="modal-in">
        <div className="panel-top">
          <h2 id="modal-title">{title}</h2>
          <button className="icon" aria-label="Close dialog" onClick={close}>
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Grades({
  db,
  subs,
  save,
  courses,
  term,
}: {
  db: DB
  subs: Record<string, Subject>
  save: (r: GradeRecord) => void
  courses: string[]
  term?: string
}) {
  const [rows, setRows] = useState<GradeRow[]>(() => gradeRows(db.grades, courses, subs))
  const [error, setError] = useState("")
  const focusId = useRef("")
  const nameInputs = useRef<Record<string, HTMLInputElement | null>>({})

  useEffect(() => {
    if (!focusId.current) return
    nameInputs.current[focusId.current]?.focus()
    focusId.current = ""
  }, [rows])

  const customized =
    rows.length !== courses.length ||
    rows.some((r, i) => r.id !== courses[i] || r.name !== (subs[courses[i]]?.name || courses[i]))

  function addRow() {
    const id = uid()
    focusId.current = id
    setError("")
    setRows((prev) => [...prev, { id, name: "", cie: "", see: "" }])
  }

  function updateRow(id: string, field: "name" | "cie" | "see", value: string) {
    setError("")
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  function removeRow(id: string) {
    setError("")
    setRows((prev) => prev.filter((r) => r.id !== id))
  }

  function resetRows() {
    setError("")
    setRows((prev) => resetGradeRows(prev, courses, subs))
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!rows.length) return
        if (rows.some((r) => !r.name.trim())) {
          setError("Enter a name for every subject or remove empty rows.")
          return
        }
        save({
          ...(term ? { term } : {}),
          rows: rows.map((r) => ({ ...r, name: r.name.trim() })),
        })
      }}
    >
      <p className="helper">
        For 50/50 theory courses with a 90-point O target, the written exam contributes half of your
        raw score. Confirm your scheme before using this estimate.
      </p>
      {!rows.length && (
        <p className="notice">No subjects yet. Add a subject below to calculate grades.</p>
      )}
      {rows.length > 0 && (
        <div className="grades">
          <div className="grade-row grade-head">
            <b>Subject</b>
            <b>CIE / 50</b>
            <b>SEE / 100</b>
            <b>Needed</b>
            <b>Total</b>
            <span aria-hidden="true" />
          </div>
          {rows.map((row) => {
            const { needed, max, total } = gradeStats(row.cie, row.see)
            const label = row.name.trim() || "Subject"
            return (
              <div className="grade-row" key={row.id}>
                <input
                  type="text"
                  className="grade-name"
                  ref={(el) => {
                    nameInputs.current[row.id] = el
                  }}
                  aria-label="Subject name"
                  maxLength={55}
                  placeholder="Subject name"
                  value={row.name}
                  onChange={(e) => updateRow(row.id, "name", e.target.value)}
                />
                <div className="grade-cell grade-cie">
                  <span className="grade-mobile-label">CIE / 50</span>
                  <input
                    type="number"
                    aria-label={label + " internal"}
                    min="0"
                    max={50}
                    value={row.cie}
                    onChange={(e) => updateRow(row.id, "cie", e.target.value)}
                    step="0.5"
                    placeholder="–"
                  />
                </div>
                <div className="grade-cell grade-see">
                  <span className="grade-mobile-label">SEE / 100</span>
                  <input
                    type="number"
                    aria-label={label + " exam"}
                    min="0"
                    max={100}
                    value={row.see}
                    onChange={(e) => updateRow(row.id, "see", e.target.value)}
                    step="0.5"
                    placeholder="–"
                  />
                </div>
                <div className="grade-cell grade-needed">
                  <span className="grade-mobile-label">Needed</span>
                  <b className={max !== null ? "warm" : "violet"}>
                    {max !== null ? "Max " + max : needed !== null ? needed : "–"}
                  </b>
                </div>
                <div className="grade-cell grade-total">
                  <span className="grade-mobile-label">Total</span>
                  <b>{total === null ? "–" : total}</b>
                </div>
                <button
                  type="button"
                  className="icon grade-remove"
                  aria-label={"Remove " + (row.name.trim() || "subject")}
                  title="Remove subject"
                  onClick={() => removeRow(row.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )
          })}
        </div>
      )}
      <div className="grade-actions">
        <button type="button" className="secondary" onClick={addRow}>
          <Plus size={16} />
          Add subject
        </button>
        {courses.length > 0 && customized && (
          <button type="button" className="link" onClick={resetRows}>
            <RotateCcw size={15} />
            Reset to semester
          </button>
        )}
      </div>
      {error && (
        <div className="notice" role="alert">
          {error}
        </div>
      )}
      <small>
        Needed is the raw written mark to reach 90. Max shows the highest possible total if 90 is
        out of reach. No rounding applied.
      </small>
      <button type="submit" disabled={!rows.length} className="primary">
        Save marks
      </button>
    </form>
  )
}

export function Budget({
  d,
  c,
  exams,
  tasks,
}: {
  d: string
  c: Config
  exams: Exam[]
  tasks: Task[]
}) {
  const campus = attendance(c, exams, d).reduce((a, t) => a + minutes(t.end) - minutes(t.time), 0),
    ind = tasks.reduce((a, x) => a + x.min, 0)
  const [idle, set] = useState(Math.min(60, Math.floor(campus / 8)))
  const [personal, life] = useState(4)
  const time = (sum: number) => duration(sum)
  const spare = 24 * 60 - 480 - personal * 60 - campus - ind
  return (
    <div className="budget">
      <p className="helper">
        For {md(d)}, with 8 hours reserved for sleep. Adjust meals outside campus, travel and
        personal time below.
      </p>
      <label>
        Personal time · {personal} hours
        <input
          type="range"
          min={1}
          max={10}
          step="0.5"
          value={personal}
          onChange={(e) => life(+e.target.value)}
        />
      </label>
      {campus > 0 && (
        <label>
          Lunch and gaps on campus · {idle} minutes
          <input
            type="range"
            min="0"
            max={campus}
            value={idle}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
      )}
      <div className="breakdown">
        {[
          ["Campus commitment", campus],
          ["Independent tasks", ind],
          ["Active study & assessment", campus - idle + ind],
          [spare >= 0 ? "Unallocated time" : "Overbooked by", Math.abs(spare)],
        ].map(([x, m], i) => (
          <p key={x} className={i === 3 && spare < 0 ? "warm" : ""}>
            <span>{x}</span>
            <b>{time(+m)}</b>
          </p>
        ))}
      </div>
      <h3>20 hours, on paper</h3>
      <p className="helper">
        A theoretical daily budget includes college. It leaves only 4 hours for everything else.
        Keep this comparison separate from your timetable.
      </p>
      <div className="breakdown">
        {["Study leave", "Written SEE", "Lab exam", "Regular classes"].map((label, i) => {
          const ex = exams.find((e) => e.type === (i === 1 ? "Written" : "Lab") && e.day >= d)
          const m = i === 0 ? 0 : i === 3 ? 480 : ex ? minutes(ex.end) - minutes(ex.report) : null
          return (
            <p key={label}>
              <span>{label}</span>
              <b>
                {m === null
                  ? "Add exam dates"
                  : duration(m) + " in · " + duration(Math.max(0, 1200 - m)) + " outside"}
              </b>
            </p>
          )
        })}
      </div>
      <p className="helper">
        Written and lab examples use your next entry of each type. Four days of 5 focused hours give
        20 hours of study with room to recover.
      </p>
    </div>
  )
}
const passages = [
  "When you learn a new idea, start with one small example. Close the book and write down every step you can remember. Check your answer, find the first mistake and try again tomorrow. The goal is to solve a fresh problem on your own.",
  "A tree can help us organise a collection of values. Each branch leads to a smaller problem. Before writing a program, draw the tree on paper and decide which node to visit first. Compare the result with the order produced by your code.",
  "A good experiment starts with a clear question. Keep a small set of examples aside for the final test. Choose your model using the remaining data and record each decision. When the test is over, spend time understanding the errors.",
]
export function Typing({ onResult }: { onResult: (v: string) => void }) {
  const [index, select] = useState(0),
    [text, set] = useState(""),
    [result, show] = useState("")
  const start = useRef(0),
    passage = passages[index]
  function change(s: string) {
    if (result) return
    if (!start.current) start.current = Date.now()
    set(s)
    if (s.length === passage.length) {
      const correct = Array.from(s).filter((v, i) => v === passage[i]).length
      const score =
        Math.round((correct * 12000) / Math.max(1000, Date.now() - start.current)) +
        " WPM · " +
        Math.round((correct * 100) / s.length) +
        "% accuracy"
      show(score)
      onResult(score)
    }
  }
  return (
    <div className="typing">
      <p className="helper">
        The timer starts with your first keystroke and stops at the last character. Aim for 97%
        accuracy before increasing speed.
      </p>
      <p className="passage">
        {Array.from(passage).map((c, i) => (
          <span
            key={i}
            className={
              text[i] === undefined
                ? i === text.length
                  ? "cursor"
                  : ""
                : text[i] === c
                  ? "correct"
                  : "incorrect"
            }
          >
            {c}
          </span>
        ))}
      </p>
      <textarea
        value={text}
        aria-label="Type the passage"
        placeholder="Type here…"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        autoCorrect="off"
        onPaste={(e) => e.preventDefault()}
        maxLength={passage.length}
        disabled={!!result}
        onChange={(e) => change(e.target.value)}
      />
      <p>
        {text.length} / {passage.length} characters
      </p>
      {result && <h3>{result}</h3>}
      <button
        className="secondary"
        onClick={() => {
          set("")
          show("")
          select((index + 1) % passages.length)
          start.current = 0
        }}
      >
        <RotateCcw size={16} />
        New passage
      </button>
    </div>
  )
}

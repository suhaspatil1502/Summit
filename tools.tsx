import { useState, useRef, useEffect, type ReactNode } from "react"
import { X, RotateCcw, Plus, Minus, Trash2 } from "lucide-react"
import { type Subject } from "./content"
import {
  gradeRows,
  resetGradeRows,
  gradeStats,
  type GradeRow,
  type GradeRecord,
  normalizeBudgetPrefs,
  scenarioCampusMinutes,
  durationBetween,
  computeTimeBudget,
  comparisonCapMinutes,
  type BudgetPrefs,
  type DayScenario,
  type CapMode,
} from "./custom"
import {
  type Exam,
  type Config,
  type Task,
  type DB,
  uid,
  attendance,
  minutes,
  toTime,
  clock,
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

const scenarioLabels: [Exclude<DayScenario, "custom">, string][] = [
  ["schedule", "Schedule"],
  ["leave", "Study leave"],
  ["written", "Written SEE"],
  ["lab", "Lab exam"],
  ["classes", "Classes"],
]
const capLabels: [CapMode, string][] = [
  ["mine", "My window"],
  ["12h", "12h"],
  ["16h", "16h"],
  ["20h", "20h paper"],
]
const compareRows: [Exclude<DayScenario, "custom" | "schedule">, string][] = [
  ["leave", "Study leave"],
  ["written", "Written SEE"],
  ["lab", "Lab exam"],
  ["classes", "Regular classes"],
]

export function Budget({
  d,
  c,
  exams,
  tasks,
  tasksFor,
  saved,
  onSave,
}: {
  d: string
  c: Config
  exams: Exam[]
  tasks: Task[]
  tasksFor?: (day: string) => Task[]
  saved?: unknown
  onSave?: (prefs: BudgetPrefs) => void
}) {
  const initialPrefs = normalizeBudgetPrefs(saved)
  const initialSched = attendance(c, exams, d)
  const initialCampus = initialSched.reduce((a, t) => a + minutes(t.end) - minutes(t.time), 0)
  const initialInd = tasks.reduce((a, x) => a + x.min, 0)
  const defaultIdle = (cm: number) => Math.min(60, Math.floor(cm / 8 / 5) * 5)

  const [day, setDay] = useState(d)
  const [scenario, setScenario] = useState<DayScenario>("schedule")
  const [sleepMin, setSleep] = useState(initialPrefs.sleepMin)
  const [personalMin, setPersonal] = useState(initialPrefs.personalMin)
  const [travelMin, setTravel] = useState(initialPrefs.travelMin)
  const [campusMin, setCampus] = useState(initialCampus)
  const [campusStart, setCampusStart] = useState(initialSched[0]?.time || "09:00")
  const [idleMin, setIdle] = useState(() => defaultIdle(initialCampus))
  const [studyMin, setStudy] = useState(initialInd)
  const [prefs, setPrefs] = useState<BudgetPrefs>(initialPrefs)
  const [notice, setNotice] = useState("")

  const dayTasksList = tasksFor ? tasksFor(day) : tasks
  const schedItems = attendance(c, exams, day)
  const ind = dayTasksList.reduce((a, x) => a + x.min, 0)
  const campusEnd = toTime(Math.min(1439, minutes(campusStart) + campusMin))

  const stats = computeTimeBudget({
    sleepMin,
    personalMin,
    travelMin,
    campusMin,
    idleMin,
    studyMin,
    focusLen: c.times?.[0] || 25,
    breakLen: c.times?.[1] ?? 5,
  })
  const cap = comparisonCapMinutes(prefs.capMode, stats.availableWindow)

  function applyScenario(next: Exclude<DayScenario, "custom">, targetDay = day) {
    const items = attendance(c, exams, targetDay)
    const res = scenarioCampusMinutes(next, items, exams, targetDay, prefs)
    setScenario(next)
    setCampus(res.campusMin)
    setCampusStart(res.start)
    setIdle(defaultIdle(res.campusMin))
    if (next === "schedule") {
      const nextTasks = tasksFor ? tasksFor(targetDay) : tasks
      setStudy(nextTasks.reduce((a, x) => a + x.min, 0))
    }
    setNotice("")
  }

  function changeDay(nextDay: string) {
    if (!nextDay) return
    const items = attendance(c, exams, nextDay)
    const cm = items.reduce((a, t) => a + minutes(t.end) - minutes(t.time), 0)
    const nextTasks = tasksFor ? tasksFor(nextDay) : tasks
    setDay(nextDay)
    setScenario("schedule")
    setCampus(cm)
    setCampusStart(items[0]?.time || "09:00")
    setIdle(defaultIdle(cm))
    setStudy(nextTasks.reduce((a, x) => a + x.min, 0))
    setNotice("")
  }

  function updateCampus(val: number) {
    const v = Math.max(0, Math.min(720, val))
    setCampus(v)
    setIdle((prev) => Math.min(prev, v))
    setNotice("")
    if (scenario === "classes" && v > 0) setPrefs((p) => ({ ...p, classMin: v }))
    else if (scenario === "written" && v > 0) setPrefs((p) => ({ ...p, writtenMin: v }))
    else if (scenario === "lab" && v > 0) setPrefs((p) => ({ ...p, labMin: v }))
    else if (scenario === "schedule" || scenario === "leave") setScenario("custom")
  }

  function handleStartChange(newStart: string) {
    if (!/^\d{2}:\d{2}$/.test(newStart)) return
    setCampusStart(newStart)
    const dur = durationBetween(newStart, campusEnd)
    if (dur !== null) updateCampus(dur)
    else setCampus((prev) => Math.min(prev, Math.max(0, 1439 - minutes(newStart))))
  }

  function handleEndChange(newEnd: string) {
    const dur = durationBetween(campusStart, newEnd)
    if (dur !== null) updateCampus(dur)
  }

  function resetDefaults() {
    const items = attendance(c, exams, d)
    const cm = items.reduce((a, t) => a + minutes(t.end) - minutes(t.time), 0)
    const fresh = normalizeBudgetPrefs(saved)
    setDay(d)
    setScenario("schedule")
    setSleep(fresh.sleepMin)
    setPersonal(fresh.personalMin)
    setTravel(fresh.travelMin)
    setCampus(cm)
    setCampusStart(items[0]?.time || "09:00")
    setIdle(defaultIdle(cm))
    setStudy(tasks.reduce((a, x) => a + x.min, 0))
    setPrefs(fresh)
    setNotice("Reset to saved defaults.")
  }

  function saveDefaults() {
    if (!onSave) return
    onSave({ ...prefs, sleepMin, personalMin, travelMin })
    setNotice("Timing defaults saved.")
  }

  function control({
    label,
    value,
    min,
    max,
    step = 15,
    disabled = false,
    onChange,
    extra,
  }: {
    label: string
    value: number
    min: number
    max: number
    step?: number
    disabled?: boolean
    onChange: (next: number) => void
    extra?: ReactNode
  }) {
    const setValue = (n: number) => {
      const clamped = Math.min(max, Math.max(min, n))
      onChange(clamped)
    }
    return (
      <div className={"budget-control" + (disabled ? " is-disabled" : "")}>
        <div className="budget-ctrl-head">
          <span>{label}</span>
          <div className="budget-stepper">
            <button
              type="button"
              className="step-btn"
              aria-label={"Decrease " + label}
              disabled={disabled || value <= min}
              onClick={() => setValue(value - step)}
            >
              <Minus size={13} />
            </button>
            <b>{duration(value)}</b>
            <button
              type="button"
              className="step-btn"
              aria-label={"Increase " + label}
              disabled={disabled || value >= max}
              onClick={() => setValue(value + step)}
            >
              <Plus size={13} />
            </button>
          </div>
        </div>
        <input
          type="range"
          aria-label={label}
          min={min}
          max={Math.max(min, max)}
          step={step}
          disabled={disabled}
          value={value}
          onChange={(e) => setValue(+e.target.value)}
        />
        {extra}
      </div>
    )
  }

  return (
    <div className="budget">
      <div className="budget-top">
        <div className="budget-date">
          <input
            type="date"
            aria-label="Budget date"
            value={day}
            onChange={(e) => changeDay(e.target.value)}
          />
          <span>{md(day)}</span>
          {day !== d && (
            <button type="button" className="link" onClick={() => changeDay(d)}>
              Reset date
            </button>
          )}
        </div>
        <div className="seg budget-modes" role="group" aria-label="Day scenario">
          {scenarioLabels.map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={scenario === key ? "chosen" : ""}
              aria-pressed={scenario === key}
              onClick={() => applyScenario(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="budget-visual">
        <div className="budget-visual-head">
          <span>
            24-hour breakdown · Awake <b>{duration(stats.awake)}</b>
          </span>
          <b className={stats.spare < 0 ? "warm" : "violet"}>
            {stats.spare >= 0 ? duration(stats.spare) + " free" : duration(-stats.spare) + " over"}
          </b>
        </div>
        <div className="budget-bar" aria-hidden="true">
          <span className="seg-sleep" style={{ width: stats.segments.sleep + "%" }} />
          <span className="seg-campus" style={{ width: stats.segments.campus + "%" }} />
          <span className="seg-study" style={{ width: stats.segments.study + "%" }} />
          <span className="seg-life" style={{ width: stats.segments.life + "%" }} />
          <span className="seg-free" style={{ width: stats.segments.free + "%" }} />
        </div>
        <div className="budget-legend">
          <span>
            <i className="seg-sleep" />
            Sleep {duration(sleepMin)}
          </span>
          <span>
            <i className="seg-campus" />
            Campus {duration(campusMin)}
          </span>
          <span>
            <i className="seg-study" />
            Study {duration(studyMin)}
          </span>
          <span>
            <i className="seg-life" />
            Personal & travel {duration(personalMin + travelMin)}
          </span>
          <span className={stats.spare < 0 ? "warm" : ""}>
            <i className={stats.spare < 0 ? "seg-over" : "seg-free"} />
            {stats.spare >= 0 ? "Free " + duration(stats.spare) : "Over " + duration(-stats.spare)}
          </span>
        </div>
      </div>

      <div className="budget-grid">
        {control({
          label: "Sleep",
          value: sleepMin,
          min: 240,
          max: 660,
          onChange: (v) => {
            setSleep(v)
            setNotice("")
          },
        })}
        {control({
          label: "Personal & meals",
          value: personalMin,
          min: 30,
          max: 600,
          onChange: (v) => {
            setPersonal(v)
            setNotice("")
          },
        })}
        {control({
          label: "Travel & commute",
          value: travelMin,
          min: 0,
          max: 300,
          onChange: (v) => {
            setTravel(v)
            setNotice("")
          },
        })}
        {control({
          label: "Independent study",
          value: studyMin,
          min: 0,
          max: 840,
          onChange: (v) => {
            setStudy(v)
            setNotice("")
          },
          extra: (
            <div className="budget-sub">
              <span>
                Planned: {duration(ind)}
                {studyMin !== ind && (
                  <>
                    {" · "}
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setStudy(ind)
                        setNotice("")
                      }}
                    >
                      Use planned
                    </button>
                  </>
                )}
              </span>
              <span>
                {stats.focusBlocks} × {stats.focusLen}m focus
              </span>
            </div>
          ),
        })}
        {control({
          label: "Campus commitment",
          value: campusMin,
          min: 0,
          max: 720,
          onChange: updateCampus,
          extra:
            campusMin > 0 ? (
              <div className="budget-times">
                <label>
                  Start
                  <input
                    type="time"
                    aria-label="Campus start time"
                    value={campusStart}
                    onChange={(e) => handleStartChange(e.target.value)}
                  />
                </label>
                <label>
                  End
                  <input
                    type="time"
                    aria-label="Campus end time"
                    value={campusEnd}
                    onChange={(e) => handleEndChange(e.target.value)}
                  />
                </label>
              </div>
            ) : (
              <small>No campus block selected</small>
            ),
        })}
        {control({
          label: "Lunch & gaps on campus",
          value: Math.min(idleMin, campusMin),
          min: 0,
          max: Math.min(300, campusMin),
          disabled: campusMin === 0,
          onChange: (v) => {
            setIdle(v)
            setNotice("")
          },
          extra:
            campusMin === 0 ? (
              <small>Add campus hours to adjust breaks</small>
            ) : (
              <small>Subtracted from active campus time</small>
            ),
        })}
      </div>

      <div className="breakdown">
        <p>
          <span>Campus commitment</span>
          <b>
            {duration(campusMin)}
            {campusMin > 0 ? " · " + clock(campusStart) + " – " + clock(campusEnd) : ""}
          </b>
        </p>
        <p>
          <span>Independent tasks</span>
          <b>{duration(studyMin)}</b>
        </p>
        <p>
          <span>Active study & assessment</span>
          <b>{duration(stats.activeStudy)}</b>
        </p>
        <p>
          <span>Sleep, travel & personal</span>
          <b>{duration(sleepMin + travelMin + personalMin)}</b>
        </p>
        <p className={stats.spare < 0 ? "warm" : ""}>
          <span>{stats.spare >= 0 ? "Unallocated time" : "Overbooked by"}</span>
          <b>
            {duration(Math.abs(stats.spare))}
            {stats.spareBlocks > 0
              ? " · fits " + stats.spareBlocks + " × " + stats.focusLen + "m focus"
              : ""}
          </b>
        </p>
      </div>

      <div className="budget-compare-head">
        <h3>Compare day types</h3>
        <div className="seg budget-caps" role="group" aria-label="Comparison cap">
          {capLabels.map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={prefs.capMode === key ? "chosen" : ""}
              aria-pressed={prefs.capMode === key}
              onClick={() => {
                setPrefs((p) => ({ ...p, capMode: key }))
                setNotice("")
              }}
            >
              {key === "mine" ? label + " (" + duration(stats.availableWindow) + ")" : label}
            </button>
          ))}
        </div>
      </div>
      <p className="helper">
        {prefs.capMode === "mine"
          ? "Comparing against your available window after sleep, personal time and travel."
          : "Comparing against a theoretical " +
            duration(cap) +
            " cap (leaves " +
            duration(Math.max(0, 1440 - cap)) +
            " for everything else)."}{" "}
        Tap a row to load its campus timing above.
      </p>
      <div className="breakdown budget-compare">
        {compareRows.map(([key, label]) => {
          const info = scenarioCampusMinutes(key, schedItems, exams, day, prefs)
          return (
            <button
              type="button"
              key={key}
              className={"budget-row-btn" + (scenario === key ? " active" : "")}
              onClick={() => applyScenario(key)}
            >
              <span>
                {label}
                {info.estimated ? " (est.)" : ""}
              </span>
              <b>
                {duration(info.campusMin)} in · {duration(Math.max(0, cap - info.campusMin))}{" "}
                outside
              </b>
            </button>
          )
        })}
      </div>
      <p className="helper">
        Written and lab examples use your next entry of each type, or your editable estimate until
        dates are added.
      </p>

      <div className="budget-actions">
        <button type="button" className="secondary" onClick={resetDefaults}>
          <RotateCcw size={15} />
          Reset
        </button>
        <small className="budget-saved" role="status">
          {notice}
        </small>
        {onSave && (
          <button type="button" className="primary" onClick={saveDefaults}>
            Save defaults
          </button>
        )}
      </div>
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

import React, { useState, useEffect, useRef, type CSSProperties } from "react"
import {
  LayoutDashboard,
  SlidersHorizontal,
  ArrowUp,
  ArrowRight,
  CalendarDays,
  BookOpen,
  Map,
  ChartNoAxesColumn,
  Settings,
  Flame,
  Sun,
  GraduationCap,
  ChevronDown,
  Clock3,
  Check,
  Plus,
  X,
  Play,
  Ellipsis,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  BookOpenCheck,
  Maximize2,
  Timer,
  Bookmark,
  FileText,
  FlaskConical,
  Target,
  Landmark,
  BrainCircuit,
  LibraryBig,
  ShieldCheck,
  Keyboard,
  Bot,
  Sigma,
  CodeXml,
  Cpu,
  Monitor,
  Network,
  GitBranch,
  NotebookTabs,
  Trash2,
  Pencil,
  RotateCcw,
  AlarmClock,
  CheckCircle2,
  Download,
  Pause,
  CalendarCheck,
  Sunrise,
  Sunset,
  Moon,
  NotebookPen,
  BookMarked,
  Calculator,
  ChartColumn,
  Mountain,
  ClipboardCheck,
  ListChecks,
  Info,
  CalendarClock,
  Hourglass,
  HardDrive,
  UserRound,
  History as HistoryIcon,
  LogOut,
  LockKeyhole,
  LogIn,
  PlusCircle,
} from "lucide-react"
import { bank, phases, paths, palette, type Subject } from "./content"
import {
  type Task,
  type Exam,
  type Session,
  type Mistake,
  type Config,
  type DB,
  dayKey,
  move,
  delta,
  dow,
  md,
  dateLabel,
  duration,
  minutes,
  toTime,
  clock,
  uid,
  initial,
  extract,
  allExams,
  getSubjects,
  phaseFor,
  dayTasks,
  attendance,
  conflict,
  isOverlap,
  streakCount,
} from "./model"
import { type Profile } from "./vault"
import { type Installer } from "./Install"
import { History } from "./History"
import { latest } from "./recordList"
import {
  allTerms,
  termName,
  termId,
  courseIds,
  everyGoal,
  selectedGoals,
  planWeeks,
  asList,
  topicEdits,
  originalNote,
} from "./custom"
import { useRecords } from "./store"
import { TimerPanel, useTimer } from "./Timer"
import { Grades, Typing, Budget, Dialog } from "./tools"

const glyphs: Record<string, typeof Sigma> = {
  Sigma,
  CodeXml,
  Cpu,
  Monitor,
  Network,
  GitBranch,
  NotebookTabs,
  Bookmark,
  GraduationCap,
  BrainCircuit,
  LibraryBig,
  ShieldCheck,
  Keyboard,
  Bot,
  Landmark,
}
const pages = ["Today", "Planner", "Subjects", "Roadmap", "Progress"]
const navIcons = [LayoutDashboard, CalendarDays, BookOpen, Map, ChartNoAxesColumn]
const getForm = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>
}
const colored = (sub: Subject) => ({ "--sub": sub?.color || "#b498ff" }) as CSSProperties
const sorted = (ts: Task[]) =>
  ts.slice().sort((a, b) => (a.time || "99").localeCompare(b.time || "99"))
function Logo({ sub }: { sub: Subject }) {
  const Glyph = glyphs[sub?.icon] || Bookmark
  return (
    <span className="subject-icon" style={colored(sub)}>
      <Glyph size={22} strokeWidth={1.85} />
    </span>
  )
}
function Bar({ value }: { value: number }) {
  return (
    <div className="track">
      <span style={{ width: Math.min(100, value) + "%" }} />
    </div>
  )
}
const tabTitle = ["Plan your week", "Your subjects", "Your roadmap", "Your progress"]
const colorName = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1)
type Open = { kind: string; [key: string]: any }
export default function Summit({
  initialTime,
  profile,
  exit,
  installer,
}: {
  initialTime: number
  profile: Profile | null
  exit: () => void
  installer: Installer
}) {
  const [stamp, setStamp] = useState(initialTime)
  const today = dayKey(stamp),
    hour = new Date(stamp + 198e5).getUTCHours()
  const [active, page] = useState(() =>
      Math.max(0, pages.map((v) => v.toLowerCase()).indexOf(location.hash.slice(1))),
    ),
    [planDay, setDate] = useState(today),
    [popup, modal] = useState<Open | null>(null)
  const [toast, msg] = useState(""),
    [warning, warn] = useState(""),
    [area, setArea] = useState(""),
    [period, setPeriod] = useState(0)
  const timeout = useRef<any>(null)
  const { db, patch, status, backup, flush, error: storageError } = useRecords(today, profile)
  const guest = !profile
  const typing = latest(db, "typing")
  const leave = async () => {
    if (guest && !confirm("Leave guest mode? This temporary session and its work will be lost."))
      return
    if (!(await flush()) && !confirm("Some changes couldn’t be saved. Leave without saving them?"))
      return
    exit()
  }
  const cfg: Config = {
    ...initial(today),
    ...db.config,
    first: db.first || today,
    classLabel: termName(db, termId(db, 3)),
  }
  const subs = getSubjects(db),
    exams = allExams(db),
    upcoming = exams.filter((e) => e.day >= today)
  const phase = (d: string) => phaseFor(cfg, exams, d)
  const terms = allTerms(db)
  const currentTerm = termId(db, phase(today))
  const selectedTerm =
    terms.find((t) => t.id === area) || terms.find((t) => t.id === currentTerm) || terms[0]
  const currentCourses = courseIds(db, currentTerm, subs)
  const goals = everyGoal(db)
  const milestones = planWeeks(db)
  const startOfPlan = db.roadmapStart || cfg.semester
  const phaseNames = phases.map((p, i) => (i === 3 ? "Regular classes" : p))
  const changesForPlan = (edits: DB) => {
    if (!db["day:" + today]) return edits
    const keep = tasks.filter((t) => t.done || t.manual)
    const next = { ...db, ...edits, ["day:" + today]: null }
    const gen = dayTasks(next, cfg, exams, today, getSubjects(next))
    return {
      ...edits,
      ["day:" + today]: [
        ...keep,
        ...gen.filter(
          (t) =>
            !keep.some((v) => v.id === t.id) && !conflict(t, keep, attendance(cfg, exams, today)),
        ),
      ],
    }
  }
  const list = (d: string) => dayTasks(db, cfg, exams, d, subs)
  const tasks = list(today)
  const sessions = extract<Session>(db, "log"),
    mistakes = extract<Mistake>(db, "error").sort((a, b) => b.day.localeCompare(a.day))
  const due = guest
    ? []
    : mistakes.filter((v) => v.level < 2 && delta(today, v.day) >= (v.level === 0 ? 2 : 7))
  const focus = (d: string) =>
    sessions.filter((v) => v.day === d).reduce((a, b) => a + b.seconds, 0)
  const total = (ts: Task[]) => ts.reduce((n, t) => n + t.min, 0)
  const count = (ts: Task[]) => ts.filter((t) => t.done).length
  const streak = streakCount(db, today)
  const notify = (s: string) => {
    msg(s)
    clearTimeout(timeout.current)
    timeout.current = setTimeout(() => msg(""), 3500)
  }
  const open = (kind: string, props: DB = {}) => {
    warn("")
    modal({ kind, ...props })
  }
  const close = () => {
    warn("")
    modal(null)
  }
  const ctl = useTimer(
    db.timer,
    (timer) => patch({ timer }),
    cfg.times,
    (log) => patch({ ["log:" + log.id]: log }),
    notify,
  )
  const { timer } = ctl
  useEffect(() => {
    const fromHash = () => {
      const i = pages.map((v) => v.toLowerCase()).indexOf(location.hash.slice(1))
      page(Math.max(0, i))
      close()
      window.scrollTo(0, 0)
    }
    window.scrollTo(0, 0)
    window.addEventListener("hashchange", fromHash)
    const tick = setInterval(() => setStamp(Date.now()), 30000)
    setStamp(Date.now())
    return () => {
      clearInterval(tick)
      window.removeEventListener("hashchange", fromHash)
    }
  }, [])
  useEffect(() => {
    document.title = (timer.end ? ctl.text + " · " : "") + pages[active] + " · Summit"
  }, [active, ctl.text, !!timer.end])
  const navigate = (i: number) => {
    if (i === 1) setDate(today)
    page(i)
    if (window.location.hash !== "#" + pages[i].toLowerCase())
      history.pushState(null, "", "#" + pages[i].toLowerCase())
    close()
    window.scrollTo(0, 0)
  }
  const start = (task: Task) => {
    if (ctl.active && timer.task?.id === task.id && timer.end && timer.mode === 0) {
      ctl.toggle(task)
      return
    }
    ctl.run(task)
    if (active !== 0 || window.innerWidth <= 820 || window.scrollY > 570 || !!popup) open("timer")
    else close()
  }
  const setDay = (day: string, items: Task[]) => patch({ ["day:" + day]: items })
  const toggleTask = (task: Task, day: string) => {
    if (!task.done && day > today) {
      notify("You can complete this task on its scheduled day.")
      return
    }
    if (!task.done && timer.task?.id === task.id && ctl.active) ctl.finish()
    setDay(
      day,
      list(day).map((v) => (v.id === task.id ? { ...v, done: !v.done } : v)),
    )
  }
  const editTask = (t?: Task, d = today, extra: DB = {}) => open("task", { t, d, ...extra })
  const showDetails = (t: Task, d = today) => open("detail", { t, d })
  const mark = (id: string) => patch({ ["mark:" + id]: db["mark:" + id] ? null : today })
  const score = (k: string, topics: string[]) =>
    topics.filter((_, i) => db["mark:" + k + "-" + i]).length
  const subOptions = (custom = true, selected = "") =>
    Object.entries(subs)
      .filter(
        ([id, s]) =>
          id === selected ||
          (bank[id] || s.custom
            ? currentCourses.includes(id) || s.custom
            : id === "sem4" || (custom && (!goals[id] || !db.hiddenGoals?.includes(id)))),
      )
      .sort(([a], [b]) => Number(currentCourses.includes(b)) - Number(currentCourses.includes(a)))
      .map(([k, s]) => (
        <option key={k} value={k}>
          {s.name}
          {s.custom ? " · " + termName(db, s.term || "4") : ""}
        </option>
      ))
  const examBtn = (
    <button className="secondary" onClick={() => open("exam")}>
      <CalendarPlus size={17} />
      Add exam
    </button>
  )
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  const DayIcon = hour < 12 ? Sunrise : hour < 17 ? Sun : hour < 20 ? Sunset : Moon
  const smallPhase = (d: string) => (
    <button className="phase" onClick={() => open("phase")}>
      <GraduationCap size={17} />
      {termName(db, termId(db, phase(d)))} <i /> {phaseNames[phase(d)]} <ChevronDown size={15} />
    </button>
  )
  const intro = (text: string, action?: React.ReactNode) => (
    <div className="intro">
      <div>
        <h1>{tabTitle[active - 1]}</h1>
        <p>{text}</p>
      </div>
      {action}
    </div>
  )
  function plan(d: string) {
    const ts = sorted(list(d)),
      done = count(ts),
      planned = total(ts),
      same = d === today,
      att = attendance(cfg, exams, d)
    return (
      <section className="panel plan">
        <div className="panel-top">
          <h2>
            {same
              ? "Today’s plan"
              : dateLabel(d, { weekday: "long", day: "numeric", month: "short" })}
          </h2>
          <button onClick={() => editTask(undefined, d)} className="add">
            <Plus size={17} />
            Add task
          </button>
        </div>
        <div className="plan-meta">
          <span>
            <b>
              {done} of {ts.length}
            </b>{" "}
            completed
          </span>
          <span>
            <Clock3 size={15} />
            {duration(planned)} planned
          </span>
        </div>
        <Bar value={(100 * done) / (ts.length || 1)} />
        {att.map((a) => (
          <div key={a.time} className="campus">
            <CalendarClock size={20} />
            <b>{a.title}</b>
            <span>
              {clock(a.time)} – {clock(a.end)}
            </span>
          </div>
        ))}
        <div className="tasks">
          {ts.map((t) => {
            const s = subs[t.sub] || subs.other,
              playing = timer.end > 0 && timer.task?.id === t.id && timer.mode === 0,
              over = conflict(t, ts, att)
            return (
              <div
                className={"task" + (t.done ? " complete" : "") + (playing ? " playing" : "")}
                style={colored(s)}
                key={t.id}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={!!t.done}
                  aria-label={(t.done ? "Reopen " : "Complete ") + t.title}
                  className="check"
                  onClick={() => toggleTask(t, d)}
                >
                  {t.done && <Check size={15} strokeWidth={3} />}
                </button>
                <button className="open-task" onClick={() => showDetails(t, d)}>
                  <Logo sub={s} />
                  <span className="task-info">
                    <b>{t.title}</b>
                    <span className="meta">
                      <em>{s.name}</em>
                      <i />
                      {t.min} min{over && <small className="warn">Conflict</small>}
                    </span>
                  </span>
                </button>
                {active === 1 && t.time && <span className="time-label">{clock(t.time)}</span>}
                {d === today && !t.done && (
                  <button
                    className={"run" + (playing ? " live" : "")}
                    title={playing ? "Pause focus" : "Start focus on this task"}
                    aria-label={(playing ? "Pause " : "Focus on ") + t.title}
                    onClick={() => start(t)}
                  >
                    {playing ? (
                      <Pause size={14} fill="currentColor" />
                    ) : (
                      <Play size={14} fill="currentColor" />
                    )}
                  </button>
                )}
                <button
                  className="icon more"
                  aria-label={"Edit " + t.title}
                  onClick={() => editTask(t, d)}
                >
                  <Ellipsis size={20} />
                </button>
              </div>
            )
          })}
          {!ts.length && (
            <div className="empty">
              Your plan is clear. Add a task or restore the suggested sessions.
            </div>
          )}
        </div>
        {active === 1 && (
          <div className="row-end">
            <button className="link" onClick={() => open("restore", { d })}>
              <RotateCcw size={15} />
              Refresh suggestions
            </button>
          </div>
        )}
      </section>
    )
  }
  function upcomingCard() {
    return (
      <section className="panel upcoming">
        <div className="panel-top">
          <h2>
            <CalendarDays size={20} className="violet" />
            Upcoming exams
          </h2>
          <button className="icon" aria-label="Add exam" onClick={() => open("exam")}>
            <Plus size={21} />
          </button>
        </div>
        {!upcoming.length && (
          <div className="empty-exam">
            <p>Add your written SEE and lab dates to plan around them.</p>
            {examBtn}
          </div>
        )}
        {upcoming.slice(0, active === 1 ? undefined : 3).map((e) => (
          <button key={e.id} className="entry" onClick={() => open("exam", { e })}>
            <span className="date-tag">
              {dateLabel(e.day, { month: "short" })}
              <b>{Number(e.day.slice(-2))}</b>
            </span>
            <span className="grow">
              <b>{e.title}</b>
              <small>
                {e.type} · Report by {clock(e.report)}
              </small>
            </span>
            <Pencil size={16} />
          </button>
        ))}
        {!guest && active === 1 && exams.some((e) => e.day < today) && (
          <details>
            <summary>Past exams</summary>
            {exams
              .filter((e) => e.day < today)
              .map((e) => (
                <button className="entry" key={e.id} onClick={() => open("exam", { e })}>
                  {e.title} · {md(e.day)}
                </button>
              ))}
          </details>
        )}
      </section>
    )
  }
  const TimerBlock = (big: boolean) => (
    <TimerPanel tasks={tasks} ctl={ctl} large={big} expand={() => open("timer")} />
  )
  function home() {
    const elapsed = focus(today)
    return (
      <>
        <section className="hero">
          <div className="eyebrow">
            <DayIcon strokeWidth={2.1} size={19} />
            {dateLabel(today)}
          </div>
          <h1>
            {greeting}
            <span>.</span>
          </h1>
          {smallPhase(today)}
          <div className="hero-stats">
            <span>
              <CheckCircle2 size={17} />
              <b>
                {count(tasks)}/{tasks.length}
              </b>{" "}
              tasks done
            </span>
            <span>
              <Timer size={18} />
              <b>{elapsed && elapsed < 60 ? elapsed + "s" : duration(elapsed / 60)}</b> focused
            </span>
          </div>
        </section>
        <div className="split dashboard">
          <div className="stack">
            {plan(today)}
            <section className="panel">
              <div className="panel-top">
                <h2>
                  <NotebookPen size={20} className="violet" />
                  Review queue
                </h2>
                <button className="link" onClick={() => open("mistake")}>
                  <Plus size={16} />
                  Log mistake
                </button>
              </div>
              {due.length ? (
                due.map(renderError)
              ) : (
                <p className="helper">
                  {guest
                    ? "Sign in to keep mistakes for review after this session."
                    : "No reviews due today. Revisit mistakes after 2 days and again after 7 days."}
                </p>
              )}
            </section>
          </div>
          <div className="stack">
            {TimerBlock(false)}
            {upcomingCard()}
          </div>
        </div>
      </>
    )
  }
  function planner() {
    const start = move(planDay, -((dow(planDay) + 6) % 7))
    const att = attendance(cfg, exams, planDay).reduce(
      (v, a) => v + minutes(a.end) - minutes(a.time),
      0,
    )
    const self = total(list(planDay))
    return (
      <>
        {intro("Choose a day to edit your sessions and exam timings.", smallPhase(planDay))}
        <section className="panel week">
          <div className="panel-top">
            <h2>{dateLabel(planDay, { month: "long", year: "numeric" })}</h2>
            <div className="inline">
              <button className="secondary" onClick={() => setDate(today)}>
                Today
              </button>
              <button
                className="icon"
                aria-label="Previous week"
                onClick={() => setDate(move(planDay, -7))}
              >
                <ChevronLeft size={21} />
              </button>
              <button
                className="icon"
                aria-label="Next week"
                onClick={() => setDate(move(planDay, 7))}
              >
                <ChevronRight size={21} />
              </button>
              <label className="icon pickdate">
                <CalendarDays size={19} />
                <input
                  aria-label="Jump to date"
                  type="date"
                  value={planDay}
                  onChange={(e) => {
                    if (e.target.value) setDate(e.target.value)
                  }}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker()
                    } catch {}
                  }}
                />
              </label>
            </div>
          </div>
          <div className="days">
            {Array.from({ length: 7 }, (_, i) => {
              const d = move(start, i)
              return (
                <button
                  key={d}
                  onClick={() => setDate(d)}
                  className={(d === planDay ? "chosen" : "") + (d === today ? " now" : "")}
                >
                  <small>{dateLabel(d, { weekday: "short" })}</small>
                  <b>{Number(d.slice(-2))}</b>
                  <span className={exams.some((e) => e.day === d) ? "has-exam" : ""}>
                    {exams.some((e) => e.day === d) ? "Exam" : duration(total(list(d)))}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
        <div className="split">
          <div className="stack">{plan(planDay)}</div>
          <div className="stack">
            {upcomingCard()}
            <section className="panel">
              <h2>Day breakdown</h2>
              <div className="breakdown">
                {[
                  ["College / exams", att],
                  ["Independent work", self],
                  ["Total scheduled", att + self],
                ].map(([s, m]) => (
                  <p key={s}>
                    <span>{s}</span>
                    <b>{duration(+m)}</b>
                  </p>
                ))}
              </div>
              <p className="helper">
                {phase(planDay) === 0
                  ? "Study leave has no regular college hours."
                  : phase(planDay) === 3
                    ? "Full teaching days reserve 9 am to 5 pm."
                    : "Enter exam dates and reporting times to count campus hours."}{" "}
                Task times are editable suggestions in IST.
              </p>
              <button className="link" onClick={() => open("budget", { d: planDay })}>
                <Calculator size={16} />
                Compare time budgets
              </button>
            </section>
            <section className="panel">
              <h2>Between exams</h2>
              <p className="helper">
                Back-to-back papers? Switch to one timed answer and your two biggest mistakes. With
                a day free, mark a whole paper. With two days, retry the weak questions from memory
                on day two.
              </p>
            </section>
          </div>
        </div>
      </>
    )
  }
  function topicBtn(k: string, t: string, i: number, goal = false) {
    const id = k + "-" + i,
      ok = !!db["mark:" + id]
    return (
      <div className="topic" key={id}>
        <button
          className={"check" + (ok ? " checked" : "")}
          role="checkbox"
          aria-checked={ok}
          aria-label={"Mark " + t}
          onClick={() => mark(id)}
        >
          {ok && <Check size={14} />}
        </button>
        <button
          className={"topic-name" + (ok ? " strike" : "")}
          onClick={() =>
            goal || !bank[k]
              ? editTask(undefined, today, { title: t, sub: k })
              : open("practice", { sub: k, i })
          }
        >
          {t}
        </button>
        <button
          className="icon"
          aria-label={"Schedule " + t}
          title="Add to plan"
          onClick={() =>
            editTask(undefined, today, { title: t, sub: k, drill: bank[k] ? id : undefined })
          }
        >
          <Plus size={17} />
        </button>
      </div>
    )
  }
  function subjectView() {
    const keys = courseIds(db, selectedTerm.id, subs)
    return (
      <>
        {intro(
          "Choose a semester and add your syllabus. Tap a topic to practise or schedule it.",
          <button className="primary" onClick={() => open("grades")}>
            <Calculator size={18} />
            Grade calculator
          </button>,
        )}
        <div className="term-controls">
          <div className="term-choice">
            <select
              value={selectedTerm.id}
              aria-label="Semester"
              onChange={(e) => setArea(e.target.value)}
            >
              {terms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.id === currentTerm ? " · Current" : ""}
                </option>
              ))}
            </select>
            <button
              className="icon"
              aria-label="Edit semester"
              title="Edit semester"
              onClick={() => open("term", { term: selectedTerm })}
            >
              <Pencil size={17} />
            </button>
          </div>
          <button className="secondary" onClick={() => open("term")}>
            <Plus size={16} />
            Add semester
          </button>
          <button className="primary" onClick={() => open("subject")}>
            <Plus size={16} />
            Add subject
          </button>
        </div>
        <div className="term-status">
          {selectedTerm.id === currentTerm ? (
            <span>
              <CheckCircle2 size={16} />
              Used in the planner
            </span>
          ) : (
            <button
              className="link"
              onClick={() => {
                patch(changesForPlan({ activeTerm: selectedTerm.id }))
                notify("Planner updated to " + selectedTerm.name)
              }}
            >
              Use this semester in planner <ArrowRight size={15} />
            </button>
          )}
          <small>
            {keys.length} {keys.length === 1 ? "subject" : "subjects"} ·{" "}
            {keys.reduce((n, k) => n + subs[k].topics.length, 0)} topics
          </small>
        </div>
        <div className="twocol">
          {keys.map((k) => {
            const s = subs[k],
              sc = score(k, s.topics)
            return (
              <section key={k} style={colored(s)} className="panel syllabus">
                <div className="panel-top">
                  <h2>
                    <Logo sub={s} />
                    {s.name}
                  </h2>
                  {s.custom ? (
                    <button
                      className="icon"
                      onClick={() => open("subject", { k })}
                      aria-label={"Edit " + s.name}
                    >
                      <Pencil size={17} />
                    </button>
                  ) : (
                    <span className="pill">
                      {sc}/{s.topics.length}
                    </span>
                  )}
                </div>
                <Bar value={(100 * sc) / (s.topics.length || 1)} />
                {s.topics.map((t, i) => topicBtn(k, t, i))}
                {s.lab && (
                  <button
                    className="link"
                    onClick={() =>
                      open("practice", { sub: k, i: s.topics.indexOf(s.lab!), lab: true })
                    }
                  >
                    <FlaskConical size={16} />
                    Practise a lab
                  </button>
                )}
                {s.custom && !s.topics.length && (
                  <button className="link" onClick={() => open("subject", { k })}>
                    Add topics
                  </button>
                )}
              </section>
            )
          })}
        </div>
        {!keys.length && (
          <section className="panel centered">
            <BookMarked className="violet" size={34} />
            <h2>Set up {selectedTerm.name}</h2>
            <p className="helper">Use your confirmed syllabus to add your subjects and topics.</p>
            <button className="primary" onClick={() => open("subject")}>
              Add first subject
            </button>
          </section>
        )}
        <p className="footnote">
          Practice sets are original examples. Confirm your assessed topics and experiments against
          your current syllabus and lab instructions.
        </p>
      </>
    )
  }
  function roadmap() {
    return (
      <>
        {intro(
          "Choose your goals and turn each week into a plan you can follow.",
          <div className="history-actions">
            <button className="secondary" onClick={() => open("budget", { d: today })}>
              <Hourglass size={17} />
              Time comparison
            </button>
            <button className="primary" onClick={() => open("customize")}>
              <SlidersHorizontal size={17} />
              Customise
            </button>
          </div>,
        )}
        <div className="panel phases">
          {phaseNames.map((p, i) => (
            <button
              key={p}
              className={phase(today) === i ? "current" : ""}
              onClick={() => open("phase")}
            >
              <span>{["Preparation", "Theory", "Practicals", "New term"][i]}</span>
              <b>{p}</b>
            </button>
          ))}
        </div>
        <div className="split map">
          <div className="stack">
            <section className="panel">
              <div className="panel-top">
                <h2>Long-term goals</h2>
                <button className="add" onClick={() => open("goal")}>
                  <Plus size={16} />
                  Add goal
                </button>
              </div>
              {!selectedGoals(db).length && (
                <p className="helper">Add a goal or choose which goals appear in Customise.</p>
              )}
              {selectedGoals(db).map(([k, p], index) => {
                const sc = score(k, p.tasks)
                return (
                  <details className="path" key={k} style={colored(subs[k])}>
                    <summary>
                      <Logo sub={subs[k]} />
                      <span className="grow">
                        <b>{p.title}</b>
                        <small>
                          {p.sub}
                          {p.target &&
                            " · Target " +
                              dateLabel(p.target, {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                        </small>
                      </span>
                      <span className="count">
                        {sc}/{p.tasks.length}
                      </span>
                      <ChevronDown size={17} />
                    </summary>
                    <div className="goal-tools">
                      <button className="link" onClick={() => open("goal", { k })}>
                        <Pencil size={15} />
                        Edit goal
                      </button>
                      {index > 0 && (
                        <button
                          className="link"
                          onClick={() => {
                            const order: string[] = db.goalOrder || Object.keys(goals)
                            patch(
                              changesForPlan({ goalOrder: [k, ...order.filter((x) => x !== k)] }),
                            )
                          }}
                        >
                          <ArrowUp size={15} />
                          Move to top
                        </button>
                      )}
                    </div>
                    {p.tasks.map((t, i) => topicBtn(k, t, i, true))}
                    <div className="links">
                      {p.links.map(([n, l]) => (
                        <a key={l} className="link" href={l} target="_blank" rel="noreferrer">
                          {n}
                        </a>
                      ))}
                      {k === "english" && (
                        <button className="link" onClick={() => open("typing")}>
                          Take a typing test
                        </button>
                      )}
                    </div>
                  </details>
                )
              })}
              <p className="helper">
                Years are targets. Check official dates, fees, eligibility and accepted papers
                before applying.
              </p>
            </section>
            <section className="panel">
              <div className="panel-top">
                <h2>Next steps</h2>
                <button
                  className="icon"
                  aria-label="Edit next steps"
                  onClick={() => open("customize")}
                >
                  <Pencil size={16} />
                </button>
              </div>
              <p className="helper custom-note">
                {db.nextSteps === undefined
                  ? originalNote
                  : db.nextSteps || "Add a note about what comes next."}
              </p>
            </section>
          </div>
          <div className="stack">
            <section className="panel">
              <div className="panel-top">
                <h2>{milestones.length ? milestones.length + "-week plan" : "Weekly plan"}</h2>
                <button className="add" onClick={() => open("week")}>
                  <Plus size={16} />
                  Add week
                </button>
              </div>
              <button className="link plan-begins" onClick={() => open("customize")}>
                <CalendarDays size={16} />
                {startOfPlan
                  ? "From " +
                    dateLabel(startOfPlan, { year: "numeric", month: "short", day: "numeric" })
                  : "Set a start date"}
              </button>
              {!milestones.length && (
                <p className="helper">Add a week to begin your own schedule.</p>
              )}
              {milestones.map((w, i) => (
                <div className="week-goal" key={w.id}>
                  <button
                    aria-label={"Complete week " + (i + 1)}
                    role="checkbox"
                    aria-checked={!!db["mark:" + w.id]}
                    className={"check" + (db["mark:" + w.id] ? " checked" : "")}
                    onClick={() => mark(w.id)}
                  >
                    {db["mark:" + w.id] && <Check size={14} />}
                  </button>
                  <div className="grow">
                    <small>
                      Week {i + 1}
                      {startOfPlan ? " · " + md(move(startOfPlan, 7 * i)) : ""}
                    </small>
                    <b>{w.title}</b>
                    <p>{w.detail}</p>
                  </div>
                  <button
                    className="icon"
                    aria-label={"Edit week " + (i + 1)}
                    onClick={() => open("week", { w, i })}
                  >
                    <Pencil size={16} />
                  </button>
                </div>
              ))}
            </section>
          </div>
        </div>
      </>
    )
  }
  function renderError(m: Mistake) {
    return (
      <div className="entry" key={m.id}>
        <div className="grow">
          <b>{m.note}</b>
          <small>
            {subs[m.sub]?.name} ·{" "}
            {m.level === 2 ? "Reviewed twice" : "Retry " + md(move(m.day, m.level ? 7 : 2))}
          </small>
        </div>
        <button className="secondary" onClick={() => open("mistake", { m })}>
          Review
        </button>
      </div>
    )
  }
  function progress() {
    if (guest)
      return (
        <>
          {intro(
            "Study tools are available throughout your guest session.",
            <button className="primary" onClick={() => open("session")}>
              <Plus size={17} />
              Log study time
            </button>,
          )}
          <div className="split">
            <section className="panel">
              <h2>
                <LockKeyhole size={19} className="violet" />
                Study history
              </h2>
              <p className="helper gate-guest-note">
                Sign in or create a profile to save, browse and delete your history. Guest work
                stays in this session only.
              </p>
              <button className="secondary" onClick={leave}>
                <LogIn size={17} />
                Go to sign in
              </button>
            </section>
            <section className="panel">
              <h2>Tools</h2>
              <button className="entry" onClick={() => open("grades")}>
                <Calculator size={18} />
                Grade calculator
              </button>
              <button className="entry" onClick={() => open("typing")}>
                <Keyboard size={18} />
                Typing test
              </button>
              <button className="entry" onClick={() => open("budget", { d: today })}>
                <Hourglass size={18} />
                Time comparison
              </button>
              <button className="entry" onClick={() => open("test")}>
                <Plus size={18} />
                Log score
              </button>
              <button className="entry" onClick={() => open("mistake")}>
                <NotebookPen size={18} />
                Log mistake
              </button>
            </section>
          </div>
        </>
      )

    const start = move(today, -6 + period * 7),
      days = Array.from({ length: 7 }, (_, i) => move(start, i))
    const totalSec = days.reduce((a, d) => a + focus(d), 0)
    const done = days.reduce((a, d) => a + count(list(d)), 0),
      max = Math.max(...days.map(focus), 1800)
    const logs = sessions
      .filter((l) => days.includes(l.day))
      .sort((a, b) => b.day.localeCompare(a.day))
    return (
      <>
        {intro(
          "Track focused minutes, finished tasks and the questions you want to revisit.",
          <div className="history-actions">
            <button className="secondary" onClick={() => open("history")}>
              <HistoryIcon size={17} />
              Study history
            </button>
            <button className="primary" onClick={() => open("session")}>
              <Plus size={17} />
              Log study time
            </button>
          </div>,
        )}
        <div className="split">
          <div className="stack">
            <div className="panel">
              <div className="panel-top">
                <h2>Focus by day</h2>
                <div className="inline">
                  <button
                    className="icon"
                    aria-label="Previous 7 days"
                    onClick={() => setPeriod((v) => v - 1)}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span>
                    {md(start)} – {md(days[6])}
                  </span>
                  <button
                    className="icon"
                    disabled={!period}
                    aria-label="Next 7 days"
                    onClick={() => setPeriod((v) => v + 1)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
              <div className="metrics">
                <div>
                  <b>{duration(totalSec / 60)}</b>Focus time
                </div>
                <div>
                  <b>{done}</b>Tasks done
                </div>
                <div>
                  <b>{streak}</b>Current streak
                </div>
              </div>
              <div className="chart">
                {days.map((d) => (
                  <div key={d}>
                    <small>{duration(focus(d) / 60)}</small>
                    <div>
                      <span style={{ height: (100 * focus(d)) / max + "%" }} />
                    </div>
                    <span>{dateLabel(d, { weekday: "short" })}</span>
                  </div>
                ))}
              </div>
            </div>
            <section className="panel">
              <div className="panel-top">
                <h2>Study sessions</h2>
              </div>
              {!logs.length && (
                <p className="helper">
                  Finish a focus session or log your study time to see it here.
                </p>
              )}
              {logs.map((l) => (
                <div className="entry" key={l.id}>
                  <Logo sub={subs[l.sub] || subs.other} />
                  <span className="grow">
                    <b>{l.label}</b>
                    <small>
                      {md(l.day)} · {subs[l.sub]?.name}
                    </small>
                  </span>
                  {l.seconds < 60 ? l.seconds + "s" : duration(l.seconds / 60)}
                  <button
                    aria-label="Remove session"
                    className="icon"
                    onClick={() => {
                      if (confirm("Remove this logged session?")) patch({ ["log:" + l.id]: null })
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </section>
            <section className="panel">
              <div className="panel-top">
                <h2>Practice scores</h2>
                <button className="link" onClick={() => open("test")}>
                  <Plus size={15} />
                  Log score
                </button>
              </div>
              {extract<any>(db, "test")
                .sort((a, b) => b.day.localeCompare(a.day))
                .map((v) => (
                  <button className="entry" key={v.id} onClick={() => open("test", { v })}>
                    <span className="grow">
                      <b>{v.title}</b>
                      <small>
                        {md(v.day)} · {v.note || "Practice test"}
                      </small>
                    </span>
                    <strong>
                      {v.score}/{v.max}
                    </strong>
                    <Pencil size={16} />
                  </button>
                ))}
              {!extract(db, "test").length && (
                <p className="helper">
                  Compare similar papers and note the mistake that cost you the most marks.
                </p>
              )}
            </section>
          </div>
          <div className="stack">
            <section className="panel">
              <div className="panel-top">
                <h2>Tools</h2>
              </div>
              <button className="entry" onClick={() => open("grades")}>
                <Calculator size={18} />
                Grade calculator
              </button>
              <button className="entry" onClick={() => open("typing")}>
                <Keyboard size={18} />
                Typing test {typing && <small>Last · {typing}</small>}
              </button>
              <button className="entry" onClick={() => open("budget", { d: today })}>
                <Hourglass size={18} />
                Time comparison
              </button>
            </section>
            <section className="panel">
              <div className="panel-top">
                <h2>Mistake log</h2>
                <button aria-label="Log mistake" className="icon" onClick={() => open("mistake")}>
                  <Plus size={19} />
                </button>
              </div>
              <p className="helper">Review on day 2 and day 7. Due questions appear on Today.</p>
              {mistakes.map(renderError)}
              {!mistakes.length && (
                <button className="link" onClick={() => open("mistake")}>
                  Log your first mistake
                </button>
              )}
            </section>
          </div>
        </div>
      </>
    )
  }
  function dialog() {
    if (!popup) return null
    const { kind } = popup,
      d: string = popup.d || today
    const wrap = (title: string, body: React.ReactNode, wide = false) => (
      <Dialog key={kind} title={title} close={close} wide={wide}>
        {body}
      </Dialog>
    )
    if (kind === "history" && profile)
      return wrap("Study history", <History db={db} today={today} patch={patch} />, true)
    if (kind === "account")
      return wrap(
        "Account",
        <div className="account-block">
          <div className="install-info">
            <img width="56" height="56" src="./icon-180.png" alt="" />
            <div>
              <b>{profile?.name || "Guest"}</b>
              <p>{status}</p>
            </div>
          </div>
          {profile ? (
            <>
              <p>
                Your history is encrypted in this browser. Save a backup before clearing site data
                or changing devices. Restoring requires your username and password.
              </p>
              <button className="primary" onClick={() => open("history")}>
                <HistoryIcon size={18} />
                Study history
              </button>
              <button className="secondary" onClick={backup}>
                <Download size={17} />
                Download encrypted backup
              </button>
            </>
          ) : (
            <p>
              Guest mode lets you use the study tools without a saved history. Leaving or reloading
              clears this session.
            </p>
          )}
          {installer.available && (
            <button
              className="secondary"
              onClick={() => {
                close()
                installer.install()
              }}
            >
              <Download size={17} />
              Install Summit
            </button>
          )}
          <button className={guest ? "primary" : "secondary"} onClick={leave}>
            <LogOut size={17} />
            {guest ? "Leave guest mode and sign in" : "Sign out"}
          </button>
        </div>,
      )
    const fail = (s: string) => {
      warn(s)
      return
    }
    const save = (items: DB, note: string) => {
      patch(items)
      close()
      notify(note)
    }
    const submit = (button: string, del?: () => void) => (
      <>
        {warning && (
          <div className="notice" role="alert">
            {warning}
          </div>
        )}
        <div className="form-end">
          {del && (
            <button type="button" className="danger icon" aria-label="Delete" onClick={del}>
              <Trash2 size={19} />
            </button>
          )}
          <button className="secondary" type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">{button}</button>
        </div>
      </>
    )
    const inputDate = (date: string, max?: string) => (
      <label>
        Date
        <input
          type="date"
          required
          name="day"
          min="2000-01-01"
          max={max || "2099-12-31"}
          defaultValue={date}
        />
      </label>
    )
    const subject = (sub = currentCourses[0] || "sem4", all = true) => (
      <label>
        Subject
        <select name="sub" defaultValue={sub}>
          {subOptions(all, sub)}
        </select>
      </label>
    )
    const drill = (id?: string) => {
      if (!id) return null
      const [k, idx] = id.split("-"),
        item = bank[k]?.[Number(idx)]
      if (!item) return null
      return (
        <div className="exercise">
          <div className="kicker">Try it first</div>
          <p>{item[1]}</p>
          <details>
            <summary>Show solution or checks</summary>
            <p>{item[2]}</p>
            {item[3] && <p>{item[3]}</p>}
          </details>
        </div>
      )
    }
    if (kind === "timer") {
      const cur = timer.task
      return wrap(
        "Focus session",
        <>
          {TimerBlock(true)}
          {ctl.active && timer.mode === 0 && cur && (
            <>
              {cur.notes && <p className="bodycopy">{cur.notes}</p>}
              {drill(cur.drill)}
              {tasks.some((t) => t.id === cur.id && !t.done) && (
                <button
                  className="link timer-complete"
                  onClick={() => {
                    toggleTask(cur, today)
                    close()
                  }}
                >
                  <CheckCircle2 size={17} />
                  Finish and mark done
                </button>
              )}
            </>
          )}
        </>,
      )
    }
    if (kind === "task") {
      const t: Task | undefined = popup.t
      return wrap(
        t ? "Edit task" : "Add task",
        <form
          onSubmit={(e) => {
            const data = getForm(e)
            if (!data.title.trim()) return fail("Enter a task name.")
            if (t?.done && data.day > today)
              return fail("Reopen this task before moving it to a future day.")
            const next: Task = {
              ...t,
              id: t?.id || uid(),
              title: data.title.trim(),
              sub: data.sub,
              min: Number(data.min),
              time: data.time,
              notes: data.notes.trim(),
              drill: data.sub === (t?.sub || popup.sub) ? t?.drill || popup.drill : undefined,
              manual: true,
            }
            const rest = list(data.day).filter((v) => v.id !== next.id)
            const cl = conflict(next, rest, attendance(cfg, exams, data.day))
            if (cl)
              return fail(
                "This time overlaps with " + cl + ". Choose a different time or leave it flexible.",
              )
            if (rest.length > 39) return fail("This day already has 40 tasks. Choose another date.")
            const updates: DB = { ["day:" + data.day]: [...rest, next] }
            if (t && d !== data.day) updates["day:" + d] = list(d).filter((v) => v.id !== t.id)
            setDate(data.day)
            save(updates, t ? "Task updated" : "Task added for " + md(data.day))
          }}
        >
          <label>
            Task name
            <input
              name="title"
              maxLength={120}
              placeholder="What will you work on?"
              required
              defaultValue={t?.title || popup.title}
            />
          </label>
          {subject(t?.sub || popup.sub || currentCourses[0] || "sem4")}
          <div className="fields">
            {inputDate(d)}
            <label>
              Minutes
              <input
                name="min"
                type="number"
                min="1"
                max="480"
                defaultValue={t?.min || 30}
                required
              />
            </label>
          </div>
          <label>
            Start time (optional)
            <input type="time" name="time" defaultValue={t?.time} />
          </label>
          <label>
            Notes
            <textarea
              maxLength={1400}
              name="notes"
              defaultValue={t?.notes || popup.notes}
              placeholder="Question, goal or material to revise"
            />
          </label>
          {submit(
            t ? "Save changes" : "Add task",
            t
              ? () => {
                  if (confirm("Remove this task from the plan?"))
                    save({ ["day:" + d]: list(d).filter((v) => v.id !== t.id) }, "Task removed")
                }
              : undefined,
          )}
        </form>,
      )
    }
    if (kind === "detail") {
      const t = popup.t as Task
      const k = "notes:" + d + ":" + t.id
      const overlaps = conflict(t, list(d), attendance(cfg, exams, d))
      return wrap(
        t.title,
        <>
          <div className="detail-head">
            <Logo sub={subs[t.sub] || subs.other} />
            <span>
              {subs[t.sub]?.name || "Personal"}
              <small>
                {md(d)} · {t.time ? clock(t.time) + " · " : ""}
                {t.min} min
              </small>
            </span>
            <button className="icon" aria-label="Edit task" onClick={() => editTask(t, d)}>
              <Pencil size={18} />
            </button>
          </div>
          {overlaps && <p className="notice">Overlaps with {overlaps}. Edit the start time.</p>}
          {t.notes && <p className="bodycopy">{t.notes}</p>}
          {drill(t.drill)}
          {!t.drill && !t.notes && (
            <p className="bodycopy">
              Try one example without notes. Check your answer and write down what you would change
              next time.
            </p>
          )}
          <details className="scratch">
            <summary>My notes {db[k] ? "· Saved" : ""}</summary>
            <textarea
              maxLength={3000}
              placeholder="Record your attempt or next step"
              defaultValue={db[k] || ""}
              onBlur={(e) => patch({ [k]: e.currentTarget.value })}
            />
            <small>Saved when you leave the field.</small>
          </details>
          <div className="form-end">
            <button
              className="secondary"
              disabled={d > today}
              onClick={() => {
                toggleTask(t, d)
                close()
              }}
            >
              <Check size={17} />
              {t.done ? "Reopen" : "Mark done"}
            </button>
            {d === today && !t.done && (
              <button className="primary" onClick={() => start(t)}>
                {ctl.timer.end && ctl.timer.task?.id === t.id ? "Pause" : "Start focus"}
              </button>
            )}
            {d !== today && (
              <button className="primary" onClick={() => editTask(t, d)}>
                Edit task
              </button>
            )}
          </div>
        </>,
      )
    }
    if (kind === "practice") {
      const s = subs[popup.sub],
        t = s.topics[popup.i],
        id = popup.sub + "-" + popup.i
      return wrap(
        t,
        <>
          {popup.lab && (
            <p className="bodycopy">
              Start with a blank file. Predict the output before running your code. Use the
              confirmed list for your actual lab.
            </p>
          )}
          {drill(id)}
          {popup.lab && (
            <div className="bodycopy">
              <h3>Viva rehearsal</h3>
              <ol>
                <li>How does the algorithm or circuit work?</li>
                <li>What input could reveal a fault?</li>
                <li>How did you check the output?</li>
              </ol>
            </div>
          )}
          <div className="form-end">
            <button
              className="secondary"
              onClick={() => {
                mark(id)
                close()
              }}
            >
              {db["mark:" + id] ? "Reopen topic" : "Mark mastered"}
            </button>
            <button
              className="primary"
              onClick={() => editTask(undefined, today, { title: t, sub: popup.sub, drill: id })}
            >
              Add to plan
            </button>
          </div>
        </>,
      )
    }
    if (kind === "exam") {
      const ex = popup.e as Exam | undefined
      return wrap(
        ex ? "Exam details" : "Add exam",
        <form
          onSubmit={(e) => {
            const x = getForm(e),
              id = ex?.id || uid()
            if (!x.title.trim()) return fail("Enter the name of your paper or practical.")
            if (x.report > x.start || x.start >= x.end)
              return fail("Report by the start time and finish later on the same day.")
            const clash = exams.find(
              (a) =>
                a.day === x.day &&
                a.id !== id &&
                isOverlap(minutes(x.report), minutes(x.end), minutes(a.report), minutes(a.end)),
            )
            if (clash)
              return fail(
                "Timing conflicts with " +
                  clash.title +
                  " on " +
                  md(clash.day) +
                  ". Check the college timetable.",
              )
            const updates: DB = { ["exam:" + id]: { ...x, id } }
            const moved = list(x.day)
              .filter((t) => t.done || t.manual)
              .map((t) =>
                conflict(t, [], [{ time: x.report, end: x.end, title: x.title }])
                  ? { ...t, time: "" }
                  : t,
              )
            if (db["day:" + x.day]) updates["day:" + x.day] = null
            if (ex && ex.day !== x.day && db["day:" + ex.day]) {
              const left = list(ex.day).filter((t) => t.done || t.manual)
              updates["day:" + ex.day] = left.length ? left : null
            }
            if (moved.length) {
              const tmp = { ...db, ...updates }
              const fresh = dayTasks(tmp, cfg, allExams(tmp), x.day, subs)
              updates["day:" + x.day] = [
                ...moved,
                ...fresh.filter((t) => !moved.some((v) => v.id === t.id)),
              ]
            }
            setDate(x.day)
            save(updates, "Exam saved for " + md(x.day))
          }}
        >
          <label>
            Exam name
            <input
              required
              name="title"
              maxLength={85}
              defaultValue={ex?.title}
              placeholder="e.g. DDCO written exam"
            />
          </label>
          <div className="fields">
            <label>
              Type
              <select name="type" defaultValue={ex?.type || "Written"}>
                <option>Written</option>
                <option>Lab</option>
              </select>
            </label>
            {subject(ex?.sub || currentCourses[0] || "sem4", false)}
          </div>
          <div className="fields">
            {inputDate(ex?.day || planDay)}
            <label>
              Report by
              <input name="report" type="time" required defaultValue={ex?.report} />
            </label>
          </div>
          <div className="fields">
            <label>
              Exam starts
              <input name="start" type="time" required defaultValue={ex?.start} />
            </label>
            <label>
              Exam ends
              <input name="end" type="time" required defaultValue={ex?.end} />
            </label>
          </div>
          <label>
            Room, batch, syllabus or records
            <textarea name="notes" maxLength={1200} defaultValue={ex?.notes} />
          </label>
          <small>
            Use confirmed timings in IST. Overlapping personal tasks become flexible on the exam
            day. Refresh suggestions in Planner to update other saved days.
          </small>
          {submit(
            "Save exam",
            ex
              ? () => {
                  if (confirm("Delete this exam? Your completed tasks will stay.")) {
                    const left = list(ex.day).filter((t) => t.done || t.manual)
                    save(
                      { ["exam:" + ex.id]: null, ["day:" + ex.day]: left.length ? left : null },
                      "Exam removed",
                    )
                  }
                }
              : undefined,
          )}
        </form>,
      )
    }
    if (kind === "phase" || kind === "settings") {
      const settings = kind === "settings"
      return wrap(
        settings ? "Settings" : "Study phase",
        <form
          onSubmit={(ev) => {
            const f = getForm(ev),
              p = Number(f.phase),
              t = settings ? [Number(f.t0), Number(f.t1), Number(f.t2)] : cfg.times
            if (f.semester && p === 3 && f.semester > today)
              return fail("Choose your current phase until classes reopen.")
            if (f.semester && p !== 3 && f.semester <= today)
              return fail("Clear the past reopening date or select Regular classes.")
            const change = p !== cfg.phase || f.semester !== cfg.semester || !!f.sat !== cfg.sat
            const config: Config = {
              ...cfg,
              phase: p,
              phaseFrom: change ? today : cfg.phaseFrom,
              semester: f.semester || (p === 3 ? today : ""),
              sat: !!f.sat,
              times: t,
            }
            const next: DB = { config, activeTerm: f.activeTerm || null }
            config.classLabel = termName(db, f.activeTerm || "4")
            if ((change || f.activeTerm !== (db.activeTerm || "")) && db["day:" + today]) {
              const keep = tasks.filter((t) => t.done || t.manual)
              const gen = dayTasks(
                { ...db, ...next, ["day:" + today]: null },
                config,
                exams,
                today,
                subs,
              )
              next["day:" + today] = [
                ...keep,
                ...gen.filter((t) => !keep.some((k) => k.id === t.id)),
              ]
            }
            save(next, "Settings saved")
          }}
        >
          <label>
            Planner semester
            <select name="activeTerm" defaultValue={db.activeTerm || ""}>
              <option value="">
                Automatic · {termName(db, "3")} to {termName(db, "4")}
              </option>
              {terms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Current phase
            <select
              name="phase"
              defaultValue={cfg.semester && today >= cfg.semester ? 3 : cfg.phase}
            >
              {phaseNames.map((v, i) => (
                <option key={v} value={i}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Classes begin (optional)
            <input
              type="date"
              min="2000-01-01"
              max="2099-12-31"
              name="semester"
              defaultValue={cfg.semester}
            />
          </label>
          <label className="tick">
            <input type="checkbox" name="sat" defaultChecked={cfg.sat} />
            Saturday is a regular class day
          </label>
          <small>
            Exam dates take priority. Between assessments, we prepare for the next one. Changing
            phase refreshes today’s suggestions and keeps your own tasks.
          </small>
          {settings && (
            <>
              <h3>Timer lengths in minutes</h3>
              <div className="fields three">
                {["Focus", "Short break", "Long break"].map((v, i) => (
                  <label key={v}>
                    {v}
                    <input
                      name={"t" + i}
                      type="number"
                      min="1"
                      max="180"
                      defaultValue={cfg.times[i]}
                      required
                    />
                  </label>
                ))}
              </div>
              <div className="storage">
                <p>
                  <HardDrive size={16} />
                  {status}
                </p>
                {profile && (
                  <button type="button" className="link" onClick={backup}>
                    <Download size={16} />
                    Download encrypted backup
                  </button>
                )}
              </div>
              <small>
                {guest
                  ? "Guest work is cleared when you leave or reload."
                  : "Back up your profile before clearing browser data or switching devices."}
              </small>
            </>
          )}
          {submit("Save changes")}
        </form>,
      )
    }
    if (kind === "restore") {
      const keep = list(d).filter((t) => t.done || t.manual)
      const gen = dayTasks({ ...db, ["day:" + d]: null }, cfg, exams, d, subs)
      return wrap(
        "Refresh your plan",
        <>
          <p className="bodycopy">
            Replace unfinished suggestions for {md(d)} with tasks for {phaseNames[phase(d)]}? Your
            own tasks and completed work will stay.
          </p>
          <div className="form-end">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() =>
                save(
                  {
                    ["day:" + d]: [...keep, ...gen.filter((t) => !keep.some((k) => k.id === t.id))],
                  },
                  "Suggestions refreshed",
                )
              }
            >
              Refresh
            </button>
          </div>
        </>,
      )
    }
    if (kind === "term") {
      const term = popup.term
      const removable = term && !/^[1-8]$/.test(term.id)
      return wrap(
        term ? "Edit semester" : "Add semester",
        <form
          onSubmit={(e) => {
            const f = getForm(e),
              name = f.name.trim()
            if (!name) return fail("Give your semester a name.")
            if (terms.some((t) => t.id !== term?.id && t.name.toLowerCase() === name.toLowerCase()))
              return fail("Choose a different semester name.")
            const next = { id: term?.id || uid(), name, starter: !!f.starter }
            const edits: DB = {
              terms: term ? terms.map((t) => (t.id === next.id ? next : t)) : [...terms, next],
            }
            if (f.use) edits.activeTerm = next.id
            setArea(next.id)
            save(changesForPlan(edits), "Semester saved")
          }}
        >
          <label>
            Semester name
            <input
              name="name"
              maxLength={42}
              required
              defaultValue={term?.name}
              placeholder="e.g. Semester 9 or Spring term"
            />
          </label>
          {term?.id === "3" && (
            <label className="tick">
              <input name="starter" type="checkbox" defaultChecked={term.starter} />
              Show the six starter subjects
            </label>
          )}
          {term?.id !== currentTerm && (
            <label className="tick">
              <input type="checkbox" name="use" />
              Use this semester for planner suggestions
            </label>
          )}
          <small>Switching semesters keeps your saved tasks and subject progress.</small>
          {submit(
            "Save semester",
            removable
              ? () => {
                  if (term.id === currentTerm)
                    return fail("Select another planner semester before removing this one.")
                  if (courseIds(db, term.id, subs).length)
                    return fail("Move your subjects to another semester first.")
                  if (confirm("Remove this empty semester?")) {
                    setArea("")
                    save({ terms: terms.filter((t) => t.id !== term.id) }, "Semester removed")
                  }
                }
              : undefined,
          )}
        </form>,
      )
    }
    if (kind === "customize")
      return wrap(
        "Customise roadmap",
        <form
          onSubmit={(e) => {
            const f = getForm(e)
            const edits: DB = {
              roadmapStart: f.start || null,
              nextSteps: f.note.trim(),
              hiddenGoals: Object.keys(goals).filter((k) => !f["show:" + k]),
            }
            if (f.empty) {
              if (
                !confirm(
                  "Remove the weekly plan and its checkmarks? Your goals and scheduled tasks will remain.",
                )
              )
                return
              edits.milestones = []
              for (const w of milestones) edits["mark:" + w.id] = null
            }
            save(changesForPlan(edits), "Roadmap saved")
          }}
        >
          <label>
            First week starts
            <input
              type="date"
              name="start"
              min="2000-01-01"
              max="2099-12-31"
              defaultValue={db.roadmapStart || ""}
            />
          </label>
          <small>
            Leave blank to follow your class start date. The weekly plan is used for regular class
            days.
          </small>
          <h3>Show these goals</h3>
          <div className="goal-options">
            {Object.entries(goals).map(([k, g]) => (
              <label className="tick" key={k}>
                <input
                  type="checkbox"
                  name={"show:" + k}
                  defaultChecked={!db.hiddenGoals?.includes(k)}
                />
                {g.title}
              </label>
            ))}
          </div>
          <small>
            Hide any goals that don’t fit. You can bring them back with their progress later.
          </small>
          <label>
            Next steps
            <textarea
              name="note"
              maxLength={1500}
              rows={4}
              defaultValue={db.nextSteps ?? originalNote}
            />
          </label>
          {milestones.length > 0 && (
            <label className="tick">
              <input type="checkbox" name="empty" />
              Start with an empty weekly plan
            </label>
          )}
          {submit("Save roadmap")}
        </form>,
      )
    if (kind === "goal") {
      const k: string = popup.k,
        g = goals[k]
      const order: string[] = db.goalOrder || Object.keys(goals)
      return wrap(
        g ? "Edit goal" : "Add goal",
        <form
          onSubmit={(e) => {
            const f = getForm(e),
              title = f.title.trim(),
              items = asList(f.tasks),
              id = k || "goal-" + uid()
            if (!title || !items.length) return fail("Add a title and at least one step.")
            if (
              Object.entries(goals).some(
                ([id, v]) => id !== k && v.title.toLowerCase() === title.toLowerCase(),
              )
            )
              return fail("Choose a different goal name.")
            save(
              changesForPlan({
                ["goal:" + id]: {
                  title,
                  sub: f.description.trim(),
                  target: f.target,
                  tasks: items,
                  icon: g?.icon || "Bookmark",
                  color: g?.color || palette[order.length % palette.length],
                  links: g?.links || [],
                },
                goalOrder: k ? order : [id, ...order],
                ...topicEdits(db, id, g?.tasks || [], items),
              }),
              "Goal saved",
            )
          }}
        >
          <label>
            Goal name
            <input
              name="title"
              placeholder="e.g. Learn data analysis"
              required
              maxLength={65}
              defaultValue={g?.title}
            />
          </label>
          <label>
            Description
            <input
              name="description"
              maxLength={160}
              defaultValue={g?.sub}
              placeholder="What do you want to accomplish?"
            />
          </label>
          <label>
            Target date (optional)
            <input
              type="date"
              name="target"
              min="2000-01-01"
              max="2099-12-31"
              defaultValue={g?.target}
            />
          </label>
          <label>
            Steps, one per line
            <textarea
              name="tasks"
              rows={7}
              required
              maxLength={6000}
              defaultValue={g?.tasks.join("\n")}
              placeholder={"Complete a tutorial\nAnalyse a dataset\nPresent the results"}
            />
          </label>
          {g && (
            <small>
              Completed steps keep their ticks when reordered. Editing a step’s wording resets its
              tick.
            </small>
          )}
          {submit(
            "Save goal",
            g && !paths[k]
              ? () => {
                  if (
                    confirm(
                      "Delete this goal and its checklist? Existing planner tasks will remain.",
                    )
                  )
                    save(
                      changesForPlan({
                        ["goal:" + k]: null,
                        goalOrder: order.filter((v) => v !== k),
                        ...topicEdits(db, k, g.tasks, []),
                      }),
                      "Goal removed",
                    )
                }
              : undefined,
          )}
        </form>,
      )
    }
    if (kind === "week") {
      const w = popup.w
      return wrap(
        w ? "Edit week " + (popup.i + 1) : "Add week",
        <form
          onSubmit={(e) => {
            const f = getForm(e)
            if (!f.title.trim()) return fail("Add the weekly milestone.")
            const list = milestones.filter((m) => m.id !== w?.id)
            list.splice(Number(f.pos) - 1, 0, {
              id: w?.id || "week-" + uid(),
              title: f.title.trim(),
              detail: f.detail.trim(),
            })
            save(changesForPlan({ milestones: list }), "Weekly plan saved")
          }}
        >
          <label>
            Week number
            <input
              type="number"
              name="pos"
              min="1"
              max={milestones.length + (w ? 0 : 1)}
              required
              defaultValue={w ? popup.i + 1 : milestones.length + 1}
            />
          </label>
          <label>
            Milestone
            <input
              name="title"
              maxLength={100}
              required
              defaultValue={w?.title}
              placeholder="e.g. Build a small web app"
            />
          </label>
          <label>
            What will you do?
            <textarea
              name="detail"
              rows={4}
              maxLength={600}
              defaultValue={w?.detail}
              placeholder="Add specific steps or a success measure."
            />
          </label>
          <small>
            Change the week number to move this milestone. Other weeks shift automatically.
          </small>
          {submit(
            "Save week",
            w
              ? () => {
                  if (confirm("Remove this week and shift the following weeks up?"))
                    save(
                      changesForPlan({
                        milestones: milestones.filter((x) => x.id !== w.id),
                        ["mark:" + w.id]: null,
                      }),
                      "Week removed",
                    )
                }
              : undefined,
          )}
        </form>,
      )
    }
    if (kind === "subject") {
      const s = subs[popup.k],
        k = popup.k
      return wrap(
        s ? "Edit subject" : "Add subject",
        <form
          onSubmit={(e) => {
            const f = getForm(e),
              id = k || uid(),
              topics = asList(f.topics)
            if (!f.name.trim()) return fail("Enter a subject name.")
            if (
              courseIds(db, f.term, subs).some(
                (q) => q !== k && subs[q].name.toLowerCase() === f.name.trim().toLowerCase(),
              )
            )
              return fail("This subject already exists in that semester.")
            const edits: DB = {
              ["course:" + id]: {
                term: f.term,
                name: f.name.trim(),
                topics,
                icon: "NotebookTabs",
                color: s?.color || palette[Object.keys(subs).length % 5],
                custom: true,
              },
            }
            setArea(f.term)
            save(
              changesForPlan({ ...edits, ...topicEdits(db, id, s?.topics || [], topics) }),
              "Subject saved",
            )
          }}
        >
          <label>
            Semester
            <select name="term" defaultValue={s ? s.term || "4" : selectedTerm.id}>
              {terms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Subject
            <input name="name" required maxLength={55} defaultValue={s?.name} />
          </label>
          <label>
            Topics, one per line
            <textarea rows={6} name="topics" maxLength={1200} defaultValue={s?.topics.join("\n")} />
          </label>
          {submit(
            "Save subject",
            k
              ? () => {
                  if (confirm("Remove this subject? Existing tasks will stay in your planner."))
                    save(
                      changesForPlan({ ["course:" + k]: null, ...topicEdits(db, k, s.topics, []) }),
                      "Subject removed",
                    )
                }
              : undefined,
          )}
        </form>,
      )
    }
    if (kind === "session")
      return wrap(
        "Log study time",
        <form
          onSubmit={(e) => {
            const x = getForm(e),
              id = uid()
            if (focus(x.day) + Number(x.min) * 60 > 86400)
              return fail("Check your time. This would exceed 24 hours.")
            save(
              {
                ["log:" + id]: {
                  id,
                  day: x.day,
                  label: x.label.trim() || subs[x.sub].name,
                  sub: x.sub,
                  seconds: Number(x.min) * 60,
                },
              },
              guest ? "Study time counted for this session" : "Study time saved",
            )
          }}
        >
          {subject()}
          <label>
            Session name (optional)
            <input name="label" maxLength={110} placeholder="e.g. Timed revision" />
          </label>
          <div className="fields">
            {inputDate(today, today)}
            <label>
              Minutes
              <input name="min" type="number" required min="1" max="480" defaultValue="30" />
            </label>
          </div>
          <small>
            Count focused minutes only. Finished timer sessions are logged automatically.
          </small>
          {submit("Log session")}
        </form>,
      )
    if (kind === "mistake") {
      const m: Mistake | undefined = popup.m
      if (m)
        return wrap(
          "Review a mistake",
          <>
            <div className="bodycopy">
              <b>{subs[m.sub]?.name}</b>
              <p>{m.note}</p>
              <details>
                <summary>Show correction</summary>
                <p>{m.fixed}</p>
              </details>
            </div>
            <div className="form-end">
              <button
                aria-label="Delete mistake"
                className="danger icon"
                onClick={() => {
                  if (confirm("Delete this mistake?"))
                    save({ ["error:" + m.id]: null }, "Mistake deleted")
                }}
              >
                <Trash2 size={19} />
              </button>
              <button
                className="secondary"
                onClick={() =>
                  save({ ["error:" + m.id]: { ...m, level: 0, day: today } }, "Retry in two days")
                }
              >
                Retry later
              </button>
              {m.level < 2 && (
                <button
                  className="primary"
                  onClick={() =>
                    save(
                      {
                        ["error:" + m.id]: {
                          ...m,
                          level: m.level + 1,
                          day: m.level === 0 && delta(today, m.day) >= 7 ? move(today, -2) : m.day,
                        },
                      },
                      m.level ? "Review complete" : "First review saved",
                    )
                  }
                >
                  Got it right
                </button>
              )}
            </div>
          </>,
        )
      return wrap(
        "Log a mistake",
        <form
          onSubmit={(e) => {
            const x = getForm(e),
              id = uid()
            if (!x.note.trim() || !x.fixed.trim())
              return fail("Write the problem and the correction.")
            save(
              { ["error:" + id]: { ...x, id, level: 0, day: today } },
              guest
                ? "Guest mode · no review history saved"
                : "Review scheduled for " + md(move(today, 2)),
            )
          }}
        >
          {subject()}
          <label>
            Question or mistake
            <textarea required name="note" maxLength={800} />
          </label>
          <label>
            Correct method
            <textarea required name="fixed" maxLength={1200} />
          </label>
          {submit("Save mistake")}
        </form>,
      )
    }
    if (kind === "test") {
      const v = popup.v
      return wrap(
        "Practice score",
        <form
          onSubmit={(e) => {
            const data = getForm(e),
              id = v?.id || uid()
            if (!data.title.trim() || Number(data.score) > Number(data.max))
              return fail("Check the test name and total marks.")
            save(
              { ["test:" + id]: { ...data, id } },
              guest ? "Guest mode · no score history saved" : "Practice score saved",
            )
          }}
        >
          <label>
            Test
            <input
              name="title"
              required
              maxLength={80}
              defaultValue={v?.title}
              placeholder="e.g. CHSL mock 1"
            />
          </label>
          {inputDate(v?.day || today, today)}
          <div className="fields">
            <label>
              Score
              <input required name="score" type="number" step="any" defaultValue={v?.score} />
            </label>
            <label>
              Out of
              <input
                required
                name="max"
                min="1"
                type="number"
                step="any"
                defaultValue={v?.max || 100}
              />
            </label>
          </div>
          <label>
            Lesson from this attempt
            <input name="note" maxLength={180} defaultValue={v?.note} />
          </label>
          {submit(
            "Save score",
            v
              ? () => {
                  if (confirm("Remove this score?"))
                    save({ ["test:" + v.id]: null }, "Score removed")
                }
              : undefined,
          )}
        </form>,
      )
    }
    if (kind === "budget")
      return wrap(
        "Compare time budgets",
        <Budget
          d={d}
          c={cfg}
          exams={exams}
          tasks={list(d)}
          tasksFor={list}
          saved={db.budget}
          onSave={(budget) => patch({ budget })}
        />,
        true,
      )
    if (kind === "typing")
      return wrap(
        "Typing test",
        <Typing
          onResult={(v) =>
            profile && patch({ ["attempt:" + uid()]: { kind: "typing", day: today, value: v } })
          }
        />,
      )
    if (kind === "grades") {
      const gradeTerm = active === 2 ? selectedTerm.id : currentTerm
      return wrap(
        "O grade calculator",
        <Grades
          courses={active === 2 ? courseIds(db, selectedTerm.id, subs) : currentCourses}
          term={gradeTerm}
          db={guest ? {} : { grades: latest(db, "grades", gradeTerm) }}
          subs={subs}
          save={(v) =>
            guest
              ? (close(), notify("Guest mode · marks are not saved"))
              : save(
                  { ["attempt:" + uid()]: { kind: "grades", day: today, value: v } },
                  "Marks saved",
                )
          }
        />,
        true,
      )
    }
    return null
  }
  return (
    <>
      <header className="site-head">
        <div className="shell head-in">
          <button className="brand" onClick={() => navigate(0)}>
            <img width={37} height={33} alt="" src="./favicon.svg" />
            Summit
          </button>
          <nav aria-label="Main navigation">
            {pages.map((n, i) => {
              const Icon = navIcons[i]
              return (
                <button
                  key={n}
                  aria-current={active === i ? "page" : undefined}
                  onClick={() => navigate(i)}
                >
                  <Icon size={18} strokeWidth={1.85} />
                  {n}
                </button>
              )
            })}
          </nav>
          <div className="utility">
            {profile && (
              <button
                className="streak"
                onClick={() => navigate(4)}
                title="Finish a task or log a minute of focus each day"
              >
                <Flame size={19} strokeWidth={1.8} />
                {streak}-day<span> streak</span>
              </button>
            )}
            <button
              aria-label="Account"
              title={profile ? profile.name + " · Account" : "Guest · Account"}
              className={"account-button" + (guest ? " is-guest" : "")}
              onClick={() => open("account")}
            >
              {guest ? (
                <>
                  <UserRound size={16} />
                  Guest
                </>
              ) : (
                profile.name.slice(0, 1).toUpperCase()
              )}
            </button>
            <button
              className="icon settings"
              aria-label="Settings"
              onClick={() => open("settings")}
            >
              <Settings size={21} />
            </button>
          </div>
        </div>
      </header>
      {storageError && (
        <div role="alert" className="notice shell">
          {storageError}
        </div>
      )}
      <main className="shell">{[home, planner, subjectView, roadmap, progress][active]()}</main>
      {ctl.active && (
        <button
          className={"floating " + (active === 0 ? "mobileonly" : "")}
          onClick={() => open("timer")}
        >
          <Timer size={17} />
          {ctl.text}
          <Maximize2 size={15} />
        </button>
      )}
      {dialog()}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={18} />
          {toast}
        </div>
      )}
    </>
  )
}

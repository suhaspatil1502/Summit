import {
  everyGoal,
  selectedGoals,
  termId,
  termName,
  courseIds,
  planWeeks,
  academicEdit,
} from "./custom"
import { bank, baseCourses, weeks, subjects, type Subject } from "./content"
export type Task = {
  id: string
  title: string
  sub: string
  min: number
  time?: string
  notes?: string
  drill?: string
  done?: boolean
  manual?: boolean
}
export type Exam = {
  id: string
  title: string
  day: string
  sub: string
  type: "Written" | "Lab"
  report: string
  start: string
  end: string
  notes: string
}
export type Session = { day: string; sub: string; label: string; seconds: number; id: string }
export type Mistake = {
  id: string
  day: string
  sub: string
  note: string
  fixed: string
  level: number
}
export type Config = {
  phase: number
  classLabel?: string
  phaseFrom: string
  first: string
  semester: string
  sat: boolean
  short: boolean
  times: number[]
}
export type DB = Record<string, any>
export const uid = () => crypto.randomUUID()
export const dayKey = (ms: number) => new Date(ms + 198e5).toISOString().slice(0, 10)
export const delta = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5)
export const move = (s: string, n: number) =>
  new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10)
export const dow = (s: string) => new Date(s).getUTCDay()
export const dateLabel = (
  s: string,
  opt: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  },
) => new Date(s).toLocaleDateString("en-GB", { ...opt, timeZone: "UTC" })
export const md = (s: string) => dateLabel(s, { day: "numeric", month: "short" })
export const initial = (today: string): Config => ({
  phase: 0,
  phaseFrom: today,
  first: today,
  semester: "",
  sat: false,
  short: false,
  times: [25, 5, 15],
})
export function duration(min: number) {
  const m = Math.round(min)
  return (
    (m >= 60 ? Math.floor(m / 60) + "h" : "") +
    (m % 60 || m === 0 ? (m >= 60 ? " " : "") + (m % 60) + "m" : "")
  )
}
export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(-2))
export function toTime(m: number) {
  return [Math.floor(m / 60), Math.floor(m % 60)].map((n) => String(n).padStart(2, "0")).join(":")
}
export const clock = (time: string) =>
  time
    ? (Number(time.slice(0, 2)) % 12 || 12) +
      time.slice(2) +
      (Number(time.slice(0, 2)) < 12 ? " am" : " pm")
    : ""
export const extract = <T>(db: DB, prefix: string): T[] =>
  Object.entries(db)
    .filter(([k, v]) => k.startsWith(prefix + ":") && v != null)
    .map(([, v]) => v)
export function getSubjects(db: DB): Record<string, Subject> {
  return {
    ...subjects,
    ...Object.fromEntries(
      Object.entries(everyGoal(db)).map(([k, g]) => [
        k,
        { name: g.title, color: g.color, icon: g.icon, topics: g.tasks },
      ]),
    ),
    sem4: { ...subjects.sem4, name: termName(db, termId(db, 3)) },
    ...Object.fromEntries(
      Object.entries(db)
        .filter(([k, v]) => k.startsWith("course:") && v)
        .map(([k, v]) => [k.split(":")[1], v]),
    ),
  }
}
export function allExams(db: DB) {
  return extract<Exam>(db, "exam").sort((a, b) =>
    (a.day + a.report).localeCompare(b.day + b.report),
  )
}
export function phaseFor(c: Config, exams: Exam[], day: string) {
  const on = exams.find((e) => e.day === day)
  if (on) return on.type === "Lab" ? 2 : 1
  if (c.semester && day >= c.semester) return 3
  const past = exams.filter((x) => x.day < day && x.day >= c.phaseFrom)
  const future = exams.find((x) => x.day > day)
  if (past.length && future && c.phase !== 3) return future.type === "Lab" ? 2 : 1
  return day >= c.phaseFrom ? c.phase : 0
}
export function attendance(c: Config, exams: Exam[], day: string) {
  const items = exams
    .filter((x) => x.day === day)
    .map((e) => ({ time: e.report, end: e.end, title: e.title }))
  if (!items.length && phaseFor(c, exams, day) === 3 && dow(day) !== 0 && (c.sat || dow(day) !== 6))
    items.push({ time: "09:00", end: "17:00", title: (c.classLabel || "Semester 4") + " classes" })
  return items
}
export const reviewed = (db: DB, key: string) => db["mark:" + key]
export function samples(
  c: Config,
  exams: Exam[],
  d: string,
  subs: Record<string, Subject>,
  db: DB,
) {
  const phase = phaseFor(c, exams, d),
    upcoming = exams.filter((e) => e.day >= d),
    next = upcoming[0],
    campus = attendance(c, exams, d)
  const n = Math.max(0, delta(d, c.first))
  const term = termId(db, phase)
  const courses = courseIds(db, term, subs)
  const own = !!(db.activeTerm || db.terms || courses.some((k) => subs[k]?.custom))
  const pool = own ? (courses.length ? courses : ["other"]) : baseCourses
  const list: Task[] = []
  function task(sub: string, title: string, min: number, time = "", notes = "", drill = "") {
    list.push({
      id: "a" + phase + "-" + sub + "-" + list.length + "-" + d,
      sub,
      title,
      min,
      time,
      notes,
      drill,
    })
  }
  function learn(sub: string, i: number, min: number, t: string) {
    let topics = bank[sub] || []
    if (!topics.length) {
      const titles = subs[sub]?.topics || []
      let start = i % Math.max(titles.length, 1)
      for (let j = 0; j < titles.length; j++) {
        const idx = (start + j) % titles.length
        if (!reviewed(db, sub + "-" + idx)) {
          start = idx
          break
        }
      }
      task(
        sub,
        titles[start] || "Practise one weak topic",
        min,
        t,
        "Write an answer from memory. Mark it and redo the part you missed.",
      )
      return
    }
    let index = i % topics.length
    for (let j = 0; j < topics.length; j++) {
      let ix = (i + j) % topics.length
      if (!reviewed(db, sub + "-" + ix)) {
        index = ix
        break
      }
    }
    task(sub, topics[index][0], min, t, "", sub + "-" + index)
  }
  function lab(k: string, t = "09:00") {
    const i = bank[k]?.findIndex((v) => v[0] === subs[k]?.lab) ?? -1
    task(
      k,
      "Rebuild a practical from scratch",
      60,
      t,
      "Start with a blank file. Predict the output, then run a normal input and an edge case. Use your confirmed practical list if it differs.",
      i < 0 ? "" : k + "-" + i,
    )
  }
  if (campus.length && exams.some((e) => e.day === d)) {
    const following = upcoming.find((x) => x.day > d)
    task(
      next.sub,
      "Check reporting time & materials",
      15,
      "",
      "Confirm the room, ID and permitted materials. " + (next.notes || ""),
    )
    task(
      next.sub,
      next.type === "Lab" ? "Rehearse the output & viva" : "Recall key formulas & diagrams",
      25,
      "",
      "Check the two items you find hardest. Finish before leaving for your exam.",
    )
    if (following)
      task(
        following.sub,
        "Prepare for " + following.title,
        45,
        "",
        "After the last assessment, take a break. Try one question from the next paper or practical.",
      )
    else
      task(
        next.sub,
        "Note one lesson from the exam",
        10,
        "",
        "Write down one thing to do differently next time. Check the next assessment date in Planner.",
      )
  } else if (phase === 3) {
    const plans = planWeeks(db)
    const weekNo = Math.floor(delta(d, db.roadmapStart || c.semester || c.phaseFrom) / 7)
    const milestone = plans[weekNo]
    const week = weeks[Math.max(0, weekNo) % weeks.length]
    if (academicEdit(db)) {
      const goals = selectedGoals(db)
      const picks = goals
        .flatMap(([id, g]) => g.tasks.map((t, i) => ({ id, t, done: reviewed(db, id + "-" + i) })))
        .filter((r) => !r.done)
      const goal = picks[n % Math.max(picks.length, 1)]
      const subject = courses.length ? courses[n % courses.length] : "sem4"
      if (milestone)
        task(
          goal?.id || subject,
          milestone.title,
          30,
          campus.length ? "06:45" : "08:00",
          milestone.detail,
        )
      else if (goal) task(goal.id, goal.t, 30, campus.length ? "06:45" : "08:00")
      learn(subject, n, 60, campus.length ? "19:30" : "09:15")
      if (!campus.length && goal && milestone) task(goal.id, goal.t, 45, "10:30")
    } else if (campus.length) {
      const morning = [
        "",
        "Percentages & mental maths",
        "Read and summarise a passage",
        "Number series & reasoning",
        "General awareness review",
        "Typing accuracy practice",
        "Correct one timed set",
      ][dow(d)]
      task(
        [2, 5].includes(dow(d)) ? "english" : "ssc",
        morning,
        30,
        "06:45",
        "Use one short exercise and correct every error. Weekly theme · " + week[0],
      )
      const k = courses
      task(
        k.length ? k[n % k.length] : "sem4",
        "Review today’s hardest lecture",
        60,
        "19:30",
        "Explain one idea, answer one new question and finish the most urgent lab or assignment.",
      )
    } else if (dow(d) === 6) {
      task(
        "gate",
        "Work through past GATE questions",
        60,
        "08:00",
        "Attempt questions on paper and check against the official key.",
      )
      task(
        "gate",
        "Correct and repeat missed problems",
        60,
        "09:15",
        "Record the mistaken step and retry without the solution.",
      )
      task("ai", week[1], 60, "10:30", "Build one small example you can explain without help.")
    } else {
      task(
        "ssc",
        "Timed SSC practice",
        60,
        "08:00",
        week[0] + ". Use a timed paper, then mark errors.",
      )
      task(
        "ssc",
        "Correct your practice set",
        30,
        "09:15",
        "Log each weak topic and schedule a retry.",
      )
      task(
        "upsc",
        "CSAT practice or a short GS answer",
        60,
        "10:00",
        "Write 100 words on one public issue. Give one example and a possible response.",
      )
    }
  } else if (phase === 2 || (next?.type === "Lab" && delta(next.day, d) <= 2)) {
    const k = next?.sub || (own ? pool[n % pool.length] : ["ds", "os", "ddco", "web", "git"][n % 5])
    lab(k)
    task(
      k,
      "Test edge cases & debug",
      45,
      "10:30",
      "Introduce a small error, explain the failure and correct it. Save a verified output.",
    )
    task(
      k,
      "Viva practice",
      30,
      "14:00",
      "Explain your algorithm, one edge case and one possible improvement aloud without notes.",
    )
    task(
      k,
      "Check lab records & batch details",
      20,
      "16:00",
      "Check record signatures, reporting time, room, equipment and permitted software.",
    )
  } else if (phase === 1 || (next && delta(next.day, d) <= 1)) {
    const k = next?.sub || pool[n % pool.length]
    learn(k, n, 45, "08:30")
    task(
      k,
      "Write a timed practice answer",
      60,
      "10:00",
      "Choose the weakest module. Write a complete answer with the diagram or dry run before checking the marking scheme.",
    )
    task(
      k,
      "Mark the paper and fix errors",
      40,
      "14:00",
      "Redo missed steps without notes. Save one mistake in Progress.",
    )
    task(
      k,
      "Recall key points & pack for the exam",
      25,
      "17:00",
      "Close your notes and reproduce three definitions or diagrams. Check your reporting time and ID.",
    )
  } else {
    const k = next?.sub
    const start = pool.length > 5 ? n % pool.length : 0
    const rotated = [...pool.slice(start), ...pool.slice(0, start)]
    const keys = (k ? [k, ...rotated.filter((x) => x !== k)] : rotated).slice(0, 5)
    keys.forEach((key, i) =>
      learn(key, n, [30, 45, 45, 45, 45][i], ["08:30", "09:15", "10:30", "14:00", "16:00"][i]),
    )
  }
  return list
}
export function dayTasks(
  db: DB,
  c: Config,
  exams: Exam[],
  d: string,
  subs: Record<string, Subject>,
): Task[] {
  const saved = db["day:" + d] as Task[] | undefined
  const planned = samples(c, exams, d, subs, db)
  if (!saved) return planned
  return saved
}
export const isOverlap = (a: number, b: number, x: number, y: number) => a < y && x < b
export function conflict(
  t: Task,
  others: Task[],
  camp: { time: string; end: string; title: string }[],
) {
  if (!t.time) return ""
  const start = minutes(t.time),
    end = start + t.min
  if (end > 1440) return "the end of the day"
  return (
    camp.find((b) => isOverlap(start, end, minutes(b.time), minutes(b.end)))?.title ||
    others.find(
      (v) =>
        t.id !== v.id && v.time && isOverlap(start, end, minutes(v.time), minutes(v.time) + v.min),
    )?.title ||
    ""
  )
}
export function streakCount(db: DB, today: string) {
  const days = new Set<string>(
    extract<Session>(db, "log")
      .filter((x) => x.seconds >= 60)
      .map((x) => x.day),
  )
  for (const [key, value] of Object.entries(db))
    if (key.startsWith("day:") && value?.some((x: Task) => x.done)) days.add(key.slice(4))
  let d = days.has(today) ? today : move(today, -1),
    n = 0
  while (days.has(d)) {
    n++
    d = move(d, -1)
  }
  return n
}

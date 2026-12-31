import { baseCourses, paths, weeks, type Subject } from "./content"
import type { DB, Exam } from "./model"

export type Term = { id: string; name: string; starter?: boolean }
export type Goal = (typeof paths)[string] & { target?: string }
export type Milestone = { id: string; title: string; detail: string }

export const allTerms = (db: DB): Term[] =>
  db.terms ||
  Array.from({ length: 8 }, (_, i) => ({
    id: String(i + 1),
    name: "Semester " + (i + 1),
    starter: i === 2,
  }))
export const termId = (db: DB, phase: number): string => db.activeTerm || (phase === 3 ? "4" : "3")
export function termName(db: DB, id: string) {
  return allTerms(db).find((t) => t.id === id)?.name || "Semester " + id
}
export function courseIds(db: DB, id: string, subs: Record<string, Subject>) {
  const builtin = allTerms(db).find((t) => t.id === id)?.starter ? [...baseCourses, "git"] : []
  return [
    ...builtin,
    ...Object.keys(subs).filter((k) => subs[k].custom && (subs[k].term || "4") === id),
  ]
}

export function everyGoal(db: DB): Record<string, Goal> {
  const result: Record<string, Goal> = { ...paths }
  for (const [k, v] of Object.entries(db)) if (k.startsWith("goal:") && v) result[k.slice(5)] = v
  return result
}
export function selectedGoals(db: DB): [string, Goal][] {
  const goals = everyGoal(db)
  const keys: string[] = db.goalOrder || Object.keys(goals)
  return keys.filter((k) => goals[k] && !db.hiddenGoals?.includes(k)).map((k) => [k, goals[k]])
}
export function planWeeks(db: DB): Milestone[] {
  return db.milestones || weeks.map(([title, detail], i) => ({ id: "w" + i, title, detail }))
}
export function topicEdits(db: DB, id: string, before: string[], after: string[]) {
  const edits: DB = {}
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    const index = before.indexOf(after[i])
    edits["mark:" + id + "-" + i] = index === -1 ? null : db["mark:" + id + "-" + index] || null
  }
  return edits
}
export const asList = (value: string) =>
  Array.from(
    new Set(
      value
        .split("\n")
        .map((v) => v.trim())
        .filter(Boolean),
    ),
  )
export const originalNote =
  "Compare your GATE CS and DA scores. Shortlist three programmes, plan an eligible attempt, then build a research project and apply for internships. Check the CGL degree deadline before applying."
export function academicEdit(db: DB) {
  return !!(
    db.activeTerm ||
    db.terms ||
    db.milestones ||
    db.goalOrder ||
    db.hiddenGoals ||
    db.roadmapStart
  )
}

export type GradeRow = { id: string; name: string; cie: string; see: string }
export type GradeRecord = { term?: string; rows: GradeRow[] }

const isRecord = (v: unknown): v is Record<string, any> =>
  !!v && typeof v === "object" && !Array.isArray(v)

export function gradeRows(
  saved: unknown,
  courses: string[],
  subs: Record<string, Subject>,
): GradeRow[] {
  if (isRecord(saved) && Array.isArray(saved.rows)) {
    return saved.rows.map((r: any, i: number) => ({
      id: typeof r?.id === "string" && r.id ? r.id : "row-" + i,
      name: String(r?.name ?? ""),
      cie: String(r?.cie ?? ""),
      see: String(r?.see ?? ""),
    }))
  }
  const legacy = isRecord(saved) ? saved : {}
  return courses.map((k) => ({
    id: k,
    name: subs[k]?.name || k,
    cie: String(legacy[k + "i"] ?? ""),
    see: String(legacy[k + "e"] ?? ""),
  }))
}

export function resetGradeRows(
  current: GradeRow[],
  courses: string[],
  subs: Record<string, Subject>,
): GradeRow[] {
  const byId = new Map(current.map((r) => [r.id, r]))
  return courses.map((k) => {
    const prev = byId.get(k)
    return {
      id: k,
      name: subs[k]?.name || k,
      cie: prev?.cie ?? "",
      see: prev?.see ?? "",
    }
  })
}

export function gradeStats(
  cie: string,
  see: string,
): { needed: number | null; max: number | null; total: number | null } {
  let needed: number | null = null
  let max: number | null = null
  if (cie !== "") {
    const c = Number(cie)
    const n = 2 * (90 - c)
    if (n > 100) max = c + 50
    else needed = n
  }
  const total = cie === "" || see === "" ? null : Number(cie) + Number(see) / 2
  return { needed, max, total }
}

export function formatGradeSummary(value: unknown, nameOf: (id: string) => string): string {
  if (!isRecord(value)) return ""
  if (Array.isArray(value.rows)) {
    const marks: string[] = []
    const names: string[] = []
    for (const r of value.rows as any[]) {
      const label = String(r?.name ?? "").trim() || nameOf(String(r?.id ?? ""))
      if (label) names.push(label)
      if (r?.cie !== "" && r?.cie != null) marks.push(label + " CIE " + r.cie)
      if (r?.see !== "" && r?.see != null) marks.push(label + " SEE " + r.see)
    }
    return (marks.length ? marks : names).join(" · ")
  }
  return Object.entries(value)
    .filter(([, v]) => v !== "" && v != null)
    .map(([k, v]) => nameOf(k.slice(0, -1)) + (k.endsWith("i") ? " CIE " : " SEE ") + v)
    .join(" · ")
}

export type DayScenario = "schedule" | "leave" | "written" | "lab" | "classes" | "custom"
export type CapMode = "mine" | "12h" | "16h" | "20h"
export type BudgetPrefs = {
  sleepMin: number
  personalMin: number
  travelMin: number
  classMin: number
  writtenMin: number
  labMin: number
  capMode: CapMode
}

export const defaultBudgetPrefs: BudgetPrefs = {
  sleepMin: 480,
  personalMin: 240,
  travelMin: 0,
  classMin: 480,
  writtenMin: 210,
  labMin: 180,
  capMode: "20h",
}

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(-2))
const clamp = (value: unknown, fallback: number, min: number, max: number) => {
  const n = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}
const capModes: CapMode[] = ["mine", "12h", "16h", "20h"]

export function normalizeBudgetPrefs(raw: unknown): BudgetPrefs {
  const r = isRecord(raw) ? raw : {}
  const capMode = capModes.includes(r.capMode) ? (r.capMode as CapMode) : defaultBudgetPrefs.capMode
  return {
    sleepMin: clamp(r.sleepMin, defaultBudgetPrefs.sleepMin, 0, 960),
    personalMin: clamp(r.personalMin, defaultBudgetPrefs.personalMin, 0, 960),
    travelMin: clamp(r.travelMin, defaultBudgetPrefs.travelMin, 0, 600),
    classMin: clamp(r.classMin, defaultBudgetPrefs.classMin, 60, 720),
    writtenMin: clamp(r.writtenMin, defaultBudgetPrefs.writtenMin, 30, 600),
    labMin: clamp(r.labMin, defaultBudgetPrefs.labMin, 30, 600),
    capMode,
  }
}

export function scenarioCampusMinutes(
  scenario: Exclude<DayScenario, "custom">,
  scheduled: { time: string; end: string }[],
  exams: Exam[],
  day: string,
  prefs: BudgetPrefs,
): { campusMin: number; start: string; estimated: boolean } {
  if (scenario === "schedule") {
    const campusMin = scheduled.reduce(
      (sum, a) => sum + Math.max(0, toMin(a.end) - toMin(a.time)),
      0,
    )
    return { campusMin, start: scheduled[0]?.time || "09:00", estimated: false }
  }
  if (scenario === "leave") return { campusMin: 0, start: "09:00", estimated: false }
  if (scenario === "classes") return { campusMin: prefs.classMin, start: "09:00", estimated: false }
  const type = scenario === "written" ? "Written" : "Lab"
  const ex = exams.find((e) => e.type === type && e.day >= day)
  if (ex) {
    return {
      campusMin: Math.max(0, toMin(ex.end) - toMin(ex.report)),
      start: ex.report,
      estimated: false,
    }
  }
  return scenario === "written"
    ? { campusMin: prefs.writtenMin, start: "08:30", estimated: true }
    : { campusMin: prefs.labMin, start: "13:00", estimated: true }
}

export function durationBetween(start: string, end: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) return null
  const diff = toMin(end) - toMin(start)
  return diff > 0 ? Math.min(720, diff) : null
}

export function computeTimeBudget(input: {
  sleepMin: number
  personalMin: number
  travelMin: number
  campusMin: number
  idleMin: number
  studyMin: number
  focusLen?: number
  breakLen?: number
}) {
  const campus = Math.max(0, input.campusMin)
  const idle = Math.min(Math.max(0, input.idleMin), campus)
  const study = Math.max(0, input.studyMin)
  const sleep = Math.max(0, input.sleepMin)
  const personal = Math.max(0, input.personalMin)
  const travel = Math.max(0, input.travelMin)
  const activeStudy = campus - idle + study
  const allocated = sleep + campus + travel + personal + study
  const spare = 1440 - allocated
  const awake = Math.max(0, 1440 - sleep)
  const availableWindow = Math.max(0, 1440 - sleep - personal - travel)
  const focusLen = Math.max(1, input.focusLen || 25)
  const breakLen = Math.max(0, input.breakLen ?? 5)
  const blocksFor = (m: number) =>
    m < focusLen ? 0 : Math.floor((m + breakLen) / (focusLen + breakLen))
  const focusBlocks = blocksFor(study)
  const spareBlocks = spare > 0 ? blocksFor(spare) : 0
  const base = Math.max(1440, allocated)
  const segments = {
    sleep: (sleep / base) * 100,
    campus: (campus / base) * 100,
    study: (study / base) * 100,
    life: ((personal + travel) / base) * 100,
    free: (Math.max(0, spare) / base) * 100,
  }
  return {
    idle,
    activeStudy,
    allocated,
    spare,
    awake,
    availableWindow,
    focusLen,
    breakLen,
    focusBlocks,
    spareBlocks,
    segments,
  }
}

export function comparisonCapMinutes(capMode: CapMode, availableWindow: number): number {
  if (capMode === "mine") return availableWindow
  if (capMode === "12h") return 720
  if (capMode === "16h") return 960
  return 1200
}

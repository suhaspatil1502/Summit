import { baseCourses, paths, weeks, type Subject } from "./content"
import type { DB } from "./model"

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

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

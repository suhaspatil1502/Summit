import { getSubjects, duration, type DB, type Task } from "./model"
import { formatGradeSummary, planWeeks } from "./custom"
export interface Row {
  key: string
  day: string
  kind: string
  title: string
  detail: string
  task?: string
}
export function records(db: DB, today: string) {
  const subjects = getSubjects(db)
  const name = (k: string) => subjects[k]?.name || "Personal"
  const rows: Row[] = []
  for (const [key, value] of Object.entries(db)) {
    if (value == null) continue
    const [type, id, taskId] = key.split(":")
    const add = (day: string, kind: string, title: string, detail = "", task?: string) =>
      rows.push({ key, day, kind, title, detail, task })
    switch (type) {
      case "log":
        add(
          value.day,
          "Focus",
          value.label,
          name(value.sub) +
            " · " +
            (value.seconds < 60 ? value.seconds + "s" : duration(value.seconds / 60)),
        )
        break
      case "test":
        add(
          value.day,
          "Score",
          value.title,
          [value.score + "/" + value.max, value.note].filter(Boolean).join(" · "),
        )
        break
      case "error":
        add(value.day, "Mistake", value.note, [name(value.sub), value.fixed].join(" · "))
        break
      case "exam":
        if (value.day < today)
          add(
            value.day,
            "Exam",
            value.title,
            [name(value.sub), value.type, value.notes].filter(Boolean).join(" · "),
          )
        break
      case "notes": {
        const task = db["day:" + id]?.find((t: Task) => t.id === taskId)
        if (value.trim() && id <= today) add(id, "Note", task?.title || "Study note", value)
        break
      }
      case "day":
        if (id <= today)
          for (const t of value as Task[]) {
            if (t.done || (id < today && t.manual))
              add(
                id,
                "Task",
                t.title,
                [name(t.sub), t.done ? "Completed" : "Unfinished", duration(t.min), t.notes]
                  .filter(Boolean)
                  .join(" · "),
                t.id,
              )
          }
        break
      case "mark": {
        if (!value) break
        const milestones = planWeeks(db)
        const n = milestones.findIndex((w) => w.id === id)
        if (n !== -1) {
          add(value, "Roadmap", milestones[n].title, "Week " + (n + 1))
        } else {
          const cut = id.lastIndexOf("-")
          const sub = id.slice(0, cut)
          add(
            value,
            "Topic",
            subjects[sub]?.topics[Number(id.slice(cut + 1))] || "Mastered topic",
            name(sub),
          )
        }
        break
      }
      case "typing":
      case "grades":
      case "attempt": {
        const result = type === "attempt" ? value : { kind: type, value, day: "" }
        if (result.kind === "typing") add(result.day, "Typing", "Typing test", result.value)
        else {
          const text = formatGradeSummary(result.value, name)
          if (text) add(result.day, "Grades", "Grade calculator", text)
        }
      }
    }
  }
  return rows.reverse().sort((a, b) => b.day.localeCompare(a.day))
}

export function latest(db: DB, kind: "grades" | "typing", term?: string) {
  const attempts = Object.entries(db)
    .reverse()
    .filter(([k, v]) => k.startsWith("attempt:") && v?.kind === kind)
  if (kind === "grades" && term) {
    const exact = attempts.find(([, v]) => v.value?.term === term)
    if (exact) return exact[1].value
    const legacy = attempts.find(([, v]) => !v.value?.term)
    if (legacy) return legacy[1].value
    return db[kind]
  }
  return attempts[0] ? attempts[0][1].value : db[kind]
}

export function deletions(db: DB, today: string, entry?: Row) {
  const edits: DB = {}
  if (entry) {
    const { key, task, day } = entry
    if (task) {
      const tasks: Task[] = db[key] || []
      edits[key] =
        day < today
          ? tasks.filter((t) => t.id !== task)
          : tasks.map((t) => (t.id === task ? { ...t, done: false } : t))
    } else edits[key] = null
    return edits
  }
  for (const [key, value] of Object.entries(db)) {
    if (value == null) continue
    const [type, day] = key.split(":")
    if (
      ["log", "test", "error", "typing", "grades", "attempt", "mark"].includes(type) ||
      (type === "exam" && value.day < today) ||
      (type === "notes" && day <= today) ||
      (type === "day" && day < today)
    )
      edits[key] = null
    if (type === "day" && day === today)
      edits[key] = value.map((t: Task) => ({ ...t, done: false }))
    if (type === "timer" && !value.id) edits[key] = null
  }
  return edits
}

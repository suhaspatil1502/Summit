import assert from "node:assert/strict"
import test from "node:test"
import { bank, weeks, paths } from "./content"
import {
  allExams,
  attendance,
  conflict,
  dayKey,
  dayTasks,
  getSubjects,
  initial,
  move,
  phaseFor,
  samples,
  streakCount,
  type Exam,
} from "./model"

const day = "2027-01-01"
const cfg = { ...initial(day), semester: "2027-01-11" }
const subs = getSubjects({})
const paper: Exam = {
  id: "a",
  title: "Maths",
  type: "Written",
  sub: "maths",
  day: "2027-01-04",
  report: "08:30",
  start: "09:00",
  end: "12:00",
  notes: "",
}
const lab: Exam = {
  id: "b",
  title: "Data structures",
  type: "Lab",
  sub: "ds",
  day: "2027-01-08",
  report: "13:00",
  start: "13:30",
  end: "16:00",
  notes: "",
}
const exams = allExams({ "exam:b": lab, "exam:a": paper })

test("The study day changes at midnight in India", () => {
  assert.equal(dayKey(Date.parse("2026-12-31T18:29:59Z")), "2026-12-31")
  assert.equal(dayKey(Date.parse("2026-12-31T18:30:00Z")), day)
})
test("Study leave starts with five exercises and no classes", () => {
  const list = samples(cfg, [], day, subs, {})
  assert.equal(list.length, 5)
  assert.equal(
    list.reduce((n, t) => n + t.min, 0),
    210,
  )
  assert.equal(list[0].title, "Sets & Venn diagrams")
  assert.equal(attendance(cfg, exams, day).length, 0)
  assert(list.every((t) => t.drill && !conflict(t, list, [])))
})
test("Exam days block reporting to finish, then the lab gets priority", () => {
  assert.deepEqual(exams, [paper, lab])
  assert.equal(phaseFor(cfg, exams, paper.day), 1)
  assert.equal(phaseFor(cfg, exams, "2027-01-05"), 2)
  assert.equal(phaseFor(cfg, exams, lab.day), 2)
  assert.deepEqual(attendance(cfg, exams, lab.day), [
    { time: "13:00", end: "16:00", title: lab.title },
  ])
  assert(samples(cfg, exams, "2027-01-07", subs, {}).every((t) => t.sub === lab.sub))
})
test("Semester 4 starts with classes from 9 to 5, optional Saturdays and free Sundays", () => {
  const classes = attendance(cfg, exams, cfg.semester)
  assert.equal(phaseFor(cfg, exams, cfg.semester), 3)
  assert.deepEqual(classes, [{ time: "09:00", end: "17:00", title: "Semester 4 classes" }])
  const activity = { id: "q", title: "Test", sub: "ds", time: "08:30", min: 30 }
  assert.equal(conflict(activity, [], classes), "")
  assert.equal(conflict({ ...activity, min: 31 }, [], classes), classes[0].title)
  assert.equal(attendance(cfg, exams, "2027-01-16").length, 0)
  assert.equal(attendance({ ...cfg, sat: true }, exams, "2027-01-16").length, 1)
  assert.equal(attendance({ ...cfg, sat: true }, exams, "2027-01-17").length, 0)
})
test("All 12 weeks avoid overlaps with class and other tasks", () => {
  assert.equal(weeks.length, 12)
  for (const sat of [true, false]) {
    const config = { ...cfg, sat }
    for (let i = 0; i < 7 * weeks.length; i++) {
      const d = move(cfg.semester, i),
        tasks = samples(config, exams, d, subs, {}),
        campus = attendance(config, exams, d)
      assert(tasks.length)
      for (const task of tasks)
        assert.equal(conflict(task, tasks, campus), "", task.title + " on " + d)
    }
  }
})
test("Manual edits survive plan generation and a completed task extends the streak", () => {
  const custom = [{ id: "1", title: "Revisit mistakes", min: 20, sub: "ds", done: true }]
  const db = { ["day:" + day]: custom, "log:prev": { day: move(day, -1), seconds: 75 } }
  assert.deepEqual(dayTasks(db, cfg, exams, day, subs), custom)
  assert.equal(streakCount(db, day), 2)
})
test("Every practice question has a solution and every roadmap has milestones", () => {
  for (const list of Object.values(bank)) for (const row of list) assert(row[0] && row[1] && row[2])
  assert.equal(Object.keys(paths).length, 7)
  for (const path of Object.values(paths)) assert(path.tasks.length)
})

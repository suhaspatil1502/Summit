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

import { readFileSync, existsSync } from "node:fs"
import { runInNewContext } from "node:vm"
import {
  createProfile,
  hasLegacy,
  unlock,
  persist,
  restoreProfile,
  seal,
  mergeRecords,
} from "./vault"
import { latest, records, deletions } from "./recordList"

function memoryStore(): Storage {
  const m = new Map<string, string>()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      m.set(k, v)
    },
    removeItem: (k) => {
      m.delete(k)
    },
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size
    },
  }
}
test("Profiles require the correct login, protect stored work and stay separate", async () => {
  const store = memoryStore()
  const p = await createProfile(store, "Student One", "test phrase one", day)
  const q = await createProfile(store, "Student Two", "test phrase two", day)
  await persist(store, p, { first: day, "notes:sample": "sample private note" })
  assert(!store.getItem(p.address)!.includes("sample private note"))
  assert(!store.getItem(p.address)!.includes("test phrase one"))
  assert.equal(
    (await unlock(store, " student ONE ", "test phrase one")).data["notes:sample"],
    "sample private note",
  )
  assert.equal((await unlock(store, q.name, "test phrase two")).data["notes:sample"], undefined)
  await assert.rejects(unlock(store, p.name, "wrong password"))
  await assert.rejects(createProfile(store, "Student one", "different name", day))
  const other = await unlock(store, p.name, "test phrase one")
  await persist(store, p, { first: day, typing: "70 WPM" })
  await assert.rejects(persist(store, other, { first: day }), /another tab/)
  assert.equal(store.getItem(p.address), p.raw)
})
test("Earlier records move by choice only. A backup restores with the original login and cannot replace existing work", async () => {
  const store = memoryStore()
  store.setItem("summit-planner-v1", JSON.stringify({ first: day, typing: "90 WPM" }))
  store.setItem("summit-planner-v1-timer", JSON.stringify({ id: "clock" }))
  assert(hasLegacy(store))
  const empty = await createProfile(store, "Different", "sample test", day)
  assert.equal(empty.data.typing, undefined)
  assert(hasLegacy(store))
  const profile = await createProfile(store, "Earlier", "sample password", day, true)
  assert(!hasLegacy(store))
  assert.equal(profile.data.timer.id, "clock")
  const copy = await seal(profile, profile.data)
  const other = memoryStore()
  await assert.rejects(restoreProfile(other, "Earlier", "incorrect", copy))
  assert.equal(other.length, 0)
  const restored = await restoreProfile(other, "Earlier", "sample password", copy)
  assert.deepEqual(restored.data, profile.data)
  await assert.rejects(restoreProfile(other, "Earlier", "sample password", copy), /already in use/)
})
test("History covers all dates and deletion affects only its record or the chosen profile's past", () => {
  const old = move(day, -300),
    future = move(day, 4)
  const db = {
    first: old,
    config: cfg,
    "course:demo": { name: "Demo", topics: ["Lesson"] },
    ["day:" + day]: [{ id: "live", title: "Live", sub: "ds", min: 5, done: true }],
    ["day:" + old]: [{ id: "past", title: "Past", sub: "ds", min: 5, done: true }],
    ["day:" + future]: [{ id: "next", title: "Later", sub: "ds", min: 5 }],
    ["notes:" + day + ":live"]: "Today’s note",
    ["notes:" + future + ":next"]: "Future note",
    "exam:old": { day: old, title: "Earlier paper" },
    "exam:next": { day: future, title: "Upcoming paper" },
    "log:l": { day: old, seconds: 78, label: "Focus", sub: "ds" },
    "test:t": { day, score: 48, max: 50, title: "Quiz" },
    "error:m": { day, sub: "ds", note: "Mistake", fixed: "Review" },
    "mark:w0": old,
    "mark:demo-0": day,
    "attempt:1": { day, kind: "typing", value: "52 WPM" },
    "attempt:2": { day, kind: "typing", value: "61 WPM" },
    "attempt:3": { day, kind: "grades", value: { dsi: "45" } },
    typing: "12 WPM",
    grades: { dse: "89" },
  }
  const rows = records(db, day)
  assert.equal(rows.length, 14)
  assert(rows.some((r) => r.title === "Lesson"))
  assert(rows.some((r) => r.day === old))
  assert.equal(latest(db, "typing"), "61 WPM")
  const partial = mergeRecords(
    db,
    deletions(
      db,
      day,
      rows.find((r) => r.key === "attempt:2"),
    ),
  )
  assert.equal(latest(partial, "typing"), "52 WPM")
  assert.equal(records(partial, day).length, rows.length - 1)
  const clean = mergeRecords(db, deletions(db, day))
  assert.equal(records(clean, day).length, 0)
  assert.equal(clean["day:" + day][0].done, false)
  assert.equal(streakCount(clean, day), 0)
  assert(
    clean["course:demo"] &&
      clean.config &&
      clean["exam:next"] &&
      clean["day:" + future] &&
      clean["notes:" + future + ":next"],
  )
})
test("Manifest icon sizes match and the offline worker only serves this project", async () => {
  const manifest = JSON.parse(readFileSync("manifest.webmanifest", "utf8"))
  assert.equal(manifest.scope, "./")
  assert.equal(manifest.start_url, "./")
  assert.equal(manifest.display, "standalone")
  for (const icon of manifest.icons) {
    const bytes = readFileSync(icon.src)
    assert.equal(icon.sizes, bytes.readUInt32BE(16) + "x" + bytes.readUInt32BE(20))
  }
  const scope = "https://example.test/Summit/"
  const files: string[] = [],
    removed: string[] = []
  const handlers: any = {}
  let done: Promise<any>
  const cache = {
    addAll: async (reqs: Request[]) => reqs.forEach((r) => files.push(r.url)),
    match: (url: string) => url,
  }
  runInNewContext(readFileSync("sw.js", "utf8"), {
    self: {
      registration: { scope },
      skipWaiting: () => {},
      clients: { claim: () => {} },
      addEventListener: (type: string, fn: any) => (handlers[type] = fn),
    },
    URL,
    Request,
    Response,
    caches: {
      open: () => cache,
      keys: () => ["unrelated", "summit-static:" + scope + ":old"],
      delete: (key: string) => removed.push(key),
    },
    fetch: async () => {
      throw Error("Offline")
    },
  })
  const waitUntil = (p: Promise<any>) => {
    done = p
  }
  handlers.install({ waitUntil })
  await done
  assert(files.length >= 12)
  for (const url of files)
    assert(url.startsWith(scope) && existsSync(url.slice(scope.length).split("?")[0]), url)
  const index = readFileSync("index.html", "utf8")
  for (const match of index.matchAll(/(?:href|src)="\.\/([^"]+)"/g))
    assert(files.includes(scope + match[1]), match[1])
  handlers.activate({ waitUntil })
  await done
  assert.deepEqual(removed, ["summit-static:" + scope + ":old"])
  handlers.fetch({
    request: { method: "GET", mode: "navigate", url: scope + "?from=home" },
    respondWith: waitUntil,
  })
  assert.equal(await done, scope + "index.html")
  handlers.fetch({
    request: { method: "GET", url: "https://example.test/other/" },
    respondWith: () => assert.fail(),
  })
})

import {
  allTerms,
  courseIds,
  selectedGoals,
  planWeeks,
  topicEdits,
  termName,
  gradeRows,
  resetGradeRows,
  gradeStats,
  formatGradeSummary,
  defaultBudgetPrefs,
  normalizeBudgetPrefs,
  scenarioCampusMinutes,
  durationBetween,
  computeTimeBudget,
  comparisonCapMinutes,
} from "./custom"
test("Students can add a semester, use its courses and keep earlier Semester 4 subjects", () => {
  const db = {
    terms: [...allTerms({}), { id: "spring", name: "Spring term" }],
    activeTerm: "spring",
    "course:art": {
      custom: true,
      term: "spring",
      name: "Drawing",
      topics: ["Sketching", "Rendering"],
    },
    "course:old": { custom: true, name: "Older subject", topics: ["An earlier subject"] },
    "mark:art-0": day,
  }
  const subs = getSubjects(db)
  assert.equal(allTerms(db).length, 9)
  assert.equal(termName(db, "spring"), "Spring term")
  assert.deepEqual(courseIds(db, "spring", subs), ["art"])
  assert.deepEqual(courseIds(db, "4", subs), ["old"])
  assert.equal(courseIds(db, "3", subs).length, 6)
  assert.equal(dayTasks(db, initial(day), [], day, subs)[0].title, "Rendering")
  const reordered = mergeRecords(
    db,
    topicEdits(db, "art", ["Sketching", "Rendering"], ["Rendering", "Sketching"]),
  )
  assert.equal(reordered["mark:art-1"], day)
  assert.equal(reordered["mark:art-0"], undefined)
})
test("Roadmap changes drive class-day suggestions and week history follows its milestone", () => {
  const d = "2027-01-11"
  const db = {
    first: d,
    activeTerm: "6",
    roadmapStart: d,
    "course:ml": { custom: true, term: "6", name: "Applied ML", topics: ["Train a model"] },
    "goal:career": {
      title: "New job",
      tasks: ["Practice an interview"],
      icon: "Bookmark",
      color: "#fff",
      links: [],
    },
    goalOrder: ["career", "gate"],
    hiddenGoals: ["gate"],
    milestones: [
      { id: "week-a", title: "Set up", detail: "Prepare a notebook" },
      { id: "week-b", title: "Practice", detail: "Run a mock interview" },
    ],
    "mark:week-b": d,
  }
  assert.deepEqual(
    selectedGoals(db).map(([k]) => k),
    ["career"],
  )
  assert.equal(planWeeks(db).length, 2)
  const instruction = { ...initial(d), phase: 3, semester: d }
  const tasks = dayTasks(db, instruction, [], d, getSubjects(db))
  assert.deepEqual(
    tasks.map((t) => t.title),
    ["Set up", "Train a model"],
  )
  const reordered = { ...db, milestones: [...db.milestones].reverse() }
  assert.equal(records(reordered, d)[0].title, "Practice")
  assert.equal(records(reordered, d)[0].detail, "Week 1")
  assert.equal(dayTasks(reordered, instruction, [], d, getSubjects(reordered))[0].title, "Practice")
  assert.equal(mergeRecords(db, deletions(db, d)).milestones.length, 2)
})
test("Grade calculator supports dynamic subjects, legacy marks, summaries and per-term history", () => {
  const legacy = { dsi: "45", dse: "90", mathsi: "38" }
  assert.deepEqual(gradeRows(legacy, ["ds", "maths"], subs), [
    { id: "ds", name: "Data Structures", cie: "45", see: "90" },
    { id: "maths", name: "Mathematics", cie: "38", see: "" },
  ])
  const saved = {
    term: "3",
    rows: [
      { id: "ds", name: "DSA Honors", cie: "42.5", see: "95" },
      { id: "extra", name: "Linear Algebra", cie: "35", see: "" },
    ],
  }
  assert.deepEqual(gradeRows(saved, ["ds", "maths"], subs), saved.rows)
  assert.deepEqual(resetGradeRows(saved.rows, ["ds", "maths"], subs), [
    { id: "ds", name: "Data Structures", cie: "42.5", see: "95" },
    { id: "maths", name: "Mathematics", cie: "", see: "" },
  ])
  assert.deepEqual(gradeStats("", ""), { needed: null, max: null, total: null })
  assert.deepEqual(gradeStats("42.5", "95"), { needed: 95, max: null, total: 90 })
  assert.deepEqual(gradeStats("39", ""), { needed: null, max: 89, total: null })
  assert.deepEqual(gradeStats("45", "85.5"), { needed: 90, max: null, total: 87.75 })
  assert.equal(
    formatGradeSummary(saved, (id) => subs[id]?.name || "Personal"),
    "DSA Honors CIE 42.5 · DSA Honors SEE 95 · Linear Algebra CIE 35",
  )
  assert.equal(
    formatGradeSummary(
      { term: "3", rows: [{ id: "extra", name: "Ethics", cie: "", see: "" }] },
      (id) => subs[id]?.name || "Personal",
    ),
    "Ethics",
  )
  const db = {
    "attempt:1": { day, kind: "grades", value: { dsi: "40" } },
    "attempt:2": { day, kind: "grades", value: saved },
    "attempt:3": {
      day,
      kind: "grades",
      value: { term: "4", rows: [{ id: "ml", name: "ML", cie: "48", see: "" }] },
    },
  }
  assert.deepEqual(latest(db, "grades", "3"), saved)
  assert.deepEqual(latest(db, "grades", "4"), db["attempt:3"].value)
  assert.deepEqual(latest(db, "grades", "5"), db["attempt:1"].value)
  const history = records(db, day)
  assert.equal(history.length, 3)
  assert(history.some((r) => r.detail.includes("DSA Honors CIE 42.5")))
  const removed = mergeRecords(
    db,
    deletions(
      db,
      day,
      history.find((r) => r.key === "attempt:2"),
    ),
  )
  assert.deepEqual(latest(removed, "grades", "3"), db["attempt:1"].value)
})
test("Time budget controls calculate scenarios, clock windows, focus blocks and overbooking", () => {
  assert.deepEqual(normalizeBudgetPrefs(null), defaultBudgetPrefs)
  assert.deepEqual(
    normalizeBudgetPrefs({ sleepMin: 1200, personalMin: -10, travelMin: 90, capMode: "bad" }),
    {
      ...defaultBudgetPrefs,
      sleepMin: 960,
      personalMin: 0,
      travelMin: 90,
      capMode: "20h",
    },
  )
  const prefs = { ...defaultBudgetPrefs, classMin: 420, writtenMin: 240, labMin: 150 }
  assert.deepEqual(
    scenarioCampusMinutes("schedule", [{ time: "09:00", end: "15:00" }], exams, day, prefs),
    { campusMin: 360, start: "09:00", estimated: false },
  )
  assert.deepEqual(scenarioCampusMinutes("leave", [], exams, day, prefs), {
    campusMin: 0,
    start: "09:00",
    estimated: false,
  })
  assert.deepEqual(scenarioCampusMinutes("written", [], exams, day, prefs), {
    campusMin: 210,
    start: "08:30",
    estimated: false,
  })
  assert.deepEqual(scenarioCampusMinutes("lab", [], [], day, prefs), {
    campusMin: 150,
    start: "13:00",
    estimated: true,
  })
  assert.deepEqual(scenarioCampusMinutes("classes", [], exams, day, prefs), {
    campusMin: 420,
    start: "09:00",
    estimated: false,
  })
  assert.equal(durationBetween("09:00", "17:00"), 480)
  assert.equal(durationBetween("08:00", "23:00"), 720)
  assert.equal(durationBetween("17:00", "09:00"), null)
  assert.equal(durationBetween("bad", "17:00"), null)

  const open = computeTimeBudget({
    sleepMin: 480,
    personalMin: 180,
    travelMin: 60,
    campusMin: 360,
    idleMin: 60,
    studyMin: 115,
    focusLen: 25,
    breakLen: 5,
  })
  assert.equal(open.activeStudy, 415)
  assert.equal(open.awake, 960)
  assert.equal(open.availableWindow, 720)
  assert.equal(open.spare, 245)
  assert.equal(open.focusBlocks, 4)
  assert.equal(open.spareBlocks, 8)
  const pctSum =
    open.segments.sleep +
    open.segments.campus +
    open.segments.study +
    open.segments.life +
    open.segments.free
  assert(Math.abs(pctSum - 100) < 1e-9)

  const over = computeTimeBudget({
    sleepMin: 480,
    personalMin: 240,
    travelMin: 120,
    campusMin: 480,
    idleMin: 900,
    studyMin: 240,
  })
  assert.equal(over.idle, 480)
  assert.equal(over.activeStudy, 240)
  assert.equal(over.spare, -120)
  assert.equal(over.spareBlocks, 0)
  assert.equal(over.segments.free, 0)
  assert(
    over.segments.sleep + over.segments.campus + over.segments.study + over.segments.life <=
      100.0001,
  )

  assert.equal(comparisonCapMinutes("mine", open.availableWindow), 720)
  assert.equal(comparisonCapMinutes("12h", open.availableWindow), 720)
  assert.equal(comparisonCapMinutes("16h", open.availableWindow), 960)
  assert.equal(comparisonCapMinutes("20h", open.availableWindow), 1200)
})

import { loopMs, paintSky, peak, valley } from "./sky"

test("Both pixel scenes line up after a loop, animate, and can resume from a frozen frame", () => {
  for (const scene of [peak, valley]) {
    function frame(time: number) {
      const pixels: number[][] = []
      const context = {
        clearRect: (...bounds: number[]) => {
          assert.deepEqual(bounds, [0, 0, scene.width, scene.height])
        },
        fillRect: (...box: number[]) => pixels.push(box),
        createRadialGradient: () => ({ addColorStop() {} }),
      }
      paintSky(context as unknown as CanvasRenderingContext2D, scene, time)
      assert(pixels.length > 0)
      assert(pixels.flat().every(Number.isFinite))
      return pixels
    }
    const start = frame(0)
    assert.notDeepEqual(start, frame(2000))
    assert.deepEqual(start, frame(0))
    assert.deepEqual(start, frame(loopMs))
  }
})

import { createImpact, duration } from "./impact.js"

test("The asteroid breaks into the form, reveals the underlying page and can replay", () => {
  type Box = [number, number, number, number]
  const cutouts: Box[] = []
  const outlines: Box[] = []
  let pixels = 0
  function surface(width: number, height: number) {
    const gradient = () => ({ addColorStop() {} })
    const ctx = {
      canvas: { width, height },
      createLinearGradient: gradient,
      createRadialGradient: gradient,
      clearRect(...box: Box) { cutouts.push(box) },
      roundRect(x: number, y: number, w: number, h: number) { outlines.push([x, y, w, h]) },
      fillRect(x: number, y: number) {
        assert(Number.isFinite(x + y))
        pixels++
      },
      beginPath() {}, fill() {}, stroke() {}, drawImage() {},
    }
    return { width, height, getContext: () => ctx }
  }
  for (const [width, height] of [[286, 619], [609, 430]]) {
    const area = { x: 0, y: 0, w: width, h: height, r: 0 }
    const field = { x: 25, y: 150, w: 215, h: 35, r: 8 }
    const scene = createImpact(surface(width, height), surface, null)
    scene.setLayout({ panel: area, fields: [field] })
    function draw(time: number) {
      pixels = 0
      outlines.length = cutouts.length = 0
      scene.paint(time)
      return pixels
    }
    const logo = draw(0.65)
    assert(logo > 0)
    assert(draw(1.7) > logo)
    assert(draw(2) > logo)
    assert.equal(outlines.length, 0)
    draw(3.32)
    assert.deepEqual(outlines[1], [field.x, field.y, field.w, field.h])
    draw(4)
    assert(cutouts.length > 10)
    assert.equal(draw(duration), 0)
    assert.deepEqual(cutouts, [[0, 0, width, height]])
    assert.equal(draw(0.65), logo)
  }
})

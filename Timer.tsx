import { useState, useRef, useEffect } from "react"
import { dayKey, uid, type Task, type Session } from "./model"
import { Play, Pause, Maximize2, RotateCcw, ChevronDown, Check, Timer } from "lucide-react"
const modes = ["Focus", "Short break", "Long break"]
type Clock = {
  mode: number
  length: number
  left: number
  end: number
  task: Task | null
  id: string
}
export function useTimer(
  id: string,
  lengths: number[],
  record: (a: Session) => void,
  notify: (m: string) => void,
) {
  const fresh = (mode = 0, task: Task | null = null): Clock => ({
    mode,
    length: lengths[mode] * 60,
    left: lengths[mode] * 60,
    end: 0,
    task,
    id: "",
  })
  const [timer, set] = useState<Clock>(fresh()),
    [now, tick] = useState(0)
  const key = id + "-timer"
  const current = useRef(timer)
  const save = (t: Clock) => {
    current.current = t
    set(t)
    tick(Date.now())
    try {
      localStorage.setItem(key, JSON.stringify(t))
    } catch {}
  }
  function log(t: Clock, sec: number) {
    if (t.mode === 0 && sec > 0 && t.id)
      record({
        id: t.id,
        day: dayKey(t.end || Date.now()),
        sub: t.task?.sub || "other",
        label: t.task?.title || "Focus session",
        seconds: sec,
      })
  }
  function pulse() {
    const t = current.current
    if (!t.end) return
    const now = Date.now()
    if (t.end <= now) {
      save(fresh(t.mode === 0 ? 1 : 0, t.task))
      log(t, t.length)
      notify(
        t.mode === 0
          ? "Focus session saved. Take a short break."
          : "Break finished. Ready to focus?",
      )
    } else tick(now)
  }
  useEffect(() => {
    try {
      const recover = JSON.parse(localStorage.getItem(key) || "null")
      if (recover) {
        save(recover)
        pulse()
      }
    } catch {}
  }, [key])
  useEffect(() => {
    if (!timer.end) return
    const iv = setInterval(pulse, 400)
    const onVisible = () => {
      if (!document.hidden) pulse()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearInterval(iv)
      document.removeEventListener("visibilitychange", onVisible)
    }
  })
  useEffect(() => {
    if (!current.current.id) save(fresh(current.current.mode, current.current.task))
  }, [lengths.join(",")])
  const remaining = (t: Clock) =>
    t.end ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : t.left
  const left = timer.end ? Math.max(0, Math.ceil((timer.end - now) / 1000)) : timer.left
  const text =
    String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0")
  const launch = (task: Task | null, mode = 0) => {
    const t = fresh(mode, task)
    save({ ...t, id: uid(), end: Date.now() + t.length * 1000 })
  }
  const finish = () => {
    const t = current.current,
      sec = t.length - remaining(t)
    log({ ...t, end: 0 }, sec)
    save(fresh(0, t.task))
    if (t.mode === 0 && sec > 0) notify("Focus time saved")
  }
  return {
    timer,
    text,
    left,
    active: !!timer.id,
    finish,
    run(task: Task | null) {
      if (timer.id && timer.task?.id === task?.id && timer.mode === 0) {
        if (!timer.end) save({ ...timer, end: Date.now() + timer.left * 1000 })
        return
      }
      if (timer.id) finish()
      launch(task)
    },
    toggle(task: Task | null) {
      if (timer.end) save({ ...timer, end: 0, left: remaining(timer) })
      else if (timer.id) save({ ...timer, end: Date.now() + timer.left * 1000 })
      else launch(task, timer.mode)
    },
    reset() {
      save(fresh(timer.mode, timer.task))
    },
    mode(m: number) {
      if (timer.mode === m) return
      if (timer.id) finish()
      save(fresh(m, timer.task))
    },
    select(t: Task | null) {
      save(fresh(timer.mode, t))
    },
  }
}
export function TimerPanel({
  ctl,
  tasks,
  expand,
  large = false,
}: {
  ctl: ReturnType<typeof useTimer>
  tasks: Task[]
  expand: () => void
  large?: boolean
}) {
  const { timer, text, left, active } = ctl
  const selected = active
    ? timer.task
    : tasks.find((t) => t.id === timer.task?.id && !t.done) || tasks.find((t) => !t.done) || null
  const options = tasks.filter((t) => !t.done || t.id === selected?.id)
  if (selected && !options.find((t) => t.id === selected.id)) options.unshift(selected)
  return (
    <div className={"panel timer-panel" + (large ? " big" : "")} id={large ? "big-timer" : "timer"}>
      <div className="panel-top">
        <h2>
          <Timer size={21} className="violet" />
          Focus timer
        </h2>
        {!large && (
          <button className="icon" onClick={expand} aria-label="Expand timer">
            <Maximize2 size={18} />
          </button>
        )}
      </div>
      <div className="seg timer-modes">
        {modes.map((v, i) => (
          <button
            key={v}
            aria-pressed={timer.mode === i}
            className={timer.mode === i ? "chosen" : ""}
            onClick={() => ctl.mode(i)}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="timer-face" data-break={timer.mode > 0}>
        <svg viewBox="0 0 240 240" aria-hidden="true">
          <defs>
            <linearGradient id={large ? "lg" : "reg"} x2="1" y2="1">
              <stop stopColor={timer.mode ? "#98f8de" : "#c8b5ff"} />
              <stop offset="1" stopColor={timer.mode ? "#58bfb5" : "#8a70fb"} />
            </linearGradient>
          </defs>
          <circle cx={120} cy={120} r={111} stroke="#292b40" strokeWidth={8} fill="none" />
          <circle
            className="arc"
            cx={120}
            cy={120}
            r={111}
            stroke={"url(#" + (large ? "lg" : "reg") + ")"}
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 111}
            strokeDashoffset={2 * Math.PI * 111 * (1 - left / timer.length)}
            transform="rotate(-90 120 120)"
            strokeWidth={8}
            fill="none"
          />
          {Array.from({ length: 60 }, (_, i) => (
            <line
              key={i}
              x1={120}
              x2={120}
              y1={21}
              y2={i % 5 ? 24 : 28}
              stroke={i % 5 ? "#393954" : "#605c83"}
              strokeWidth={1.2}
              transform={"rotate(" + 6 * i + " 120 120)"}
            />
          ))}
        </svg>
        <div className="digits">
          <strong>{text}</strong>
          <span>
            {timer.end
              ? timer.mode
                ? "Resting"
                : "Focusing"
              : active
                ? "Paused"
                : timer.mode
                  ? modes[timer.mode]
                  : "Focus"}
          </span>
        </div>
      </div>
      <label className="timer-task">
        <span className="dot" />
        <span className="truncate">{selected?.title || "Free focus"}</span>
        {!active && options.length > 0 && (
          <>
            <ChevronDown size={16} />
            <select
              aria-label="Select focus task"
              value={selected?.id || ""}
              onChange={(e) => ctl.select(tasks.find((t) => t.id === e.target.value) || null)}
            >
              {options.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </>
        )}
      </label>
      <div className="timer-controls">
        <button className="primary" onClick={() => ctl.toggle(selected)}>
          {timer.end ? (
            <Pause size={17} fill="currentColor" />
          ) : (
            <Play size={17} fill="currentColor" />
          )}
          {timer.end ? "Pause" : active ? "Resume" : timer.mode ? "Start break" : "Start focus"}
        </button>
        {active && timer.mode === 0 && (
          <button
            className="square"
            onClick={ctl.finish}
            aria-label="Finish and log elapsed time"
            title="Finish and log elapsed time"
          >
            <Check size={20} />
          </button>
        )}
        <button
          className="square"
          onClick={() => {
            if (!active || confirm("Reset without logging this session?")) ctl.reset()
          }}
          title="Reset timer"
          aria-label="Reset timer"
        >
          <RotateCcw size={18} />
        </button>
      </div>
    </div>
  )
}

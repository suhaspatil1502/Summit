import { useEffect, useRef, useState, type ReactNode } from "react"
import { Pause, Play, RotateCcw } from "lucide-react"
import { paintSky, peak, valley } from "./sky"

const wideQuery = "(max-width: 820px)"
const quietQuery = "(prefers-reduced-motion: reduce)"

export function ReplayIntro({ compact = false }: { compact?: boolean }) {
  return (
    <button
      className={compact ? "gate-replay" : "summit-replay"}
      type="button"
      title="Replay intro"
      aria-label="Replay intro"
      onClick={() => window.dispatchEvent(new Event("summit:replay-intro"))}
    >
      {compact ? <RotateCcw size={17} aria-hidden /> : "▶ Replay intro"}
    </button>
  )
}

// A single pixel grid for the lettering, including the stepped lavender shadow.
function Wordmark() {
  return (
    <div className="gate-wordmark">
      <svg viewBox="0 0 51 13" role="img" aria-label="Summit" shapeRendering="crispEdges">
        <defs>
          <path
            id="summit-letters"
            fillRule="evenodd"
            d="M1 1h7v1h1v2H6V3H3v2h5v1h1v4H8v1H1v-1H0V8h3v1h3V7H1V6H0V2h1Z
             M10 4h3v5h2V4h3v7h-3v-1h-1v1h-3v-1h-1Z
             M19 4h4v1h1V4h4v1h1v6h-2V6h-2v5h-2V6h-2v5h-2Z
             M30 4h4v1h1V4h4v1h1v6h-2V6h-2v5h-2V6h-2v5h-2Z
             M41 4h3v7h-3Z
             M46 2h3v2h2v2h-2v3h2v2h-4v-1h-1V6h-1V4h1Z"
          />
        </defs>
        <use href="#summit-letters" y="2" fill="#6232e3" />
        <use href="#summit-letters" y="1" fill="#b69aff" />
        <use href="#summit-letters" fill="#fffbff" />
        <path fill="#ffdf8e" d="M42 0h1v1h1v1h-1v1h-1V2h-1V1h1Z" />
      </svg>
      <span>Study planner</span>
    </div>
  )
}

export default function LoginScene({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const timer = useRef(0)
  const [paused, setPaused] = useState(() => window.matchMedia(quietQuery).matches)

  useEffect(() => {
    const quiet = window.matchMedia(quietQuery)
    const update = () => setPaused(quiet.matches)
    quiet.addEventListener?.("change", update)
    return () => quiet.removeEventListener?.("change", update)
  }, [])

  useEffect(() => {
    const surface = canvas.current
    const context = surface?.getContext("2d")
    if (!surface || !context) return
    const wide = window.matchMedia(wideQuery)
    const root = document.getElementById("root")
    let layout = wide.matches ? valley : peak
    let visible = true
    let frame = 0,
      last = 0
    function draw(now: number) {
      // Cap the pixel animation at 24 fps and freeze its clock under the intro.
      if (!last || now - last >= 1000 / 24) {
        if (last) timer.current += Math.min(100, now - last)
        paintSky(context, layout, timer.current)
        last = now
      }
      frame = requestAnimationFrame(draw)
    }
    function resume() {
      cancelAnimationFrame(frame)
      last = 0
      if (!paused && !document.hidden && visible && !root?.inert)
        frame = requestAnimationFrame(draw)
    }
    function resize() {
      layout = wide.matches ? valley : peak
      surface.width = layout.width
      surface.height = layout.height
      paintSky(context, layout, timer.current)
    }
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            resume()
          })
    observer?.observe(surface)
    const intro = new MutationObserver(resume)
    if (root) intro.observe(root, { attributes: true, attributeFilter: ["inert"] })
    document.addEventListener("visibilitychange", resume)
    wide.addEventListener?.("change", resize)
    resize()
    resume()
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      intro.disconnect()
      wide.removeEventListener?.("change", resize)
      document.removeEventListener("visibilitychange", resume)
    }
  }, [paused])

  const action = paused ? "Play animation" : "Pause animation"
  return (
    <div className="gate-scene">
      <div className="gate-art" aria-hidden="true">
        <picture>
          <source media={wideQuery} srcSet="./night-valley.webp" />
          <img src="./night-peak.webp" alt="" width={1122} height={1402} />
        </picture>
        <canvas ref={canvas} />
      </div>
      <Wordmark />
      <div className="gate-controls">
        <ReplayIntro compact />
        <button
          type="button"
          aria-label={action}
          title={action}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? (
            <Play size={16} fill="currentColor" aria-hidden />
          ) : (
            <Pause size={16} fill="currentColor" aria-hidden />
          )}
        </button>
      </div>
      {children}
    </div>
  )
}

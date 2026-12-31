import { createImpact, duration } from "./impact.js?v=1"

const root = document.getElementById("root")
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
const icon = new Image()
icon.src = "./icon-192.png"
let playing = false

function surface(width, height) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas
}

// Only measure the borders. The real, still-mounted form is revealed through
// the canvas, so text, autofill and keyboard state never enter the renderer.
function measurements(canvas) {
  const sx = canvas.width / canvas.clientWidth
  const sy = canvas.height / canvas.clientHeight
  const box = (el, r) => {
    const b = el.getBoundingClientRect()
    return {
      x: b.left * sx,
      y: b.top * sy,
      w: b.width * sx,
      h: b.height * sy,
      r: minRadius(b, r) * sx,
    }
  }
  const minRadius = (b, r) => Math.min(r, b.width / 2, b.height / 2)
  const card = root.querySelector(".gate-panel")
  if (!card) {
    // A replay from inside the planner returns to the current page.
    return { panel: { x: 0, y: 0, w: canvas.width, h: canvas.height, r: 0 }, fields: [] }
  }
  const art = card.querySelector(".gate-scene")
  const fields = card.querySelectorAll(
    ".gate-switch, .gate-input, .gate-side form > .primary, .gate-guest, .gate-side input[type=file], .gate-side input[name=repeat]",
  )
  return {
    panel: box(card, parseFloat(getComputedStyle(card).borderRadius) || 0),
    art: art ? box(art, 0) : null,
    fields: Array.from(fields).map((el) => box(el, 11)),
  }
}

function playIntro() {
  if (playing || !root) return
  playing = true
  const previousFocus = document.activeElement
  const wasInert = root.inert
  const overlay = document.createElement("div")
  overlay.className = "summit-cinema"
  overlay.setAttribute("role", "dialog")
  overlay.setAttribute("aria-modal", "true")
  overlay.setAttribute("aria-label", "Summit introduction")
  const canvas = surface(1, 1)
  canvas.setAttribute("aria-hidden", "true")
  const skip = document.createElement("button")
  skip.type = "button"
  skip.className = "summit-cinema-skip"
  skip.textContent = "Skip intro"
  overlay.append(canvas, skip)
  document.body.append(overlay)
  root.inert = true
  skip.focus({ preventScroll: true })

  let scene,
    start,
    layoutReady = false,
    frame = 0,
    last = -100
  let dirty = true
  // A stalled frame or a missing asset must never lock anyone out.
  const safety = window.setTimeout(close, duration * 1000 + 1400)
  function close() {
    if (!overlay.isConnected) return
    cancelAnimationFrame(frame)
    clearTimeout(safety)
    window.removeEventListener("resize", refresh)
    window.removeEventListener("pagehide", close)
    reduced.removeEventListener?.("change", close)
    document.removeEventListener("visibilitychange", onVisibility)
    overlay.remove()
    root.inert = wasInert
    playing = false
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
  }
  function onVisibility() {
    if (document.hidden) close()
  }
  function refresh() {
    dirty = true
  }
  function step(now) {
    try {
      if (!overlay.isConnected) return
      if (!icon.complete && now - waitSince < 370) {
        frame = requestAnimationFrame(step)
        return
      }
      if (start === undefined) start = now
      const t = (now - start) / 1000
      if (t >= duration) return close()
      if (dirty) {
        const w = canvas.clientWidth,
          h = canvas.clientHeight
        if (!w || !h || !canvas.getContext("2d")) return close()
        const side = Math.min(w, h)
        const scale = Math.max(1, side / (side < 650 ? 286 : 430), Math.max(w, h) / 960)
        canvas.width = Math.round(w / scale)
        canvas.height = Math.round(h / scale)
        scene = createImpact(canvas, surface, icon.naturalWidth ? icon : null)
        dirty = false
        layoutReady = false
      }
      // Give React, fonts, and the slide-in of the welcome panel time to
      // settle before measuring. Rebuild after a resize without restarting.
      if (!layoutReady && t >= 1.12) {
        scene.setLayout(measurements(canvas))
        layoutReady = true
      }
      if (now - last >= 1000 / 36) {
        scene.paint(t)
        overlay.classList.add("is-drawn")
        last = now
      }
      frame = requestAnimationFrame(step)
    } catch {
      close()
    }
  }
  const waitSince = performance.now()
  skip.addEventListener("click", close)
  overlay.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close()
    if (event.key === "Tab") {
      event.preventDefault()
      skip.focus()
    }
  })
  window.addEventListener("resize", refresh)
  window.addEventListener("pagehide", close)
  document.addEventListener("visibilitychange", onVisibility)
  reduced.addEventListener?.("change", close)
  frame = requestAnimationFrame(step)
}

window.addEventListener("summit:replay-intro", playIntro)
if (!reduced.matches && !document.hidden) playIntro()

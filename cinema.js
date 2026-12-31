// Decorative, device-local intro. No study data or credentials are accessed.
(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
  const root = document.getElementById("root")
  const replay = document.createElement("button")
  replay.type = "button"
  replay.className = "summit-replay"
  replay.textContent = "▶ Replay intro"
  document.body.append(replay)

  let overlay = null
  let timeout = 0
  let previousFocus = null
  let rootWasInert = false

  function closeIntro() {
    if (!overlay) return
    window.clearTimeout(timeout)
    overlay.remove()
    overlay = null
    if (root) root.inert = rootWasInert
    replay.hidden = false
    if (previousFocus && previousFocus.isConnected) previousFocus.focus()
    previousFocus = null
  }

  function playIntro() {
    if (overlay) return
    previousFocus = document.activeElement
    rootWasInert = root ? root.inert : false
    if (root) root.inert = true
    replay.hidden = true

    overlay = document.createElement("div")
    overlay.className = "summit-cinema"
    overlay.setAttribute("role", "dialog")
    overlay.setAttribute("aria-modal", "true")
    overlay.setAttribute("aria-label", "Summit introduction")
    const scene = document.createElement("div")
    scene.className = "summit-cinema-scene"
    scene.setAttribute("aria-hidden", "true")
    const title = document.createElement("div")
    title.className = "summit-cinema-title"
    title.textContent = "SUMMIT"
    const skip = document.createElement("button")
    skip.type = "button"
    skip.className = "summit-cinema-skip"
    skip.textContent = "Skip intro"
    skip.addEventListener("click", closeIntro)
    overlay.append(scene, title, skip)
    document.body.append(overlay)
    skip.focus()
    // A timeout also closes the layer if animation events are suppressed.
    timeout = window.setTimeout(closeIntro, reducedMotion.matches ? 1800 : 3650)
  }

  replay.addEventListener("click", playIntro)
  document.addEventListener("keydown", (event) => {
    if (overlay && event.key === "Escape") closeIntro()
    if (overlay && event.key === "Tab") {
      event.preventDefault()
      overlay.querySelector("button")?.focus()
    }
  })
  // Do not force motion on users who have asked for reduced motion.
  if (!reducedMotion.matches) playIntro()
})()

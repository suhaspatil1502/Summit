import { useEffect, useState } from "react"
import { Download, X, Share, EllipsisVertical, MonitorDown } from "lucide-react"
import { Dialog } from "./tools"

type InstallRequest = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}
let request: InstallRequest | null = null
let installed = false
const standalone = window.matchMedia(
  "(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)",
)
const isApp = () => installed || standalone.matches || (navigator as any).standalone === true
const update = () => window.dispatchEvent(new Event("summitinstallchange"))
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault()
  request = event as InstallRequest
  update()
})
window.addEventListener("appinstalled", () => {
  installed = true
  request = null
  update()
})
standalone.addEventListener?.("change", update)

const ios =
  /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
const android = /Android/i.test(navigator.userAgent)
export function useInstall() {
  const [, refresh] = useState(0)
  const [help, show] = useState(false)
  useEffect(() => {
    const change = () => {
      refresh((n) => n + 1)
      if (isApp()) show(false)
    }
    window.addEventListener("summitinstallchange", change)
    return () => window.removeEventListener("summitinstallchange", change)
  }, [])
  async function install() {
    const prompt = request
    if (!prompt) return show(true)
    request = null
    try {
      await prompt.prompt()
      const { outcome } = await prompt.userChoice
      show(false)
      if (outcome === "accepted") installed = true
    } catch {
      show(true)
    }
    update()
  }
  const dialog =
    help && !isApp() ? (
      <Dialog title="Install Summit" close={() => show(false)}>
        <div className="install-info">
          <img width="68" height="68" src="./icon-180.png" alt="" />
          <div>
            <b>Summit</b>
            <p>Open your planner from your home screen, even offline.</p>
          </div>
        </div>
        {request && (
          <button className="primary install-now" onClick={install}>
            <Download size={18} />
            Install now
          </button>
        )}
        <div className="install-steps">
          {ios ? (
            <>
              <h3>
                <Share size={18} />
                iPhone or iPad
              </h3>
              <ol>
                <li>
                  Open this page in Safari and tap <b>Share</b>.
                </li>
                <li>
                  Choose <b>Add to Home Screen</b>.
                </li>
                <li>
                  Turn on <b>Open as Web App</b> if shown, then tap <b>Add</b>.
                </li>
              </ol>
            </>
          ) : android ? (
            <>
              <h3>
                <EllipsisVertical size={18} />
                Android
              </h3>
              <ol>
                <li>
                  Open this page in Chrome and tap the <b>⋮</b> menu.
                </li>
                <li>
                  Choose <b>Add to Home screen</b> or <b>Install and create shortcut</b>.
                </li>
                <li>
                  Select <b>Install</b> and confirm. If you only see <b>Create shortcut</b>, use it
                  to add the icon.
                </li>
              </ol>
            </>
          ) : (
            <>
              <h3>
                <MonitorDown size={18} />
                Computer
              </h3>
              <ol>
                <li>Open Summit in Chrome or Edge.</li>
                <li>
                  Choose the install icon in the address bar or look for <b>Install Summit</b> in
                  the browser menu.
                </li>
                <li>
                  Confirm <b>Install</b>. On a Mac with Safari, use <b>File → Add to Dock</b>.
                </li>
              </ol>
            </>
          )}
          <small>
            If the option is missing, check whether Summit is already installed or open the link in
            your device’s main browser. An installed app may have its own storage. Back up existing
            progress before switching.
          </small>
        </div>
      </Dialog>
    ) : null
  return { available: !isApp(), install, dialog }
}
export type Installer = ReturnType<typeof useInstall>

export function InstallPrompt({ installer }: { installer: Installer }) {
  const [dismissed, dismiss] = useState(() => {
    try {
      return Number(localStorage.getItem("summit:install-later")) > Date.now()
    } catch {
      return false
    }
  })
  if (!installer.available) return null
  if (dismissed)
    return (
      <button className="install-small" onClick={installer.install}>
        <Download size={16} />
        Install app
      </button>
    )
  return (
    <aside className="install-prompt" aria-label="Install app">
      <img width="48" height="48" src="./icon-180.png" alt="" />
      <div>
        <b>Install Summit</b>
        <span>Study offline, too.</span>
      </div>
      <button className="primary" onClick={installer.install}>
        <Download size={15} aria-hidden />
        Install
      </button>
      <button
        className="icon"
        aria-label="Dismiss install suggestion"
        onClick={() => {
          dismiss(true)
          try {
            localStorage.setItem("summit:install-later", String(Date.now() + 7 * 86400000))
          } catch {}
        }}
      >
        <X size={18} />
      </button>
    </aside>
  )
}

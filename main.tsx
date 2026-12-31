import { useEffect, useState, type FormEvent } from "react"
import { createRoot } from "react-dom/client"
import {
  Eye,
  EyeOff,
  ArrowRight,
  UserRound,
  KeyRound,
  HardDriveDownload,
  ArrowLeft,
} from "lucide-react"
import Summit from "./Summit"
import { type Profile, unlock, restoreProfile, createProfile, hasLegacy } from "./vault"
import { InstallPrompt, useInstall, type Installer } from "./Install"
import { dayKey } from "./model"

type Mode = "login" | "new" | "restore"

function Welcome({
  enter,
  installer,
}: {
  enter: (p: Profile | null) => void
  installer: Installer
}) {
  const [mode, change] = useState<Mode>("login")
  const [error, fail] = useState("")
  const [visible, reveal] = useState(false)
  const [busy, wait] = useState(false)
  const [older] = useState(() => {
    try {
      return hasLegacy(localStorage)
    } catch {
      return false
    }
  })
  const create = mode === "new",
    restoring = mode === "restore"
  const action = create ? "Create profile" : restoring ? "Restore profile" : "Sign in"
  function switchTo(m: Mode) {
    fail("")
    reveal(false)
    change(m)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const username = String(data.get("username") || "")
    const password = String(data.get("password") || "")
    if (create && data.get("repeat") !== password) return fail("Passwords don’t match. Try again.")
    if (!window.crypto?.subtle) return fail("Open Summit over HTTPS to use profiles.")
    wait(true)
    fail("")
    try {
      let profile: Profile
      if (restoring) {
        const file = data.get("backup") as File
        if (!file?.size || file.size > 8 * 1024 * 1024)
          throw Error("Select a Summit backup smaller than 8 MB.")
        profile = await restoreProfile(localStorage, username, password, await file.text())
      } else if (create)
        profile = await createProfile(
          localStorage,
          username,
          password,
          dayKey(Date.now()),
          data.has("move"),
        )
      else profile = await unlock(localStorage, username, password)
      enter(profile)
    } catch (e) {
      fail(
        e instanceof DOMException
          ? "This browser couldn’t store your profile. Check your storage settings or continue as a guest."
          : e instanceof Error
            ? e.message
            : "Couldn’t open profile. Try again.",
      )
    } finally {
      wait(false)
    }
  }
  return (
    <main className="gate">
      <section className="gate-panel">
        <div className="gate-scene">
          <div className="gate-brand">
            <img width={40} height={36} src="./favicon.svg" alt="" />
            Summit
          </div>
          <div className="gate-caption">Study planner</div>
          <InstallPrompt installer={installer} />
        </div>
        <div className="gate-side">
          <h1>
            {create ? "Create your profile" : restoring ? "Restore a backup" : "Welcome back"}
            <span>.</span>
          </h1>
          <p>
            {create
              ? "Save your study history in this browser. Keep your password safe. It can’t be reset."
              : restoring
                ? "Use your encrypted Summit backup and its original username and password. Existing profiles stay untouched."
                : "Sign in to pick up your plan and browse your study history on this device."}
          </p>
          {restoring ? (
            <button className="link gate-back" disabled={busy} onClick={() => switchTo("login")}>
              <ArrowLeft size={16} />
              Back to sign in
            </button>
          ) : (
            <div className="gate-switch">
              <button disabled={busy} aria-pressed={!create} onClick={() => switchTo("login")}>
                Sign in
              </button>
              <button disabled={busy} aria-pressed={create} onClick={() => switchTo("new")}>
                Create profile
              </button>
            </div>
          )}
          <form key={mode} onSubmit={submit} aria-label={action}>
            {restoring && (
              <label>
                Backup file
                <input type="file" name="backup" accept=".json,application/json" required />
              </label>
            )}
            <label>
              Username
              <span className="gate-input">
                <UserRound size={18} />
                <input
                  autoComplete="username"
                  name="username"
                  required
                  minLength={2}
                  maxLength={40}
                  spellCheck={false}
                  autoCapitalize="none"
                  placeholder={create ? "Choose a username" : "Enter your username"}
                />
              </span>
            </label>
            <label>
              Password
              <span className="gate-input">
                <KeyRound size={18} />
                <input
                  name="password"
                  minLength={8}
                  maxLength={256}
                  type={visible ? "text" : "password"}
                  required
                  autoComplete={create ? "new-password" : "current-password"}
                  placeholder={create ? "At least 8 characters" : "Enter your password"}
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => reveal(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            {create && (
              <label>
                Confirm password
                <input
                  type={visible ? "text" : "password"}
                  name="repeat"
                  autoComplete="new-password"
                  maxLength={256}
                  required
                  placeholder="Repeat your password"
                />
              </label>
            )}
            {create && older && (
              <label className="tick">
                <input type="checkbox" name="move" />
                Move my earlier, unprotected Summit records from this browser into this profile.
              </label>
            )}
            {error && (
              <div className="notice" role="alert">
                {error}
              </div>
            )}
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "Opening…" : action}
              <ArrowRight size={18} />
            </button>
          </form>
          <div className="gate-separator">or</div>
          <button className="secondary gate-guest" disabled={busy} onClick={() => enter(null)}>
            <UserRound size={17} />
            Continue as guest
          </button>
          <small>
            Guests can use all study tools. No history is available, and guest work is lost on exit
            or reload.
          </small>
          {!restoring && (
            <button
              className="link gate-restore"
              disabled={busy}
              onClick={() => switchTo("restore")}
            >
              <HardDriveDownload size={15} />
              Restore a backup
            </button>
          )}
        </div>
      </section>
    </main>
  )
}

function App() {
  // undefined = locked, null = a fresh guest session.
  const [user, setUser] = useState<Profile | null | undefined>(undefined)
  const installer = useInstall()
  function exit() {
    history.replaceState(null, "", location.pathname + location.search)
    setUser(undefined)
    window.scrollTo(0, 0)
    document.title = "Summit · Study planner"
  }
  useEffect(() => {
    const resume = (event: PageTransitionEvent) => {
      if (event.persisted) exit()
    }
    window.addEventListener("pageshow", resume)
    return () => window.removeEventListener("pageshow", resume)
  }, [])
  return (
    <>
      {user === undefined ? (
        <Welcome enter={setUser} installer={installer} />
      ) : (
        <Summit initialTime={Date.now()} profile={user} exit={exit} installer={installer} />
      )}
      {installer.dialog}
    </>
  )
}
const root = document.getElementById("root")
if (root) createRoot(root).render(<App />)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { scope: "./", updateViaCache: "none" })
      .catch(() => console.warn("Summit offline support is unavailable in this browser."))
  })
}

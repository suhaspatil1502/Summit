import { useEffect, useRef, useState } from "react"
import type { DB } from "./model"
import { persist, seal, mergeRecords, type Profile } from "./vault"

const saved = "Saved on this device"
const guest = "Guest · temporary session"
export function useRecords(today: string, profile: Profile | null) {
  const [db, setDb] = useState<DB>(() => profile?.data ?? { first: today })
  const current = useRef(db)
  const [status, setStatus] = useState(profile ? saved : guest)
  const [error, setError] = useState("")
  const writes = useRef(Promise.resolve())
  const pending = useRef(0)
  const failed = useRef(false)

  useEffect(() => {
    if (!profile) return
    function warn(event: BeforeUnloadEvent) {
      if (pending.current || failed.current) {
        event.preventDefault()
        event.returnValue = true
      }
    }
    function changed(event: StorageEvent) {
      if (
        (event.key === profile.address || !event.key) &&
        localStorage.getItem(profile.address) !== profile.raw
      )
        setError("This profile changed elsewhere. Sign out and sign in again before editing.")
    }
    window.addEventListener("storage", changed)
    window.addEventListener("beforeunload", warn)
    return () => {
      window.removeEventListener("storage", changed)
      window.removeEventListener("beforeunload", warn)
    }
  }, [profile])

  function patch(items: DB) {
    const data = mergeRecords(current.current, items)
    current.current = data
    setDb(data)
    if (!profile) return
    pending.current++
    setStatus("Saving…")
    writes.current = writes.current.then(async () => {
      try {
        await persist(localStorage, profile, data)
        failed.current = false
        setError("")
        setStatus(saved)
      } catch (e) {
        failed.current = true
        setStatus("Unsaved changes")
        setError(
          e instanceof Error && e.message.startsWith("This profile")
            ? e.message
            : "Changes couldn’t be saved. Free up space or download a backup in Account.",
        )
      } finally {
        pending.current--
      }
    })
  }
  async function flush() {
    while (pending.current) await writes.current
    return !failed.current
  }
  async function backup() {
    if (!profile) return
    try {
      const raw = await seal(profile, current.current)
      const a = document.createElement("a")
      a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }))
      a.download = "Summit-" + today + ".json"
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    } catch {
      alert("Couldn’t create a backup. Please try again.")
    }
  }
  return { db, patch, status, error, flush, backup }
}

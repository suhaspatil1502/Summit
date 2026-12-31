import { useEffect, useRef, useState } from "react"
import type { DB } from "./model"

// The Pages edition is completely client-side. Never send study records to GitHub.
const key = "summit-planner-v1"
const normal = "Saved in this browser"
const temporary = "Temporary session · export before closing"

function read(first: string) {
  try {
    const json = localStorage.getItem(key)
    const data = json ? JSON.parse(json) : { first }
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error()
    if (!json) localStorage.setItem(key, JSON.stringify(data))
    return { data: data as DB, status: normal }
  } catch {
    return { data: { first } as DB, status: temporary }
  }
}

export function useRecords(today: string) {
  const [start] = useState(() => read(today))
  const [db, setDb] = useState<DB>(start.data)
  const current = useRef<DB>(start.data)
  const [status, setStatus] = useState(start.status)
  const canSave = useRef(start.status === normal)

  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key !== key) return
      const next = read(today)
      current.current = next.data
      setDb(next.data)
      setStatus(next.status)
      canSave.current = next.status === normal
    }
    window.addEventListener("storage", refresh)
    return () => window.removeEventListener("storage", refresh)
  }, [today])

  function patch(items: DB) {
    const data = { ...current.current, ...items }
    current.current = data
    setDb(data)
    if (!canSave.current) return
    try {
      localStorage.setItem(key, JSON.stringify(data))
      setStatus(normal)
    } catch {
      setStatus(temporary)
    }
  }
  return { db, patch, status, key }
}

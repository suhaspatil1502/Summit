import type { DB } from "./model"
const legacy = "summit-planner-v1"
const prefix = "summit:profile:2:"
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const invalid =
  "Check your username and password, and use the browser where you created your profile."
const unreadable = "Could not open this backup. Check the file, username and password."
export type Profile = {
  name: string
  address: string
  salt: string
  key: CryptoKey
  raw: string
  data: DB
}

function encode(bytes: Uint8Array) {
  let text = ""
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(text)
}
function decode(s: string) {
  return Uint8Array.from(atob(s), (v) => v.charCodeAt(0))
}
const random = (size: number) => crypto.getRandomValues(new Uint8Array(size))
const validObject = (v: any) => v && typeof v === "object" && !Array.isArray(v)
async function addressOf(name: string) {
  const clean = name.trim().normalize("NFKC").toLowerCase()
  if (clean.length < 2 || clean.length > 40) throw Error("Choose a username of 2 to 40 characters.")
  const id = await crypto.subtle.digest("SHA-256", encoder.encode(clean))
  return prefix + encode(new Uint8Array(id))
}

async function derive(password: string, salt: string) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveKey",
  ])
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: decode(salt), iterations: 600000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  )
}
export async function seal(profile: Profile, db: DB) {
  const iv = random(12)
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(profile.address) },
    profile.key,
    encoder.encode(JSON.stringify({ name: profile.name, data: db })),
  )
  return JSON.stringify({
    summit: 2,
    salt: profile.salt,
    iv: encode(iv),
    data: encode(new Uint8Array(encrypted)),
  })
}
export function hasLegacy(store: Storage) {
  const raw = store.getItem(legacy)
  const data = raw && JSON.parse(raw)
  const timer = store.getItem(legacy + "-timer")
  return !!(
    (validObject(data) && Object.keys(data).some((k) => k !== "first")) ||
    (timer && JSON.parse(timer)?.id)
  )
}
export async function unlock(
  store: Storage,
  username: string,
  password: string,
  backup?: string,
): Promise<Profile> {
  const address = await addressOf(username)
  const raw = backup ?? store.getItem(address)
  if (!raw) throw Error(backup === undefined ? invalid : unreadable)
  try {
    const { summit, salt, iv, data } = JSON.parse(raw)
    if (
      summit !== 2 ||
      typeof data !== "string" ||
      decode(salt).length !== 16 ||
      decode(iv).length !== 12
    )
      throw Error()
    const key = await derive(password, salt)
    const bytes = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: decode(iv), additionalData: encoder.encode(address) },
      key,
      decode(data),
    )
    const result = JSON.parse(decoder.decode(bytes))
    if (
      !validObject(result.data) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(result.data.first) ||
      (await addressOf(result.name)) !== address
    )
      throw Error()
    return { name: result.name, data: result.data, address, salt, key, raw }
  } catch {
    throw Error(backup === undefined ? invalid : unreadable)
  }
}
// A profile written by another tab must never be silently overwritten.
export async function persist(store: Storage, profile: Profile, data: DB, create = false) {
  const raw = await seal(profile, data)
  function commit() {
    const existing = store.getItem(profile.address)
    if (create && existing !== null)
      throw Error("This username is already in use here. Sign in or choose another name.")
    if (!create && existing !== profile.raw)
      throw Error("This profile changed in another tab. Sign in again to load the latest copy.")
    store.setItem(profile.address, raw)
    profile.raw = raw
    profile.data = data
  }
  if (globalThis.navigator?.locks)
    await navigator.locks.request(profile.address, async () => commit())
  else commit()
}
export async function createProfile(
  store: Storage,
  username: string,
  password: string,
  today: string,
  move = false,
) {
  const address = await addressOf(username)
  if (password.length < 8) throw Error("Use at least 8 characters for your password.")
  const salt = encode(random(16))
  const key = await derive(password, salt)
  let data: DB = { first: today }
  const old = move ? store.getItem(legacy) : null
  const clock = move ? store.getItem(legacy + "-timer") : null
  if (move) {
    try {
      if (old) {
        const records = JSON.parse(old)
        if (!validObject(records)) throw Error()
        data = { ...data, ...records }
      }
      if (clock) data.timer = JSON.parse(clock)
    } catch {
      throw Error("Older records could not be read. They are unchanged.")
    }
  }
  const profile: Profile = { name: username.trim(), address, key, salt, raw: "", data }
  await persist(store, profile, data, true)
  if (move && store.getItem(address) === profile.raw) {
    if (old && store.getItem(legacy) === old) store.removeItem(legacy)
    if (clock && store.getItem(legacy + "-timer") === clock) store.removeItem(legacy + "-timer")
  }
  return profile
}

export async function restoreProfile(
  store: Storage,
  username: string,
  password: string,
  backup: string,
) {
  const p = await unlock(store, username, password, backup)
  await persist(store, p, p.data, true)
  return p
}
export function mergeRecords(db: DB, edits: DB) {
  const next = { ...db }
  for (const [k, v] of Object.entries(edits)) {
    if (v == null) delete next[k]
    else next[k] = v
  }
  return next
}

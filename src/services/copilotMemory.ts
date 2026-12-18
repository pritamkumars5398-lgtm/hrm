import { useAuthStore } from '@/features/auth/store/authStore'

/** One stored chat turn. Attachment blobs stay out of long-term memory. */
export type MemoryMessage = {
  id: string
  sender: 'user' | 'ai'
  text: string
  createdAt?: string
}

/** Details collected across turns before an employee is created. */
export type AddEmployeeDraft = {
  firstName: string
  lastName: string
  email: string
  employeeId: string
  jobTitle: string
  department: string
  startDate: string
  phone: string
  awaitingConfirm: boolean
}

type MemoryStore = {
  /** Current conversation. Survives refresh and a new visit. */
  transcript: MemoryMessage[]
  /** Conversation archived by Clear chat. This is long-term memory. */
  previous: MemoryMessage[]
  draft: AddEmployeeDraft | null
  updatedAt: string
}

const STM_PREFIX = 'keystone.ai.history.'
const LTM_PREFIX = 'keystone.ai.ltm.'
const STM_LIMIT = 40
const LTM_LIMIT = 40

const stmCache = new Map<string, MemoryMessage[]>()
const ltmCache = new Map<string, MemoryStore>()

export function emptyDraft(): AddEmployeeDraft {
  return {
    firstName: '',
    lastName: '',
    email: '',
    employeeId: '',
    jobTitle: '',
    department: '',
    startDate: '',
    phone: '',
    awaitingConfirm: false,
  }
}

function scopeId(): string {
  const user = useAuthStore.getState().user
  const userId = user?.id ?? 'guest'
  const orgId = user?.activeOrganizationId ?? 'org'
  return `${userId}.${orgId}`
}

function stmKey(): string {
  const userId = useAuthStore.getState().user?.id ?? 'guest'
  // Keep the original session key so an open chat is not dropped.
  return `${STM_PREFIX}${userId}`
}

function ltmKey(): string {
  return `${LTM_PREFIX}${scopeId()}`
}

function emptyStore(): MemoryStore {
  return { transcript: [], previous: [], draft: null, updatedAt: new Date().toISOString() }
}

function readJson<T>(storage: Storage, key: string): T | null {
  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function readStore(): MemoryStore {
  const key = ltmKey()
  const cached = ltmCache.get(key)
  if (cached) return cached
  let stored: MemoryStore | null = null
  try {
    stored = readJson<MemoryStore>(localStorage, key)
  } catch {
    stored = null
  }
  const store = stored?.transcript ? stored : emptyStore()
  ltmCache.set(key, store)
  return store
}

function writeStore(store: MemoryStore): void {
  const next = { ...store, updatedAt: new Date().toISOString() }
  ltmCache.set(ltmKey(), next)
  try {
    localStorage.setItem(ltmKey(), JSON.stringify(next))
  } catch {
    // The in-memory copy still works for this visit.
  }
}

function readSessionTranscript(): MemoryMessage[] | null {
  const key = stmKey()
  try {
    const parsed = readJson<unknown>(sessionStorage, key)
    if (Array.isArray(parsed)) return parsed as MemoryMessage[]
  } catch {
    // sessionStorage can be blocked.
  }
  return stmCache.get(key) ?? null
}

function writeSessionTranscript(messages: MemoryMessage[]): void {
  const trimmed = messages.slice(-STM_LIMIT)
  stmCache.set(stmKey(), trimmed)
  try {
    sessionStorage.setItem(stmKey(), JSON.stringify(trimmed))
  } catch {
    // Long-term copy in localStorage still has the thread.
  }
}

/** Short-term memory: the live conversation, restored from long-term memory after a restart. */
export function readTranscript(): MemoryMessage[] {
  const session = readSessionTranscript()
  if (session && session.length > 0) {
    const store = readStore()
    if (store.transcript.length !== session.length) {
      writeStore({ ...store, transcript: session.slice(-STM_LIMIT) })
    }
    return session
  }
  const stored = readStore().transcript
  if (stored.length > 0) {
    writeSessionTranscript(stored)
    return stored
  }
  return session ?? []
}

/** Long-term memory: the conversation saved before the chat was cleared. */
export function readPreviousConversation(): MemoryMessage[] {
  return readStore().previous
}

export function readDraft(): AddEmployeeDraft | null {
  return readStore().draft
}

export function saveDraft(draft: AddEmployeeDraft | null): void {
  const store = readStore()
  writeStore({ ...store, draft })
}

export function saveTranscript(messages: MemoryMessage[]): void {
  const trimmed = messages.slice(-STM_LIMIT)
  writeSessionTranscript(trimmed)
  const store = readStore()
  writeStore({ ...store, transcript: trimmed })
}

/** Clear the visible chat, but keep it as the last conversation. */
export function archiveTranscript(): void {
  const store = readStore()
  const previous = store.transcript.length > 0 ? store.transcript.slice(-LTM_LIMIT) : store.previous
  writeSessionTranscript([])
  stmCache.set(stmKey(), [])
  try {
    sessionStorage.removeItem(stmKey())
  } catch {
    // Already dropped from the in-memory copy.
  }
  writeStore({ ...store, transcript: [], previous, draft: null })
}

export function memoryPreview(messages: MemoryMessage[], limit = 6): string[] {
  return messages.slice(-limit).map((message) => {
    const who = message.sender === 'user' ? 'You' : 'Copilot'
    const text = message.text.replace(/\s+/g, ' ').trim().slice(0, 180)
    return `${who}: ${text}`
  })
}

import { create } from 'zustand'
import { attendanceService, type AttendanceMonth } from '@/services/attendanceService'

type Status = 'idle' | 'loading' | 'ready' | 'error'

type Viewer = { permissions: string[]; name: string }

export type SentCorrection = {
  date: string
  checkIn: string
  checkOut: string
  reason: string
  sentAt: string
  status: 'PENDING'
}

type AttendanceState = {
  status: Status
  data: AttendanceMonth | null
  error: string | null
  year: number
  month: number
  selectedDate: string | null
  /** True while a check-in/out request is in flight — disables the button. */
  checkingInOut: boolean
  /** Set when a punch started from search (or the card) fails, so the page can show it. */
  punchError: string | null
  /** Correction requests sent in this session — shown as "waiting for approval". */
  sentCorrections: SentCorrection[]

  load: (viewer: Viewer, options?: { force?: boolean }) => Promise<void>
  goToMonth: (viewer: Viewer, delta: number) => Promise<void>
  selectDate: (viewer: Viewer, date: string) => Promise<void>
  checkIn: (viewer: Viewer) => Promise<{ ok: boolean; error?: string }>
  checkOut: (viewer: Viewer) => Promise<{ ok: boolean; error?: string }>
  dismissPunchError: () => void
  requestCorrection: (viewer: Viewer, payload: { date: string; checkIn: string; checkOut: string; reason: string }) => Promise<{ ok: boolean; error?: string }>
}

const now = new Date()

export const useAttendanceStore = create<AttendanceState>()((set, get) => ({
  status: 'idle',
  data: null,
  error: null,
  year: now.getFullYear(),
  month: now.getMonth(),
  selectedDate: null,
  checkingInOut: false,
  punchError: null,
  sentCorrections: [],

  load: async (viewer, options) => {
    const { status } = get()
    if (!options?.force && (status === 'ready' || status === 'loading')) return

    // Keep the previous month on screen while the next one loads, so paging
    // between months doesn't flash an empty grid.
    set({ status: get().data ? 'ready' : 'loading', error: null })

    try {
      const data = await attendanceService.getMonth({
        year: get().year,
        month: get().month,
        selectedDate: get().selectedDate ?? undefined,
        permissions: viewer.permissions,
        viewerName: viewer.name,
      })

      set({ status: 'ready', data, selectedDate: data.todayDate })
    } catch {
      set({ status: 'error', error: 'We could not load attendance for this month.' })
    }
  },

  goToMonth: async (viewer, delta) => {
    const next = new Date(get().year, get().month + delta, 1)

    set({
      year: next.getFullYear(),
      month: next.getMonth(),
      // The selected day belongs to the old month — let the service pick a new one.
      selectedDate: null,
    })

    await get().load(viewer, { force: true })
  },

  selectDate: async (viewer, date) => {
    set({ selectedDate: date })
    await get().load(viewer, { force: true })
  },

  dismissPunchError: () => set({ punchError: null }),

  checkIn: async (viewer) => {
    set({ checkingInOut: true, punchError: null })
    try {
      await attendanceService.checkIn()
      await get().load(viewer, { force: true })
      return { ok: true }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not check in.'
      set({ punchError: message })
      return { ok: false, error: message }
    } finally {
      set({ checkingInOut: false })
    }
  },

  checkOut: async (viewer) => {
    set({ checkingInOut: true, punchError: null })
    try {
      await attendanceService.checkOut()
      await get().load(viewer, { force: true })
      return { ok: true }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not check out.'
      set({ punchError: message })
      return { ok: false, error: message }
    } finally {
      set({ checkingInOut: false })
    }
  },

  requestCorrection: async (viewer, payload) => {
    try {
      await attendanceService.requestCorrection(payload)
      set((state) => ({
        sentCorrections: [
          { ...payload, sentAt: new Date().toISOString(), status: 'PENDING' as const },
          ...state.sentCorrections.filter((c) => c.date !== payload.date),
        ],
      }))
      await get().load(viewer, { force: true })
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Could not submit correction request.' }
    }
  },
}))

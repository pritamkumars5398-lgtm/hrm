import { create } from 'zustand'
import {
  leaveService,
  type ApplyLeavePayload,
  type LeaveData,
  type LeavePolicyPatch,
  type LeaveRequest,
  type Viewer,
} from '@/services/leaveService'
import { organizationService } from '@/services/organizationService'
import { sendLeaveNotification } from '@/services/emailService'
import { employeeService } from '@/services/employeeService'
import { hasBackend } from '@/config/env'

type Status = 'idle' | 'loading' | 'ready' | 'error'

type LeaveState = {
  status: Status
  data: LeaveData | null
  error: string | null
  /** The signed-in person's Employee id in this company, or null if they have none. */
  myEmployeeId: string | null
  /** True when this request belongs to the signed-in person (matched by employee id). */
  isMine: (request: LeaveRequest, viewer: Viewer) => boolean

  load: (viewer: Viewer, options?: { force?: boolean }) => Promise<void>
  apply: (viewer: Viewer, payload: ApplyLeavePayload) => Promise<LeaveRequest>
  decide: (viewer: Viewer, id: string, decision: 'APPROVED' | 'REJECTED') => Promise<void>
  cancel: (viewer: Viewer, id: string) => Promise<void>
  updatePolicy: (viewer: Viewer, patch: LeavePolicyPatch) => Promise<void>
}

export const useLeaveStore = create<LeaveState>()((set, get) => ({
  status: 'idle',
  data: null,
  error: null,
  myEmployeeId: null,

  isMine: (request, viewer) => {
    // The offline demo has no employee ids for the signed-in person.
    if (!hasBackend) return request.employeeName === viewer.name
    const myId = get().myEmployeeId
    return myId !== null && request.employeeId === myId
  },

  load: async (viewer, options) => {
    const { status } = get()
    if (!options?.force && (status === 'ready' || status === 'loading')) return

    set({ status: get().data ? 'ready' : 'loading', error: null })

    try {
      const data = await leaveService.get(viewer)
      let myEmployeeId = get().myEmployeeId
      if (hasBackend && data.hasEmployeeRecord && !myEmployeeId) {
        myEmployeeId = await employeeService
          .getMe()
          .then((me) => me.id)
          .catch(() => null)
      }
      set({ status: 'ready', data, myEmployeeId })
    } catch {
      set({ status: 'error', error: 'We could not load leave for your team.' })
    }
  },

  apply: async (viewer, payload) => {
    const request = await leaveService.apply(viewer, payload)

    // Fire-and-forget — a transient SMTP hiccup shouldn't block the confirmation.
    // Only sent if the Owner has configured a notification address in Settings.
    void organizationService.getMine().then((org) => {
      if (!org?.leaveNotificationEmail) return
      sendLeaveNotification({
        to: org.leaveNotificationEmail,
        employeeName: viewer.name,
        type: request.type,
        startDate: request.startDate,
        endDate: request.endDate,
        days: request.days,
        reason: request.reason,
      }).then((r) => {
        if (!r.ok) console.warn('[Leave] Notification email failed:', r.error)
      })
    })

    // Refetch rather than splice: applying changes balances and the upcoming list
    // too, and recomputing those by hand in the store is how they drift.
    await get().load(viewer, { force: true })
    return request
  },

  decide: async (viewer, id, decision) => {
    await leaveService.decide(viewer, id, decision)
    await get().load(viewer, { force: true })
  },

  cancel: async (viewer, id) => {
    await leaveService.cancel(viewer, id)
    await get().load(viewer, { force: true })
  },

  updatePolicy: async (viewer, patch) => {
    await leaveService.updatePolicy(patch)
    await get().load(viewer, { force: true })
  },
}))

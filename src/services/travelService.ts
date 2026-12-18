import { apiClient, apiErrorMessage } from './apiClient'
import { approvalsService } from './approvalsService'

export type TravelStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'BOOKED' | 'CANCELLED'

export type TravelRequest = {
  id: string
  employeeId: string
  employeeName: string
  destination: string
  startDate: string
  endDate: string
  purpose: string
  estimatedCost: number
  status: TravelStatus
  bookingDetails?: string | null
  cancellationReason?: string | null
  createdAt?: string
  updatedAt?: string
}

/** Matches CreateTravelRequestDto. The API rejects any other field. */
export type CreateTravelPayload = {
  destination: string
  startDate: string
  endDate: string
  purpose: string
  estimatedCost: number
}

export class TravelError extends Error {}

async function call<T>(fn: () => Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    const { data } = await fn()
    return data
  } catch (error) {
    throw new TravelError(apiErrorMessage(error, fallback))
  }
}

export const travelService = {
  /** The signed-in employee's own requests. */
  listMine: () =>
    call(() => apiClient.get<TravelRequest[]>('/travel'), 'Could not load your travel requests.'),

  /** Every request in the company. Needs travel.manage. */
  listAll: () =>
    call(() => apiClient.get<TravelRequest[]>('/travel/all'), 'Could not load travel requests.'),

  create: (payload: CreateTravelPayload) =>
    call(() => apiClient.post<TravelRequest>('/travel', payload), 'Could not submit the travel request.'),

  /** Approve or reject through the Approvals hub, which owns travel decisions. */
  async decide(id: string, status: 'APPROVED' | 'REJECTED', rejectionReason?: string): Promise<void> {
    const pending = await approvalsService.listPending()
    const approval = pending.find((a) => a.sourceModule === 'Travel' && a.sourceRecordId === id)
    if (!approval) {
      throw new TravelError('This request has no pending approval. Refresh and try again.')
    }
    await approvalsService.decide(approval.id, { status, rejectionReason })
  },

  /** Records flight/hotel details on an APPROVED request and marks it BOOKED. */
  book: (id: string, bookingDetails: string) =>
    call(
      () => apiClient.patch<TravelRequest>(`/travel/${id}/booking`, { bookingDetails }),
      'Could not save the booking.',
    ),

  /** The requester cancels their own trip. */
  cancel: (id: string, cancellationReason: string) =>
    call(
      () => apiClient.patch<TravelRequest>(`/travel/${id}/cancel`, { cancellationReason }),
      'Could not cancel the request.',
    ),
}

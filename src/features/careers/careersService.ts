import axios from 'axios'
import { env } from '@/config/env'

/**
 * Public careers page API. No login: uses its own plain axios instance so a
 * visitor's (or a signed-in employee's) token and workspace header are never
 * sent, and a 401 never bounces the visitor to /login.
 *
 * Backend contract (src/recruitment, public routes):
 *   GET  /public/careers/:orgSlug/jobs              -> open jobs only
 *   POST /public/careers/:orgSlug/jobs/:id/apply    -> creates a Candidate (stage APPLIED)
 */
const publicClient = axios.create({
  baseURL: env.apiBaseUrl ?? undefined,
  headers: { 'Content-Type': 'application/json' },
})

export type PublicJob = {
  id: string
  title: string
  department: string
  location: string
  headcount?: number
  description?: string | null
  createdAt?: string
  /** The backend repeats the company's display name on every job. */
  companyName?: string
}

export type PublicCareers = {
  companyName: string | null
  jobs: PublicJob[]
}

export type ApplyPayload = {
  name: string
  email: string
  phone?: string
  resumeUrl?: string
}

type JobsResponse =
  | PublicJob[]
  | {
      jobs?: PublicJob[]
      organization?: { name?: string } | null
      organizationName?: string
      companyName?: string
    }

export const careersService = {
  async getJobs(orgSlug: string): Promise<PublicCareers> {
    const res = await publicClient.get<JobsResponse>(`/public/careers/${encodeURIComponent(orgSlug)}/jobs`)
    const body = res.data
    if (Array.isArray(body)) return { companyName: body[0]?.companyName ?? null, jobs: body }
    return {
      companyName: body?.companyName ?? body?.organizationName ?? body?.organization?.name ?? null,
      jobs: Array.isArray(body?.jobs) ? body.jobs : [],
    }
  },

  async apply(orgSlug: string, jobId: string, payload: ApplyPayload): Promise<void> {
    await publicClient.post(
      `/public/careers/${encodeURIComponent(orgSlug)}/jobs/${encodeURIComponent(jobId)}/apply`,
      payload,
    )
  },
}

import { apiClient, apiErrorMessage } from '@/services/apiClient'
import { hasBackend } from '@/config/env'

export type JobPosting = {
  id: string
  organizationId: string
  title: string
  department: string
  location: string
  type: string
  experienceLevel: string
  salaryRange?: string
  description: string
  requirements: string[]
  benefits: string[]
  headcount?: number
  status: 'OPEN' | 'CLOSED' | 'DRAFT' | 'PENDING'
  createdAt: string
  applicantCount?: number
}

/** Pipeline order. One step forward at a time; REJECTED from any open stage. */
export const CANDIDATE_STAGES = ['APPLIED', 'SCREENED', 'INTERVIEW', 'OFFERED', 'HIRED'] as const
export type CandidateStage = (typeof CANDIDATE_STAGES)[number] | 'REJECTED'

export type Candidate = {
  id: string
  organizationId?: string
  requisitionId: string
  name: string
  email: string
  phone?: string | null
  resumeUrl?: string | null
  stage: CandidateStage
  createdAt?: string
}

export type CreateJobPayload = {
  title: string
  department: string
  location: string
  headcount: number
  description?: string
  status?: 'DRAFT' | 'OPEN'
}

export type CreateCandidatePayload = {
  name: string
  email: string
  phone?: string
  resumeUrl?: string
  requisitionId: string
}

export class RecruitmentError extends Error {}

/** The API stores SCREENED/OFFERED and also accepts SCREENING/OFFER. */
function normaliseStage(stage: string): CandidateStage {
  const upper = String(stage ?? '').toUpperCase()
  if (upper === 'SCREENING') return 'SCREENED'
  if (upper === 'OFFER') return 'OFFERED'
  return upper as CandidateStage
}

export type JobApplication = {
  id: string
  jobPostingId: string
  organizationId: string
  candidateName: string
  email: string
  phone: string
  resumeUrl?: string
  coverLetter?: string
  experienceYears?: number
  expectedSalary?: string
  status: 'APPLIED' | 'SCREENED' | 'INTERVIEW' | 'OFFERED' | 'HIRED' | 'REJECTED'
  interviewDate?: string
  notes?: string
  rating?: number
  appliedAt: string
  jobTitle?: string
  department?: string
}

const SEED_JOBS: JobPosting[] = [
  {
    id: 'job-1',
    organizationId: 'org-alderway',
    title: 'Senior Full-Stack Engineer',
    department: 'Engineering',
    location: 'Remote / London',
    type: 'Full-time',
    experienceLevel: 'Senior (5+ yrs)',
    salaryRange: '£85,000 - £100,000',
    description: 'We are seeking an experienced full-stack engineer proficient in React, TypeScript, and NestJS.',
    requirements: ['5+ years modern web dev', 'React, TypeScript, Node.js', 'PostgreSQL or Prisma experience'],
    benefits: ['Flexible remote work', 'Health insurance', '£2,000 learning budget'],
    headcount: 2,
    status: 'OPEN',
    createdAt: '2026-03-01',
    applicantCount: 8,
  },
  {
    id: 'job-2',
    organizationId: 'org-alderway',
    title: 'Product Designer (UI/UX)',
    department: 'Design',
    location: 'London HQ',
    type: 'Full-time',
    experienceLevel: 'Mid-Senior (3+ yrs)',
    salaryRange: '£65,000 - £78,000',
    description: 'Lead visual design and user experience across Keystone desktop and mobile applications.',
    requirements: ['Figma mastery', 'Design system architecture', 'Strong micro-interaction portfolio'],
    benefits: ['Top-spec MacBook Pro', 'Gym membership', '28 days annual leave'],
    headcount: 1,
    status: 'OPEN',
    createdAt: '2026-03-05',
    applicantCount: 5,
  },
  {
    id: 'job-3',
    organizationId: 'org-alderway',
    title: 'HR Operations Specialist',
    department: 'People',
    location: 'London HQ',
    type: 'Full-time',
    experienceLevel: 'Mid (2+ yrs)',
    salaryRange: '£45,000 - £55,000',
    description: 'Support employee onboarding, leave management, compliance reporting, and internal culture.',
    requirements: ['HR operations experience', 'Familiar with UK employment standards', 'Great empathy and communication'],
    benefits: ['Subsidized lunches', 'Hybrid work policy', 'Pension match'],
    headcount: 1,
    status: 'OPEN',
    createdAt: '2026-03-10',
    applicantCount: 12,
  },
]

const SEED_APPLICATIONS: JobApplication[] = [
  {
    id: 'app-1',
    jobPostingId: 'job-1',
    organizationId: 'org-alderway',
    candidateName: 'Marcus Vance',
    email: 'marcus.v@example.com',
    phone: '+44 7700 900123',
    experienceYears: 6,
    expectedSalary: '£90,000',
    status: 'INTERVIEW',
    interviewDate: '2026-03-22',
    notes: 'Strong React & Node performance. Passed initial technical screening.',
    rating: 5,
    appliedAt: '2026-03-12',
    jobTitle: 'Senior Full-Stack Engineer',
    department: 'Engineering',
  },
  {
    id: 'app-2',
    jobPostingId: 'job-1',
    organizationId: 'org-alderway',
    candidateName: 'Clara Oswald',
    email: 'clara.oswald@example.com',
    phone: '+44 7700 900456',
    experienceYears: 4,
    expectedSalary: '£85,000',
    status: 'SCREENED',
    rating: 4,
    appliedAt: '2026-03-14',
    jobTitle: 'Senior Full-Stack Engineer',
    department: 'Engineering',
  },
  {
    id: 'app-3',
    jobPostingId: 'job-2',
    organizationId: 'org-alderway',
    candidateName: 'Elena Rostova',
    email: 'elena.rostova@example.com',
    phone: '+44 7700 900789',
    experienceYears: 5,
    expectedSalary: '£72,000',
    status: 'OFFERED',
    notes: 'Outstanding portfolio, culture fit verified with design team.',
    rating: 5,
    appliedAt: '2026-03-08',
    jobTitle: 'Product Designer (UI/UX)',
    department: 'Design',
  },
]

let mockJobs: JobPosting[] = [...SEED_JOBS]
let mockApps: JobApplication[] = [...SEED_APPLICATIONS]

export const recruitmentService = {
  // The public careers page has its own client: features/careers/careersService.ts.

  // ---- Signed-in recruitment (ATS) ----
  // These match /recruitment on the backend. Errors are thrown so the page can
  // show them; seed data is only used in local demo mode (no backend URL).

  getJobs: async (): Promise<JobPosting[]> => {
    if (!hasBackend) return mockJobs
    try {
      const res = await apiClient.get<JobPosting[]>('/recruitment/jobs')
      return res.data
    } catch (error) {
      throw new RecruitmentError(apiErrorMessage(error, 'Could not load job requisitions.'))
    }
  },

  /** DRAFT keeps it private; anything else goes to approval and opens once approved. */
  createJob: async (payload: CreateJobPayload): Promise<JobPosting> => {
    if (!hasBackend) {
      const job: JobPosting = {
        id: `job-${crypto.randomUUID().slice(0, 8)}`,
        organizationId: 'demo',
        title: payload.title,
        department: payload.department,
        location: payload.location,
        type: 'Full-time',
        experienceLevel: '',
        description: payload.description ?? '',
        requirements: [],
        benefits: [],
        headcount: payload.headcount,
        status: payload.status === 'DRAFT' ? 'DRAFT' : 'PENDING',
        createdAt: new Date().toISOString().slice(0, 10),
      }
      mockJobs = [job, ...mockJobs]
      return job
    }
    try {
      const res = await apiClient.post<JobPosting>('/recruitment/jobs', payload)
      return res.data
    } catch (error) {
      throw new RecruitmentError(apiErrorMessage(error, 'Could not create the job requisition.'))
    }
  },

  /** Sends a DRAFT job for approval. */
  submitJob: async (id: string): Promise<JobPosting> => {
    try {
      const res = await apiClient.post<JobPosting>(`/recruitment/jobs/${id}/submit`)
      return res.data
    } catch (error) {
      throw new RecruitmentError(apiErrorMessage(error, 'Could not send the job for approval.'))
    }
  },

  listCandidates: async (): Promise<Candidate[]> => {
    if (!hasBackend) {
      return mockApps.map((a) => ({
        id: a.id,
        requisitionId: a.jobPostingId,
        name: a.candidateName,
        email: a.email,
        phone: a.phone,
        stage: a.status,
        createdAt: a.appliedAt,
      }))
    }
    try {
      const res = await apiClient.get<Candidate[]>('/recruitment/candidates')
      return res.data.map((c) => ({ ...c, stage: normaliseStage(c.stage) }))
    } catch (error) {
      throw new RecruitmentError(apiErrorMessage(error, 'Could not load candidates.'))
    }
  },

  createCandidate: async (payload: CreateCandidatePayload): Promise<Candidate> => {
    try {
      const res = await apiClient.post<Candidate>('/recruitment/candidates', payload)
      return res.data
    } catch (error) {
      throw new RecruitmentError(apiErrorMessage(error, 'Could not add the candidate.'))
    }
  },

  /**
   * Moves a candidate one stage forward, or to REJECTED. HIRED also invites
   * them to the workspace, creates their employee record and starts onboarding.
   */
  updateCandidateStage: async (
    id: string,
    stage: CandidateStage,
    buddyEmployeeId?: string,
  ): Promise<Candidate> => {
    try {
      const res = await apiClient.patch<Candidate>(`/recruitment/candidates/${id}/stage`, {
        stage,
        ...(buddyEmployeeId ? { buddyEmployeeId } : {}),
      })
      return res.data
    } catch (error) {
      throw new RecruitmentError(apiErrorMessage(error, 'Could not move the candidate.'))
    }
  },

  /** Candidates in the older JobApplication shape (used by the AI Copilot). */
  getApplications: async (): Promise<JobApplication[]> => {
    const [candidates, jobs] = await Promise.all([
      recruitmentService.listCandidates(),
      recruitmentService.getJobs(),
    ])
    return candidates.map((c) => {
      const job = jobs.find((j) => j.id === c.requisitionId)
      return {
        id: c.id,
        jobPostingId: c.requisitionId,
        organizationId: job?.organizationId ?? '',
        candidateName: c.name,
        email: c.email,
        phone: c.phone ?? '',
        resumeUrl: c.resumeUrl ?? undefined,
        status: c.stage,
        appliedAt: String(c.createdAt ?? '').slice(0, 10),
        jobTitle: job?.title,
        department: job?.department,
      }
    })
  },
}

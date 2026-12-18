import { apiClient } from './apiClient'

export type AssignmentStatus = 'ASSIGNED' | 'STARTED' | 'COMPLETED'

export type MyAssignment = {
  id: string
  status: AssignmentStatus
  progress: number
  dueDate: string | null
  assignedAt: string
  completedAt: string | null
  selfEnrolled: boolean
  overdue: boolean
}

export type Course = {
  id: string
  title: string
  description: string | null
  category: string
  contentUrl: string | null
  durationMins: number
  isMandatory: boolean
  instructor: string | null
  createdAt: string
  /** The signed-in person's own assignment, if any. */
  myAssignment: MyAssignment | null
  /** Only for people who manage training. */
  stats: { assigned: number; completed: number; overdue: number } | null
}

export type CoursePayload = {
  title: string
  category: string
  durationMins: number
  description?: string | null
  contentUrl?: string | null
  isMandatory?: boolean
  instructor?: string | null
}

export type AssignPayload = {
  employeeIds?: string[]
  departments?: string[]
  dueDate?: string
}

export type AssignResult = { assigned: number; updated: number; alreadyCompleted: number; total: number }

export type LmsPeople = {
  employees: { id: string; name: string; department: string; jobTitle: string }[]
  departments: string[]
}

export type ReportRow = {
  assignmentId: string
  employeeId: string
  employeeName: string
  department: string
  courseId: string
  courseTitle: string
  isMandatory: boolean
  status: AssignmentStatus
  progress: number
  dueDate: string | null
  assignedAt: string
  completedAt: string | null
  overdue: boolean
}

export type LmsReport = {
  today: string
  summary: {
    assigned: number
    completed: number
    inProgress: number
    notStarted: number
    overdue: number
    completionRate: number
  }
  rows: ReportRow[]
}

export type Certificate = {
  certificateId: string
  recipient: string
  courseTitle: string
  category: string
  issuedOn: string
  organizationName: string
}

export const lmsService = {
  getCourses: async (): Promise<Course[]> => (await apiClient.get<Course[]>('/lms/courses')).data,

  createCourse: async (payload: CoursePayload): Promise<Course> =>
    (await apiClient.post<Course>('/lms/courses', payload)).data,

  updateCourse: async (id: string, payload: Partial<CoursePayload>): Promise<Course> =>
    (await apiClient.patch<Course>(`/lms/courses/${id}`, payload)).data,

  deleteCourse: async (id: string): Promise<void> => {
    await apiClient.delete(`/lms/courses/${id}`)
  },

  assign: async (id: string, payload: AssignPayload): Promise<AssignResult> =>
    (await apiClient.post<AssignResult>(`/lms/courses/${id}/assign`, payload)).data,

  unassign: async (courseId: string, assignmentId: string): Promise<void> => {
    await apiClient.delete(`/lms/courses/${courseId}/assignments/${assignmentId}`)
  },

  /** Sets the signed-in person's own progress (0 to 100). It never goes back. */
  updateProgress: async (courseId: string, progress: number): Promise<Course> =>
    (await apiClient.patch<Course>(`/lms/courses/${courseId}/progress`, { progress })).data,

  getCertificate: async (courseId: string): Promise<Certificate> =>
    (await apiClient.get<Certificate>(`/lms/courses/${courseId}/certificate`)).data,

  getReport: async (): Promise<LmsReport> => (await apiClient.get<LmsReport>('/lms/report')).data,

  getPeople: async (): Promise<LmsPeople> => (await apiClient.get<LmsPeople>('/lms/people')).data,
}

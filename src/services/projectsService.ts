import { apiClient } from './apiClient'

export type ProjectStatus = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED'

export type ProjectPerson = {
  id: string
  name: string
  department: string
  jobTitle: string
}

export type ProjectHours = {
  employeeId: string
  name: string
  loggedHours: number
  approvedHours: number
}

export type Project = {
  id: string
  name: string
  code: string
  client: string | null
  description: string | null
  status: ProjectStatus
  startDate: string | null
  endDate: string | null
  managerEmployeeId: string | null
  manager: ProjectPerson | null
  memberEmployeeIds: string[]
  members: ProjectPerson[]
  /** Hours on submitted + approved timesheets whose project matches the name or code. */
  loggedHours: number
  approvedHours: number
  /** Only for managers and the project's own manager, on the detail call. */
  hoursByEmployee?: ProjectHours[]
  createdAt: string
  updatedAt: string | null
}

export type ProjectPayload = {
  name: string
  code: string
  client?: string | null
  description?: string | null
  status?: ProjectStatus
  startDate?: string | null
  endDate?: string | null
  managerEmployeeId?: string | null
  memberEmployeeIds?: string[]
}

export const projectsService = {
  list: async (): Promise<Project[]> => (await apiClient.get<Project[]>('/projects')).data,

  get: async (id: string): Promise<Project> => (await apiClient.get<Project>(`/projects/${id}`)).data,

  /** Employees a manager can pick. Needs projects.manage or employees.manage. */
  people: async (): Promise<ProjectPerson[]> =>
    (await apiClient.get<ProjectPerson[]>('/projects/people')).data,

  create: async (payload: ProjectPayload): Promise<Project> =>
    (await apiClient.post<Project>('/projects', payload)).data,

  update: async (id: string, payload: Partial<ProjectPayload>): Promise<Project> =>
    (await apiClient.patch<Project>(`/projects/${id}`, payload)).data,

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/projects/${id}`)
  },
}

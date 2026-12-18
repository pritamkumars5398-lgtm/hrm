import { hasBackend } from '@/config/env'
import { apiClient, apiErrorMessage } from './apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import {
  DEPARTMENTS,
  EMPLOYEE_STATUSES,
  mockEmployees,
  type Employee,
  type EmployeeStatus,
} from '@/mock/mockEmployees'

export type { Employee, EmployeeStatus }
export { DEPARTMENTS, EMPLOYEE_STATUSES }

export type SortField = 'name' | 'department' | 'joinedAt' | 'status'
export type SortDirection = 'asc' | 'desc'

export type EmployeeQuery = {
  search?: string
  department?: string
  status?: EmployeeStatus | ''
  sortBy?: SortField
  sortDir?: SortDirection
  page?: number
  pageSize?: number
}

export type Paginated<T> = {
  rows: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  activeCount?: number
  inactiveCount?: number
}

export class EmployeeError extends Error {}

/** Fields an edit can change. Sent sparse — only what the form actually touched. */
export type EmployeeUpdate = {
  firstName?: string
  lastName?: string
  employeeId?: string
  contactNumber?: string
  homeAddress?: string
  dob?: string
  gender?: string
  financialDetails?: any
  jobTitle?: string
  department?: string
  startDate?: string
  employmentType?: string
  workLocation?: string
  managerId?: string
}

const LATENCY_MS = 550
const delay = () => new Promise((r) => setTimeout(r, LATENCY_MS))

const EMPLOYEE_STORAGE_KEY = 'keystone_employees'

function getStorageKey(): string {
  const activeOrgId = useAuthStore.getState().user?.activeOrganizationId
  if (activeOrgId && activeOrgId !== 'org-alderway') {
    return `${EMPLOYEE_STORAGE_KEY}_${activeOrgId}`
  }
  return EMPLOYEE_STORAGE_KEY
}

function loadEmployees(): Employee[] {
  const activeOrgId = useAuthStore.getState().user?.activeOrganizationId
  const isCustomOrg = activeOrgId && activeOrgId !== 'org-alderway'
  const key = getStorageKey()

  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {}

  // A brand-new custom organization starts clean with 0 employees until added
  if (isCustomOrg) {
    return []
  }

  return [...mockEmployees]
}

function saveEmployees(list: Employee[]) {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(list))
  } catch {}
}

/** Mutable copy with localStorage persistence so additions/edits persist. */
let mockState: Employee[] = loadEmployees()

function applyQuery(source: Employee[], query: EmployeeQuery): Paginated<Employee> {
  const {
    search = '',
    department = '',
    status = '',
    sortBy = 'name',
    sortDir = 'asc',
    page = 1,
    pageSize = 10,
  } = query

  const term = search.trim().toLowerCase()

  // Calculate counts across the entire source list (before pagination or filters)
  const activeCount = source.filter((e) => e.status !== 'INACTIVE').length
  const inactiveCount = source.filter((e) => e.status === 'INACTIVE').length

  let rows = source.filter((e) => {
    const matchesTerm =
      !term ||
      e.name.toLowerCase().includes(term) ||
      (e.employeeId ?? '').toLowerCase().includes(term) ||
      e.email.toLowerCase().includes(term) ||
      e.designation.toLowerCase().includes(term)

    const matchesDepartment = !department || e.department === department
    const matchesStatus = !status || e.status === status

    return matchesTerm && matchesDepartment && matchesStatus
  })

  rows = [...rows].sort((a, b) => {
    const factor = sortDir === 'asc' ? 1 : -1

    switch (sortBy) {
      case 'joinedAt':
        return a.joinedAt.localeCompare(b.joinedAt) * factor
      case 'department':
        return (a.department.localeCompare(b.department) || a.name.localeCompare(b.name)) * factor
      case 'status':
        return (a.status.localeCompare(b.status) || a.name.localeCompare(b.name)) * factor
      default:
        return a.name.localeCompare(b.name) * factor
    }
  })

  const total = rows.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize

  return {
    rows: rows.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
    activeCount,
    inactiveCount,
  }
}

export const employeeService = {
  async getAll(query: EmployeeQuery = {}, apiStatus?: 'ACTIVE' | 'INACTIVE' | 'ALL'): Promise<Paginated<Employee>> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.get<Employee[]>('/employees', { params: { status: apiStatus || 'ALL' } })
        return applyQuery(data, query)
      } catch (error) {
        throw new EmployeeError(apiErrorMessage(error, 'We could not load the employee directory.'))
      }
    }

    await delay()
    mockState = loadEmployees()
    return applyQuery(mockState, query)
  },

  async getMe(): Promise<Employee> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.get<Employee>('/employees/me')
        return data
      } catch (error) {
        throw new EmployeeError(apiErrorMessage(error, 'Could not load your employee profile.'))
      }
    }
    await delay()
    return mockState[0]!
  },

  /** Self-service: an employee may change only their own phone and home address. */
  async updateMe(patch: { contactNumber?: string; homeAddress?: string }): Promise<Employee> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.patch<Employee>('/employees/me', patch)
        return data
      } catch (error) {
        throw new EmployeeError(apiErrorMessage(error, 'We could not save your profile.'))
      }
    }
    await delay()
    const current = mockState[0]!
    const updated: Employee = {
      ...current,
      ...(patch.contactNumber !== undefined ? { phone: patch.contactNumber } : {}),
      ...(patch.homeAddress !== undefined ? { homeAddress: patch.homeAddress } : {}),
    }
    mockState = [updated, ...mockState.slice(1)]
    return updated
  },

  async getById(id: string): Promise<Employee> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.get<Employee>(`/employees/${id}`)
        return data
      } catch (error) {
        throw new EmployeeError(apiErrorMessage(error, 'That employee no longer exists.'))
      }
    }

    await delay()
    const employee = mockState.find((e) => e.id === id)
    if (!employee) throw new EmployeeError('That employee no longer exists.')

    return employee
  },

  async update(id: string, patch: EmployeeUpdate): Promise<Employee> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.patch<Employee>(`/employees/${id}`, patch)
        return data
      } catch (error) {
        throw new EmployeeError(apiErrorMessage(error, 'We could not save those changes.'))
      }
    }

    await delay()
    const index = mockState.findIndex((e) => e.id === id)
    if (index === -1) throw new EmployeeError('That employee no longer exists.')

    const current = mockState[index]!
    const name = `${patch.firstName ?? current.firstName ?? current.name.split(' ')[0]} ${
      patch.lastName ?? current.lastName ?? current.name.split(' ').slice(1).join(' ')
    }`.trim()
    const updated: Employee = {
      ...current,
      ...(patch.firstName !== undefined ? { firstName: patch.firstName } : {}),
      ...(patch.lastName !== undefined ? { lastName: patch.lastName } : {}),
      ...(patch.employeeId !== undefined ? { employeeId: patch.employeeId } : {}),
      ...(patch.contactNumber !== undefined ? { phone: patch.contactNumber } : {}),
      ...(patch.homeAddress !== undefined ? { homeAddress: patch.homeAddress } : {}),
      ...(patch.jobTitle !== undefined ? { designation: patch.jobTitle } : {}),
      ...(patch.department !== undefined ? { department: patch.department } : {}),
      ...(patch.workLocation !== undefined ? { location: patch.workLocation } : {}),
      ...(patch.startDate !== undefined ? { joinedAt: patch.startDate } : {}),
      name,
    }
    mockState = mockState.map((e) => (e.id === id ? updated : e))
    saveEmployees(mockState)
    return updated
  },

  async create(payload: Partial<Employee> & { firstName: string; lastName: string; email: string; department: string; designation: string }): Promise<Employee> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<Employee>('/employees', payload)
        return data
      } catch (error) {
        throw new EmployeeError(apiErrorMessage(error, 'Could not create employee record.'))
      }
    }

    await delay()

    const name = `${payload.firstName} ${payload.lastName}`.trim()
    const initials = `${payload.firstName[0] ?? ''}${payload.lastName[0] ?? ''}`.toUpperCase() || 'EM'
    const newEmp: Employee = {
      id: `emp-${crypto.randomUUID().slice(0, 8)}`,
      organizationId: 'org-alderway',
      name,
      avatarInitials: initials,
      email: payload.email.toLowerCase().trim(),
      phone: payload.phone ?? '',
      department: payload.department,
      designation: payload.designation,
      status: 'ACTIVE',
      employmentType: (payload.employmentType as any) ?? 'Full-time',
      location: payload.location ?? 'Office',
      joinedAt: payload.joinedAt ?? new Date().toISOString().slice(0, 10),
      managerName: payload.managerName ?? 'Priya Nair',
      employmentHistory: [],
      documents: [],
      firstName: payload.firstName,
      lastName: payload.lastName,
      employeeId: payload.employeeId ?? `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
      homeAddress: payload.homeAddress ?? '',
    }

    mockState = [newEmp, ...mockState]
    saveEmployees(mockState)
    return newEmp
  },

  async remove(id: string): Promise<void> {
    if (hasBackend) {
      try {
        await apiClient.delete(`/employees/${id}`)
        return
      } catch (error) {
        throw new EmployeeError(apiErrorMessage(error, 'We could not delete that record.'))
      }
    }

    await delay()
    mockState = mockState.filter((e) => e.id !== id)
    saveEmployees(mockState)
  },

  // ── Sub-resource fetchers (real API only) ──────────────────────────────

  async getAttendance(id: string): Promise<any[]> {
    try {
      const { data } = await apiClient.get<any[]>(`/employees/${id}/attendance`)
      return data
    } catch {
      return []
    }
  },

  async getLeave(id: string): Promise<any[]> {
    try {
      const { data } = await apiClient.get<any[]>(`/employees/${id}/leave`)
      return data
    } catch {
      return []
    }
  },

  async getPayroll(id: string): Promise<any[]> {
    try {
      const { data } = await apiClient.get<any[]>(`/employees/${id}/payroll`)
      return data
    } catch {
      return []
    }
  },

  async getPerformance(id: string): Promise<{ goals: any[]; reviews: any[] }> {
    try {
      const { data } = await apiClient.get<{ goals: any[]; reviews: any[] }>(`/employees/${id}/performance`)
      return data
    } catch {
      return { goals: [], reviews: [] }
    }
  },

  async getDocuments(id: string): Promise<any[]> {
    try {
      const { data } = await apiClient.get<any[]>(`/employees/${id}/documents`)
      return data
    } catch {
      return []
    }
  },

  async getHistory(id: string): Promise<{ employmentHistory: any[]; auditLogs: any[] }> {
    try {
      const { data } = await apiClient.get<{ employmentHistory: any[]; auditLogs: any[] }>(`/employees/${id}/history`)
      return data
    } catch {
      return { employmentHistory: [], auditLogs: [] }
    }
  },

  getDepartmentOptions() {
    return DEPARTMENTS.map((d) => ({ value: d, label: d }))
  },
}

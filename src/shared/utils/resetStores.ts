import type { StoreApi, UseBoundStore } from 'zustand'
import { useAuthStore } from '@/features/auth/store/authStore'
import { useDashboardStore } from '@/features/dashboard/store/dashboardStore'
import { useLeaveStore } from '@/features/leave/store/leaveStore'
import { useAttendanceStore } from '@/features/attendance/store/attendanceStore'
import { usePayslipStore } from '@/features/payroll/store/payslipStore'
import { useSalaryStore } from '@/features/payroll/store/salaryStore'
import { usePerformanceStore } from '@/features/performance/store/performanceStore'
import { useEmployeeStore } from '@/features/employees/store/employeeStore'
import { useTeamStore } from '@/features/team/store/teamStore'
import { useNotificationsStore } from '@/features/notifications/store/notificationsStore'
import { useFormStore } from '@/features/forms/store/formStore'
import { useOnboardingStore } from '@/features/onboarding/store/onboardingStore'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyStore = UseBoundStore<StoreApi<any>>

/**
 * Every per-user data store. Add new feature stores here so the next person to
 * sign in on this tab never sees the previous person's data.
 */
const FEATURE_STORES: AnyStore[] = [
  useDashboardStore,
  useLeaveStore,
  useAttendanceStore,
  usePayslipStore,
  useSalaryStore,
  usePerformanceStore,
  useEmployeeStore,
  useTeamStore,
  useNotificationsStore,
  useFormStore,
]

/** Puts every feature store back to its first-load state. */
export function resetAllStores(options?: { keepSignupWizard?: boolean }) {
  for (const store of FEATURE_STORES) {
    store.setState(store.getInitialState(), true)
  }
  // The signup wizard reads its saved answers right as the company is created
  // (which switches the active company), so keep it in that one case.
  if (!options?.keepSignupWizard) {
    useOnboardingStore.setState(useOnboardingStore.getInitialState(), true)
  }
}

/**
 * Runs resetAllStores on logout, on login, and when someone switches company:
 * any change of signed-in user or active workspace drops the cached data.
 */
let wired = false
export function wireStoreResetOnSessionChange() {
  if (wired) return
  wired = true
  useAuthStore.subscribe((state, prev) => {
    const userChanged = state.user?.id !== prev.user?.id
    const orgChanged = state.user?.activeOrganizationId !== prev.user?.activeOrganizationId
    const loggedOut = prev.isAuthenticated && !state.isAuthenticated
    if (userChanged || loggedOut) resetAllStores()
    else if (orgChanged) resetAllStores({ keepSignupWizard: true })
  })
}

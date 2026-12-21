import { Navigate, Route, Routes } from 'react-router-dom'
import LandingPage from '@/features/landing/LandingPage'
import LoginPage from '@/features/auth/LoginPage'
import RequestAccessPage from '@/features/auth/RequestAccessPage'
import ForgotPasswordPage from '@/features/auth/ForgotPasswordPage'
import ResetPasswordPage from '@/features/auth/ResetPasswordPage'
import RequireAuth from '@/features/auth/components/RequireAuth'
import RequireModule from '@/features/auth/components/RequireModule'
import PersonalDetailsStep from '@/features/onboarding/PersonalDetailsStep'
import CompanyDetailsStep from '@/features/onboarding/CompanyDetailsStep'
import DashboardLayout from '@/shared/layouts/DashboardLayout'
import DashboardHome from '@/features/dashboard/DashboardHome'
import TeamMembersPage from '@/features/team/TeamMembersPage'
import EmployeesPage from '@/features/employees/EmployeesPage'
import AddEmployeePage from '@/features/employees/components/AddEmployeePage'
import ProfilePage from '@/features/employees/ProfilePage'
import FormerEmployeesPage from '@/features/employees/FormerEmployeesPage'
import OffboardingPage from '@/features/offboarding/OffboardingPage'
import AttendancePage from '@/features/attendance/AttendancePage'
import LeavePage from '@/features/leave/LeavePage'
import PayrollPage from '@/features/payroll/PayrollPage'
import PayslipPage from '@/features/payroll/PayslipPage'
import MyPayslipPage from '@/features/payroll/MyPayslipPage'
import PerformancePage from '@/features/performance/PerformancePage'
import DocumentsPage from '@/features/documents/DocumentsPage'
import ReportsPage from '@/features/reports/ReportsPage'
import SettingsPage from '@/features/settings/SettingsPage'
import PlanAndBillingPage from '@/features/billing/PlanAndBillingPage'
import HelpAndSupportPage from '@/features/support/HelpAndSupportPage'
import RecruitmentPage from '@/features/recruitment/RecruitmentPage'
import TimesheetsPage from '@/features/timesheets/TimesheetsPage'
import AssetsPage from '@/features/assets/AssetsPage'
import ExpensesPage from '@/features/expenses/ExpensesPage'
import TravelPage from '@/features/travel/TravelPage'
import HelpdeskPage from '@/features/helpdesk/HelpdeskPage'
import ApprovalsPage from '@/features/approvals/ApprovalsPage'
import AuditLogsPage from '@/features/auditlogs/AuditLogsPage'
import ApiKeysPage from '@/features/developers/ApiKeysPage'
import McpPage from '@/features/developers/McpPage'
import IntegrationsPage from '@/features/integrations/IntegrationsPage'
import LMSPage from '@/features/lms/LMSPage'
import EngagementPage from '@/features/engagement/EngagementPage'
import CommunicationPage from '@/features/communication/CommunicationPage'
import AnnouncementsPage from '@/features/communication/AnnouncementsPage'
import ProjectsPage from '@/features/projects/ProjectsPage'
import WorkflowsPage from '@/features/workflows/WorkflowsPage'
import CompliancePage from '@/features/compliance/CompliancePage'
import CareersPage from '@/features/careers/CareersPage'
import AICopilotPage from '@/features/ai/AICopilotPage'
import OnboardingTrackerPage from '@/features/onboarding/OnboardingTrackerPage'
import FormsListPage from '@/features/forms/FormsListPage'
import FormBuilder from '@/features/forms/FormBuilder'
import MyFormsPage from '@/features/forms/MyFormsPage'
import FillFormPage from '@/features/forms/FillFormPage'
import HolidayCalendarPage from '@/features/leave/HolidayCalendarPage'
import NotificationsPage from '@/features/notifications/NotificationsPage'
import ComingSoon from '@/shared/components/ComingSoon'
import SuperAdminLoginPage from '@/features/superadmin/auth/SuperAdminLoginPage'
import SuperAdminProtectedRoute from '@/features/superadmin/auth/SuperAdminProtectedRoute'
import SuperAdminLayout from '@/features/superadmin/layout/SuperAdminLayout'
import ComponentGalleryPage from '@/features/superadmin/pages/ComponentGalleryPage'
import SuperAdminDashboard from '@/features/superadmin/pages/SuperAdminDashboard'
import CompaniesListPage from '@/features/superadmin/pages/CompaniesListPage'
import CompanyWizardPage from '@/features/superadmin/pages/CompanyWizardPage'
import CompanyDetailPage from '@/features/superadmin/pages/CompanyDetailPage'
import ArchivedCompaniesPage from '@/features/superadmin/pages/ArchivedCompaniesPage'
import SubscriptionsListPage from '@/features/superadmin/pages/SubscriptionsListPage'
import ExpiringSubscriptionsPage from '@/features/superadmin/pages/ExpiringSubscriptionsPage'
import PlansPage from '@/features/superadmin/pages/PlansPage'
import RemindersPage from '@/features/superadmin/pages/RemindersPage'
import MessageLogsPage from '@/features/superadmin/pages/MessageLogsPage'
import SupportTicketsPage from '@/features/superadmin/pages/SupportTicketsPage'
import EnquiriesPage from '@/features/superadmin/pages/EnquiriesPage'
import InvoicesPage from '@/features/superadmin/pages/InvoicesPage'
import SuperAdminAnnouncementsPage from '@/features/superadmin/pages/AnnouncementsPage'
import AnalyticsPage from '@/features/superadmin/pages/AnalyticsPage'
import SuperAdminAuditLogsPage from '@/features/superadmin/pages/AuditLogsPage'
import TeamPage from '@/features/superadmin/pages/TeamPage'
import SuperAdminSettingsPage from '@/features/superadmin/pages/SettingsPage'
import { useEffect } from 'react'
import { registerWorkspaceGetter } from '@/services/apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import { authService } from '@/services/authService'
import { hasBackend } from '@/config/env'
import { wireStoreResetOnSessionChange } from '@/shared/utils/resetStores'

// Wire up the active workspace so every API request includes X-Workspace-Id.
// This runs once at module-load time before any request is made.
registerWorkspaceGetter(() => useAuthStore.getState().user?.activeOrganizationId)
// Logout, login as someone else, or a company switch wipes every feature store.
wireStoreResetOnSessionChange()

export default function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const setSession = useAuthStore((s) => s.setSession)
  const clearSession = useAuthStore((s) => s.clearSession)

  useEffect(() => {
    if (isAuthenticated && hasBackend) {
      authService.me()
        .then((user) => {
          if (user) {
            setSession(user)
          } else {
            clearSession()
          }
        })
        .catch(() => {
          clearSession()
        })
    }
  }, [isAuthenticated, setSession, clearSession])

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/request-access" element={<RequestAccessPage />} />
      <Route path="/register" element={<Navigate to="/request-access" replace />} />
      <Route path="/signup" element={<Navigate to="/request-access" replace />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      {/* Public, no login: one company's open jobs and apply form. */}
      <Route path="/careers/:orgSlug" element={<CareersPage />} />

      <Route
        path="/onboarding"
        element={
          <RequireAuth>
            <PersonalDetailsStep />
          </RequireAuth>
        }
      />
      <Route
        path="/onboarding/company"
        element={
          <RequireAuth>
            <CompanyDetailsStep />
          </RequireAuth>
        }
      />

      <Route
        path="/dashboard"
        element={
          <RequireAuth>
            <DashboardLayout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardHome />} />
        
        <Route path="profile" element={<ProfilePage />} />
        <Route path="former-employees" element={<RequireModule permission="employees.view"><FormerEmployeesPage /></RequireModule>} />
        {/* Open to everyone: employees resign here; HR sees all exits (page is role-aware). */}
        <Route path="offboarding" element={<OffboardingPage />} />
        
        <Route path="add-company" element={<CompanyDetailsStep isAdditional />} />
        <Route path="team" element={<RequireModule module="team"><TeamMembersPage /></RequireModule>} />
        <Route path="employees" element={<RequireModule module="employees"><EmployeesPage /></RequireModule>} />
        <Route path="employees/new" element={<RequireModule permission="employees.manage"><AddEmployeePage /></RequireModule>} />
        
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="leave" element={<LeavePage />} />
        <Route path="payroll" element={<RequireModule module="payroll"><PayrollPage /></RequireModule>} />
        <Route path="payroll/payslip/:employeeId" element={<RequireModule module="payroll"><PayslipPage /></RequireModule>} />
        <Route path="payslip" element={<MyPayslipPage />} />
        <Route path="performance" element={<RequireModule module="performance"><PerformancePage /></RequireModule>} />
        <Route path="documents" element={<RequireModule module="documents"><DocumentsPage /></RequireModule>} />
        <Route path="reports" element={<RequireModule module="reports"><ReportsPage /></RequireModule>} />
        <Route path="settings" element={<RequireModule module="settings" ownerOnly><SettingsPage /></RequireModule>} />
        <Route path="billing" element={<RequireModule module="billing"><PlanAndBillingPage /></RequireModule>} />
        <Route path="support" element={<HelpAndSupportPage />} />

        {/* Enterprise Modules */}
        <Route path="recruitment" element={<RequireModule module="recruitment"><RecruitmentPage /></RequireModule>} />
        <Route path="onboarding-tracker" element={<OnboardingTrackerPage />} />
        <Route path="timesheets" element={<TimesheetsPage />} />
        <Route path="assets" element={<RequireModule module="assets"><AssetsPage /></RequireModule>} />
        <Route path="expenses" element={<RequireModule module="expenses"><ExpensesPage /></RequireModule>} />
        <Route path="travel" element={<RequireModule module="travel"><TravelPage /></RequireModule>} />
        <Route path="helpdesk" element={<HelpdeskPage />} />
        <Route path="approvals" element={<RequireModule module="approvals"><ApprovalsPage /></RequireModule>} />
        <Route path="audit-logs" element={<RequireModule module="audit-logs" ownerOnly><AuditLogsPage /></RequireModule>} />
        <Route path="developers/api-keys" element={<RequireModule module="api-keys" permission="developers.manage"><ApiKeysPage /></RequireModule>} />
        <Route path="developers/mcp" element={<RequireModule module="mcp" permission="developers.manage"><McpPage /></RequireModule>} />
        <Route path="integrations" element={<RequireModule module="integrations" permission={['settings.manage', 'employees.manage']}><IntegrationsPage /></RequireModule>} />
        <Route path="lms" element={<LMSPage />} />
        <Route path="engagement" element={<EngagementPage />} />
        <Route path="communication" element={<CommunicationPage />} />
        <Route path="workflows" element={<RequireModule module="workflows"><WorkflowsPage /></RequireModule>} />
        <Route path="compliance" element={<RequireModule module="compliance"><CompliancePage /></RequireModule>} />
        <Route path="ai-copilot" element={<AICopilotPage />} />
        <Route path="holiday-calendar" element={<HolidayCalendarPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="announcements" element={<RequireModule allowedRoles={['OWNER', 'HR']}><AnnouncementsPage /></RequireModule>} />

        {/* Custom Forms */}
        <Route path="forms" element={<FormsListPage />} />
        <Route path="forms/builder" element={<RequireModule allowedRoles={['OWNER', 'HR']}><FormBuilder /></RequireModule>} />
        <Route path="my-forms" element={<MyFormsPage />} />
        <Route path="forms/fill/:formId" element={<FillFormPage />} />
      </Route>

      <Route path="/announcements" element={<Navigate to="/dashboard/announcements" replace />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* ── SUPER ADMIN PLATFORM OWNER CONSOLE (PART 2) ── */}
      <Route path="/superadmin/login" element={<SuperAdminLoginPage />} />
      <Route
        path="/superadmin"
        element={
          <SuperAdminProtectedRoute>
            <SuperAdminLayout />
          </SuperAdminProtectedRoute>
        }
      >
        <Route index element={<SuperAdminDashboard />} />

        {/* COMPANIES */}
        <Route path="companies" element={<CompaniesListPage />} />
        <Route path="companies/new" element={<CompanyWizardPage />} />
        <Route path="companies/:id/edit" element={<CompanyWizardPage />} />
        <Route path="companies/:id" element={<CompanyDetailPage />} />
        <Route path="companies/archived" element={<ArchivedCompaniesPage />} />

        {/* SUBSCRIPTIONS & BILLING */}
        <Route path="subscriptions" element={<SubscriptionsListPage />} />
        <Route path="subscriptions/expiring" element={<ExpiringSubscriptionsPage />} />
        <Route path="plans" element={<PlansPage />} />
        <Route path="invoices" element={<InvoicesPage />} />
        <Route path="payments" element={<InvoicesPage />} />

        {/* COMMUNICATION */}
        <Route path="communication/templates" element={<RemindersPage />} />
        <Route path="reminders" element={<RemindersPage />} />
        <Route path="communication/logs" element={<MessageLogsPage />} />
        <Route path="messages" element={<MessageLogsPage />} />
        <Route path="communication/announcements" element={<SuperAdminAnnouncementsPage />} />
        <Route path="announcements" element={<SuperAdminAnnouncementsPage />} />

        {/* SUPPORT & GROWTH */}
        <Route path="support" element={<SupportTicketsPage />} />
        <Route path="enquiries" element={<EnquiriesPage />} />

        {/* PLATFORM */}
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="audit-logs" element={<SuperAdminAuditLogsPage />} />
        <Route path="team" element={<TeamPage />} />
        <Route path="settings" element={<SuperAdminSettingsPage />} />

        {/* DESIGN SYSTEM GALLERY */}
        <Route path="_components" element={<ComponentGalleryPage />} />
      </Route>

      <Route path="*" element={<ComingSoon title="Page not found" />} />
    </Routes>
  )
}

import {
  BarChart3,
  Banknote,
  CalendarDays,
  Clock,
  FileText,
  LayoutDashboard,
  Receipt,
  Settings,
  Target,
  Users,
  User,
  UserPlus,
  Briefcase,
  UserCheck,
  Timer,
  GraduationCap,
  Laptop,
  CreditCard,
  Plane,
  LifeBuoy,
  HeartHandshake,
  MessageSquare,
  FormInput,
  GitBranch,
  ShieldCheck,
  Sparkles,
  FolderKanban,
  Megaphone,
  Bell,
  Calendar,
  ClipboardCheck,
  ClipboardList,
  ScrollText,
  UserMinus,
  KeyRound,
  Server,
  Plug,
  type LucideIcon,
} from 'lucide-react'

export type ModuleKey =
  | 'dashboard'
  | 'profile'
  | 'employees'
  | 'recruitment'
  | 'onboarding'
  | 'attendance'
  | 'leave'
  | 'payroll'
  | 'payslip'
  | 'timesheets'
  | 'performance'
  | 'lms'
  | 'assets'
  | 'expenses'
  | 'travel'
  | 'helpdesk'
  | 'engagement'
  | 'communication'
  | 'documents'
  | 'forms'
  | 'workflows'
  | 'reports'
  | 'compliance'
  | 'ai-copilot'
  | 'superadmin'
  | 'billing'
  | 'support'
  | 'team'
  | 'settings'
  | 'holidays'
  | 'notifications'
  | 'projects'
  | 'announcements'
  | 'approvals'
  | 'audit-logs'
  | 'my-forms'
  | 'offboarding'
  | 'api-keys'
  | 'mcp'
  | 'integrations'

export type NavItem = {
  key: ModuleKey
  label: string
  path: string
  icon: LucideIcon
  description?: string
  /** Sidebar grouping — modules vs. administrative/AI tools. */
  group: 'main' | 'operations' | 'engagement' | 'ai_saas' | 'admin'
}

export const NAV_ITEMS: NavItem[] = [
  // Main Core HR
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, group: 'main' },
  { key: 'employees', label: 'Employees', path: '/dashboard/employees', icon: Users, group: 'main' },
  { key: 'attendance', label: 'Attendance', path: '/dashboard/attendance', icon: Clock, group: 'main' },
  { key: 'leave', label: 'Leave Planner', path: '/dashboard/leave', icon: CalendarDays, group: 'main' },
  { key: 'payroll', label: 'Payroll', path: '/dashboard/payroll', icon: Banknote, group: 'main' },
  { key: 'payslip', label: 'My Payslip', path: '/dashboard/payslip', icon: Receipt, group: 'main' },
  { key: 'performance', label: 'Performance', path: '/dashboard/performance', icon: Target, group: 'main' },

  // Operations & Talent
  { key: 'recruitment', label: 'Recruitment (ATS)', path: '/dashboard/recruitment', icon: Briefcase, group: 'operations' },
  { key: 'onboarding', label: 'Digital Onboarding', path: '/dashboard/onboarding-tracker', icon: UserCheck, group: 'operations' },
  { key: 'timesheets', label: 'Time Tracking', path: '/dashboard/timesheets', icon: Timer, group: 'operations' },
  { key: 'lms', label: 'LMS Academy', path: '/dashboard/lms', icon: GraduationCap, group: 'operations' },
  { key: 'assets', label: 'Asset Management', path: '/dashboard/assets', icon: Laptop, group: 'operations' },
  { key: 'expenses', label: 'Expense Claims', path: '/dashboard/expenses', icon: CreditCard, group: 'operations' },
  { key: 'travel', label: 'Travel Desk', path: '/dashboard/travel', icon: Plane, group: 'operations' },
  { key: 'helpdesk', label: 'Helpdesk Tickets', path: '/dashboard/helpdesk', icon: LifeBuoy, group: 'operations' },

  // Engagement & Docs
  { key: 'engagement', label: 'Engagement & Kudos', path: '/dashboard/engagement', icon: HeartHandshake, group: 'engagement' },
  { key: 'communication', label: 'Chat & WhatsApp', path: '/dashboard/communication', icon: MessageSquare, group: 'engagement' },
  { key: 'documents', label: 'Document Center', path: '/dashboard/documents', icon: FileText, group: 'engagement' },
  { key: 'forms', label: 'Form Builder', path: '/dashboard/forms', icon: FormInput, group: 'engagement' },

  // Workflows & AI
  { key: 'workflows', label: 'Workflow Engine', path: '/dashboard/workflows', icon: GitBranch, group: 'ai_saas' },
  { key: 'reports', label: 'Reports & Analytics', path: '/dashboard/reports', icon: BarChart3, group: 'ai_saas' },
  { key: 'compliance', label: 'Statutory Compliance', path: '/dashboard/compliance', icon: ShieldCheck, group: 'ai_saas' },
  { key: 'ai-copilot', label: 'AI HR Copilot', path: '/dashboard/ai-copilot', icon: Sparkles, group: 'ai_saas' },

  // Admin
  { key: 'billing', label: 'Plan & Billing', path: '/dashboard/billing', icon: CreditCard, group: 'admin' },
  { key: 'support', label: 'Help & Support', path: '/dashboard/support', icon: LifeBuoy, group: 'admin' },
  { key: 'team', label: 'Team Members', path: '/dashboard/team', icon: UserPlus, group: 'admin' },
  { key: 'settings', label: 'Settings', path: '/dashboard/settings', icon: Settings, group: 'admin' },
  { key: 'projects', label: 'Projects', path: '/dashboard/projects', icon: FolderKanban, group: 'operations' },
  { key: 'announcements', label: 'Announcements', path: '/dashboard/announcements', icon: Megaphone, group: 'engagement' },
  { key: 'holidays', label: 'Holiday Calendar', path: '/dashboard/holiday-calendar', icon: Calendar, group: 'operations' },
  { key: 'notifications', label: 'Notifications', path: '/dashboard/notifications', icon: Bell, group: 'engagement' },
  { key: 'approvals', label: 'Approvals', path: '/dashboard/approvals', icon: ClipboardCheck, group: 'main' },
  { key: 'my-forms', label: 'My Forms', path: '/dashboard/my-forms', icon: ClipboardList, group: 'engagement' },
  { key: 'audit-logs', label: 'Audit Logs', path: '/dashboard/audit-logs', icon: ScrollText, group: 'admin' },
  { key: 'offboarding', label: 'Offboarding', path: '/dashboard/offboarding', icon: UserMinus, group: 'main' },
  { key: 'api-keys', label: 'API keys', path: '/dashboard/developers/api-keys', icon: KeyRound, group: 'admin' },
  { key: 'mcp', label: 'MCP server', path: '/dashboard/developers/mcp', icon: Server, group: 'admin' },
  { key: 'integrations', label: 'Integrations', path: '/dashboard/integrations', icon: Plug, group: 'admin' },
]

export type PermissionMatrix = Record<ModuleKey, string[]>

/**
 * For each module, lists which permissions grant access.
 * Empty array [] means "always granted to everyone" (see ALWAYS_GRANTED).
 * Modules with required permissions are hidden from sidebar if user lacks them.
 */
export const PERMISSION_MODULES: PermissionMatrix = {
  dashboard: [],           // Always granted
  profile: [],             // Always granted
  employees: ['employees.view', 'employees.manage'],
  recruitment: ['recruitment.view', 'recruitment.manage'],
  onboarding: ['onboarding.view', 'onboarding.manage'],
  attendance: [],          // Always granted
  leave: [],               // Always granted
  payroll: ['payroll.view', 'payroll.manage'],
  payslip: [],             // Handled separately by canAccessPayslip()
  timesheets: ['timesheets.view', 'timesheets.manage'],
  performance: ['performance.view', 'performance.manage'],
  lms: [],                 // Everyone takes their assigned training; authoring needs lms.manage (server-checked)
  assets: ['assets.view', 'assets.manage'],
  expenses: ['expenses.view', 'expenses.manage'],
  travel: ['travel.view', 'travel.manage'],
  helpdesk: ['helpdesk.view', 'helpdesk.manage'],
  engagement: ['engagement.view', 'engagement.manage'],
  communication: ['communication.view', 'communication.manage'],
  documents: ['documents.view', 'documents.manage'],
  forms: ['forms.view', 'forms.manage'],
  workflows: ['workflows.manage'],
  reports: ['reports.view'],
  compliance: ['compliance.view', 'compliance.manage'],
  'ai-copilot': ['ai-copilot.view'],
  superadmin: ['settings.manage'],
  billing: ['settings.manage'],
  support: [],
  team: ['team.view', 'team.invite', 'team.managePermissions'],
  settings: ['settings.manage'],
  holidays: [],
  notifications: [],
  projects: [],
  announcements: [],
  // Open to all: employees resign here; the page shows HR tools only to employees.view/manage.
  offboarding: [],
  // Anyone who can decide at least one kind of request (mirrors the backend's
  // approvals MODULE_KEYS). reports.view never counts.
  approvals: [
    'approvals.manage',
    'leave.approve',
    'leave.manage',
    'payroll.manage',
    'expenses.manage',
    'employees.manage',
    'travel.manage',
    'recruitment.manage',
    'attendance.manage',
    'compliance.manage',
  ],
  'audit-logs': [], // Owner only — see OWNER_ONLY
  'my-forms': [],
  'api-keys': ['developers.manage'],
  mcp: ['developers.manage'],
  integrations: ['settings.manage', 'employees.manage'],
}

/** Modules only a full-access member (`*`) can open. */
export const OWNER_ONLY: ModuleKey[] = ['settings', 'audit-logs']

/**
 * Modules whose route is behind a permission check. Role sidebars only show
 * these when canAccess() says yes, so a link never leads to "no access".
 */
const GUARDED_MODULES: ModuleKey[] = [
  'employees',
  'payroll',
  'performance',
  'documents',
  'reports',
  'team',
  'settings',
  'billing',
  'approvals',
  'audit-logs',
  'recruitment',
  'assets',
  'expenses',
  'travel',
  'workflows',
  'compliance',
  'api-keys',
  'mcp',
  'integrations',
]

/**
 * Modules nobody can be locked out of.
 *
 * `dashboard` is every role's landing page — removing it strands them on a page
 * they cannot see. The Owner keeps everything unconditionally, so an admin cannot
 * revoke their own Settings access and lock themselves out of the very screen
 * that would undo it. `attendance` is here too — checking yourself in/out and
 * seeing your own history is baseline self-service, not a granted privilege;
 * `attendance.manage` only changes what the page shows once you're on it
 * (company-wide vs. just you), decided server-side (§4.1). `payslip` is NOT
 * unconditional like the others — see the carve-out in `canAccess` below.
 */
export const ALWAYS_GRANTED: ModuleKey[] = ['dashboard', 'profile', 'attendance', 'leave']

/**
 * Payslip is the "my own payslip" ESS view, distinct from the Payroll
 * management module. Anyone who manages payroll (or holds full access, i.e.
 * the Owner) administers *other people's* payslips through Payroll itself —
 * they don't get a separate "my payslip" tab.
 */
export function canAccessPayslip(permissions: string[] | undefined): boolean {
  const perms = permissions ?? []
  if (perms.includes('*')) return false
  if (perms.includes('payroll.manage')) return false
  return true
}

export function canAccess(permissions: string[] | undefined, moduleKey: ModuleKey): boolean {
  const perms = permissions ?? []
  if (moduleKey === 'payslip') return canAccessPayslip(perms)
  if (perms.includes('*')) return true
  if (OWNER_ONLY.includes(moduleKey)) return false
  if (ALWAYS_GRANTED.includes(moduleKey)) return true

  const requiredPerms = PERMISSION_MODULES[moduleKey] || []
  // If no permissions required for this module and it's not in ALWAYS_GRANTED,
  // then it's an open module — grant access.
  if (requiredPerms.length === 0) return true

  // Use hasPermission so wildcard permissions like `employees.*` are respected —
  // a direct perms.includes(p) would miss them.
  return requiredPerms.some((p) => hasPermission(perms, p))
}

/**
 * Returns only the nav items this user is allowed to see.
 * - Owner (`*`) sees everything.
 * - Others see only modules they have access to per canAccess().
 * - Empty sidebar groups are automatically hidden in Sidebar.tsx.
 */
export function navItemsFor(permissions?: string[], role?: string): NavItem[] {
  const perms = permissions ?? []

  // Full access sees every section. The role label alone is not enough.
  if (perms.includes('*')) {
    return NAV_ITEMS.filter((item) => canAccess(perms, item.key))
  }

  const build = (
    keys: Array<{ key: ModuleKey; labelOverride?: string; groupOverride?: NavItem['group'] }>,
  ): NavItem[] =>
    keys
      .filter(({ key }) => !GUARDED_MODULES.includes(key) || canAccess(perms, key))
      .map(({ key, labelOverride, groupOverride }) => {
        const original = NAV_ITEMS.find((item) => item.key === key)!
        return {
          ...original,
          label: labelOverride || original.label,
          group: groupOverride || original.group,
        }
      })

  // HR
  if (role === 'HR') {
    const hrKeys: Array<{ key: ModuleKey; labelOverride?: string; groupOverride?: NavItem['group'] }> = [
      // Core Staffing & Records
      { key: 'dashboard', labelOverride: 'Dashboard', groupOverride: 'main' },
      { key: 'employees', labelOverride: 'Employees', groupOverride: 'main' },
      { key: 'offboarding', labelOverride: 'Offboarding', groupOverride: 'main' },
      { key: 'recruitment', labelOverride: 'Recruitment', groupOverride: 'main' },
      { key: 'attendance', labelOverride: 'Attendance', groupOverride: 'main' },
      { key: 'leave', labelOverride: 'Leave Management', groupOverride: 'main' },
      { key: 'approvals', labelOverride: 'Approvals', groupOverride: 'main' },

      // Compensation & Structure
      { key: 'payroll', labelOverride: 'Payroll', groupOverride: 'operations' },
      { key: 'payslip', labelOverride: 'My Payslip', groupOverride: 'operations' },
      { key: 'team', labelOverride: 'Team Members', groupOverride: 'operations' },
      { key: 'performance', labelOverride: 'Performance', groupOverride: 'operations' },
      { key: 'documents', labelOverride: 'Documents', groupOverride: 'operations' },
      { key: 'holidays', labelOverride: 'Holiday Calendar', groupOverride: 'operations' },

      // Learning, Grievance & Analytics
      { key: 'lms', labelOverride: 'Training', groupOverride: 'engagement' },
      { key: 'helpdesk', labelOverride: 'Complaints', groupOverride: 'engagement' },
      { key: 'reports', labelOverride: 'Reports', groupOverride: 'engagement' },
      { key: 'announcements', labelOverride: 'Announcements', groupOverride: 'engagement' },
      { key: 'my-forms', labelOverride: 'My Forms', groupOverride: 'engagement' },
      { key: 'notifications', labelOverride: 'Notifications', groupOverride: 'engagement' },
      { key: 'api-keys', groupOverride: 'admin' },
      { key: 'mcp', groupOverride: 'admin' },
      { key: 'integrations', groupOverride: 'admin' },
    ]

    return build(hrKeys)
  }

  // MANAGER
  if (role === 'MANAGER') {
    const managerKeys: Array<{ key: ModuleKey; labelOverride?: string; groupOverride?: NavItem['group'] }> = [
      // Core Team Leadership
      { key: 'dashboard', labelOverride: 'Dashboard', groupOverride: 'main' },
      { key: 'employees', labelOverride: 'My Team', groupOverride: 'main' },
      { key: 'timesheets', labelOverride: 'Task Management', groupOverride: 'main' },
      { key: 'attendance', labelOverride: 'Attendance', groupOverride: 'main' },
      { key: 'leave', labelOverride: 'Leave Requests', groupOverride: 'main' },
      { key: 'approvals', labelOverride: 'Approvals', groupOverride: 'main' },

      // Performance & Projects
      { key: 'performance', labelOverride: 'Performance', groupOverride: 'operations' },
      { key: 'projects', labelOverride: 'Projects', groupOverride: 'operations' },
      { key: 'reports', labelOverride: 'Work Reports', groupOverride: 'operations' },

      // Communication & Messages
      { key: 'communication', labelOverride: 'Messages', groupOverride: 'engagement' },
      { key: 'documents', labelOverride: 'Documents', groupOverride: 'engagement' },
      { key: 'my-forms', labelOverride: 'My Forms', groupOverride: 'engagement' },
      { key: 'holidays', labelOverride: 'Holiday Calendar', groupOverride: 'engagement' },
      { key: 'notifications', labelOverride: 'Notifications', groupOverride: 'engagement' },
      { key: 'offboarding', labelOverride: 'Resignation', groupOverride: 'engagement' },
    ]

    return build(managerKeys)
  }

  // EMPLOYEE (Self Service Sections)
  if (role === 'EMPLOYEE') {
    const employeeKeys: Array<{ key: ModuleKey; labelOverride?: string; groupOverride?: NavItem['group'] }> = [
      { key: 'dashboard', labelOverride: 'Dashboard', groupOverride: 'main' },
      { key: 'attendance', labelOverride: 'My Attendance', groupOverride: 'main' },
      { key: 'leave', labelOverride: 'My Leave', groupOverride: 'main' },
      { key: 'payslip', labelOverride: 'My Salary', groupOverride: 'main' },
      { key: 'timesheets', labelOverride: 'My Tasks', groupOverride: 'operations' },
      { key: 'documents', labelOverride: 'My Documents', groupOverride: 'operations' },
      { key: 'holidays', labelOverride: 'Holiday Calendar', groupOverride: 'operations' },
      { key: 'notifications', labelOverride: 'Notifications', groupOverride: 'engagement' },
      { key: 'helpdesk', labelOverride: 'Help & Support', groupOverride: 'engagement' },
      { key: 'performance', labelOverride: 'My Performance', groupOverride: 'operations' },
      { key: 'my-forms', labelOverride: 'My Forms', groupOverride: 'engagement' },
      { key: 'offboarding', labelOverride: 'Resignation', groupOverride: 'engagement' },
    ]

    return build(employeeKeys)
  }

  // Fallback (Regular Employees or Custom)
  return NAV_ITEMS.filter((item) => canAccess(perms, item.key))
}

/**
 * Does this permission set grant a specific key? Mirrors the backend's
 * PermissionsGuard exactly: full access (`*`), the exact key, or the namespace
 * wildcard (`employees.*` grants `employees.manage`). Use this to gate protected
 * actions inside a module (Edit/Delete buttons, Approve, etc.).
 */
export function hasPermission(permissions: string[] | undefined, key: string): boolean {
  const perms = permissions ?? []
  if (perms.includes('*') || perms.includes(key)) return true
  const namespace = key.split('.')[0]
  return perms.includes(`${namespace}.*`)
}

/**
 * The full granular permission catalog (§10.1), grouped by module for the
 * Permission Editor's checkbox grid. This is the complete, fixed set of keys
 * the backend actually understands — the editor lets the Owner (or anyone
 * holding `team.managePermissions`) grant any combination of these to
 * anyone, not just the three role presets (HR/Manager/Employee), which are
 * only a starting point for the invite form.
 */
export const PERMISSION_KEY_GROUPS: Array<{ label: string; keys: Array<{ key: string; label: string }> }> = [
  {
    label: 'Employees',
    keys: [
      { key: 'employees.view', label: 'View employee directory' },
      { key: 'employees.manage', label: 'Manage employee records' },
    ],
  },
  {
    label: 'Attendance',
    keys: [
      { key: 'attendance.view', label: 'View attendance' },
      { key: 'attendance.manage', label: 'Manage company-wide attendance' },
    ],
  },
  {
    label: 'Leave',
    keys: [
      { key: 'leave.view', label: 'View leave' },
      { key: 'leave.approve', label: 'Approve or reject leave requests' },
    ],
  },
  {
    label: 'Payroll',
    keys: [
      { key: 'payroll.view', label: 'View payroll' },
      { key: 'payroll.manage', label: 'Run and finalize payroll' },
    ],
  },
  {
    label: 'Performance',
    keys: [
      { key: 'performance.view', label: 'View performance' },
      { key: 'performance.manage', label: 'Manage company-wide reviews' },
    ],
  },
  {
    label: 'Recruitment',
    keys: [
      { key: 'recruitment.view', label: 'View job postings & candidates' },
      { key: 'recruitment.manage', label: 'Manage job postings & candidates' },
    ],
  },
  {
    label: 'Onboarding',
    keys: [
      { key: 'onboarding.view', label: 'View onboarding trackers' },
      { key: 'onboarding.manage', label: 'Manage onboarding tasks' },
    ],
  },
  {
    label: 'Timesheets',
    keys: [
      { key: 'timesheets.view', label: 'View timesheets' },
      { key: 'timesheets.manage', label: 'Approve / reject timesheets' },
    ],
  },
  {
    label: 'LMS Academy',
    keys: [
      { key: 'lms.view', label: 'View training courses' },
      { key: 'lms.manage', label: 'Create, assign and report on courses' },
    ],
  },
  {
    label: 'Projects',
    keys: [
      { key: 'projects.view', label: 'See every project (read only)' },
      { key: 'projects.manage', label: 'Create and manage projects' },
    ],
  },
  {
    label: 'Assets',
    keys: [
      { key: 'assets.view', label: 'View assets' },
      { key: 'assets.manage', label: 'Assign and manage assets' },
    ],
  },
  {
    label: 'Expenses',
    keys: [
      { key: 'expenses.view', label: 'View expense claims' },
      { key: 'expenses.manage', label: 'Approve / reject expenses' },
    ],
  },
  {
    label: 'Travel',
    keys: [
      { key: 'travel.view', label: 'View travel requests' },
      { key: 'travel.manage', label: 'Approve / reject travel requests' },
    ],
  },
  {
    label: 'Helpdesk',
    keys: [
      { key: 'helpdesk.view', label: 'View helpdesk tickets' },
      { key: 'helpdesk.manage', label: 'Resolve and manage tickets' },
    ],
  },
  {
    label: 'Engagement',
    keys: [
      { key: 'engagement.view', label: 'View engagement feed' },
      { key: 'engagement.manage', label: 'Post kudos and announcements' },
    ],
  },
  {
    label: 'Communication',
    keys: [
      { key: 'communication.view', label: 'View company messages' },
      { key: 'communication.manage', label: 'Send company messages' },
    ],
  },
  {
    label: 'Workflows',
    keys: [{ key: 'workflows.manage', label: 'Set up approval workflows' }],
  },
  {
    label: 'Documents',
    keys: [
      { key: 'documents.view', label: 'View documents' },
      { key: 'documents.manage', label: 'Upload and delete documents' },
    ],
  },
  {
    label: 'Forms',
    keys: [
      { key: 'forms.view', label: 'View forms' },
      { key: 'forms.manage', label: 'Create and manage forms' },
    ],
  },
  {
    label: 'Compliance',
    keys: [
      { key: 'compliance.view', label: 'View compliance status' },
      { key: 'compliance.manage', label: 'Manage requirements, tasks and violations' },
    ],
  },
  {
    label: 'Reports',
    keys: [{ key: 'reports.view', label: 'View reports & analytics' }],
  },
  {
    label: 'AI Copilot',
    keys: [{ key: 'ai-copilot.view', label: 'Use AI HR Copilot' }],
  },
  {
    label: 'Team',
    keys: [
      { key: 'team.view', label: 'View team members' },
      { key: 'team.invite', label: 'Invite new members' },
      { key: 'team.managePermissions', label: 'Edit permissions and remove members' },
    ],
  },
  {
    label: 'Settings',
    keys: [{ key: 'settings.manage', label: 'Manage company settings' }],
  },
  {
    label: 'Developers',
    keys: [{ key: 'developers.manage', label: 'Create and revoke API keys' }],
  },
]

export function getPageTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Dashboard'
  if (pathname === '/dashboard/employees/new') return 'Add Employee'
  if (pathname.startsWith('/dashboard/forms/builder')) return 'Form Builder'
  if (pathname.startsWith('/dashboard/forms/fill')) return 'Fill Form'
  if (pathname.startsWith('/dashboard/holiday-calendar')) return 'Holiday Calendar'
  if (pathname.startsWith('/dashboard/onboarding-tracker')) return 'Digital Onboarding'

  const matched = NAV_ITEMS.find((item) =>
    item.key === 'dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.path)
  )
  if (matched) return matched.label

  if (pathname.includes('/profile')) return 'Profile'
  if (pathname.includes('/settings')) return 'Settings'
  if (pathname.includes('/payroll')) return 'Payroll'
  if (pathname.includes('/leave')) return 'Leave Planner'
  if (pathname.includes('/attendance')) return 'Attendance'
  if (pathname.includes('/team')) return 'Team Members'
  if (pathname.includes('/helpdesk')) return 'Helpdesk'
  if (pathname.includes('/reports')) return 'Reports & Analytics'
  if (pathname.includes('/compliance')) return 'Statutory Compliance'

  return 'Dashboard'
}

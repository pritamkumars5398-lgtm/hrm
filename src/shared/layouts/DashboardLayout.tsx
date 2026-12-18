import { useEffect, useState } from 'react'
import { Navigate, useLocation, useOutlet } from 'react-router-dom'
import { EASE_OUT } from '@/shared/components/Tabs'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { Variants } from 'framer-motion'
import { X, Crown, Users, Target, CheckCircle2, Sparkles, ShieldAlert } from 'lucide-react'
import { useAuthStore } from '@/features/auth/store/authStore'
import { organizationService, type Organization } from '@/services/organizationService'
import { getPageTitle } from '@/shared/config/navigation'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import CopilotSidebarDrawer from '@/features/ai/CopilotSidebarDrawer'
import SubscriptionBanner from '@/features/dashboard/components/SubscriptionBanner'

type RoleContent = {
  title: string
  subtitle: string
  themeClass: string
  icon: typeof Crown
  message: string
  actionLabel: string
  points: string[]
}

const ROLE_WELCOME_CONTENT: Record<'OWNER' | 'HR' | 'MANAGER' | 'EMPLOYEE', RoleContent> = {
  OWNER: {
    title: 'Workspace Control Room',
    subtitle: 'Full administrative control and executive workspace insights',
    themeClass: 'from-indigo-500/10 to-purple-500/10 text-indigo-700 border-indigo-200/50 bg-indigo-50/50',
    icon: Crown,
    message: 'As the Workspace Owner, you have complete administrative control over the organization. Here is your priority checklist for today:',
    actionLabel: 'Enter Owner Controls',
    points: [
      'Approve pending leave requests from your team',
      'Manage organizational settings and roles configuration',
      'Review headspace headcount costs and trend statistics',
      'Oversee overall performance rating distribution'
    ]
  },
  HR: {
    title: 'People Hub Dashboard',
    subtitle: 'People operations, recruitment, and team records',
    themeClass: 'from-emerald-500/10 to-teal-500/10 text-emerald-700 border-emerald-200/50 bg-emerald-50/50',
    icon: Users,
    message: 'Ready to support the team today? Keep the workspace running smoothly with these HR priority areas:',
    actionLabel: 'Enter People Hub',
    points: [
      'Track and log team daily attendance metrics',
      'Manage official company policy and contract documents',
      'Invite new team members and monitor pending invites',
      'Review cycle appraisals and appraisal submissions'
    ]
  },
  MANAGER: {
    title: 'Team Performance Portal',
    subtitle: 'Department leadership, project tasks, and approvals',
    themeClass: 'from-amber-500/10 to-orange-500/10 text-amber-700 border-amber-200/50 bg-amber-50/50',
    icon: Target,
    message: 'Help your department grow and excel. Here are your primary management actions today:',
    actionLabel: 'Enter Manager Portal',
    points: [
      'Submit feedback reviews for employees awaiting appraisal',
      'Monitor and align department performance target goals',
      'Track active leave schedules and upcoming team absences',
      'Check department headcount and resource allocations'
    ]
  },
  EMPLOYEE: {
    title: 'Your Workspace',
    subtitle: 'Self-service portal, attendance, and personal requests',
    themeClass: 'from-slate-500/10 to-blue-500/10 text-slate-700 border-slate-200/50 bg-slate-50/50',
    icon: CheckCircle2,
    message: 'Here is what you can do from your dashboard today:',
    actionLabel: 'Get Started',
    points: [
      'Check in and out, and review your attendance history',
      'Apply for leave and track your balance',
      'View your payslips and company documents'
    ]
  }
}

/** Accent colors for the welcome modal, one consistent lookup instead of a chain
 *  of role === 'X' ? ... ternaries repeated at every usage site. */
const ROLE_ACCENT: Record<
  'OWNER' | 'HR' | 'MANAGER' | 'EMPLOYEE',
  {
    border: string
    dot1: string
    dot2: string
    badgeBg: string
    icon: string
    gradient: string
    glow: string
    stroke: string
    solidText: string
    buttonGradient: string
  }
> = {
  OWNER: {
    border: 'border-indigo-500/30',
    dot1: 'bg-indigo-500 text-indigo-400',
    dot2: 'bg-purple-500 text-purple-400',
    badgeBg: 'bg-indigo-600',
    icon: 'text-indigo-500 animate-pulse',
    gradient: 'from-indigo-600 to-purple-600',
    glow: 'bg-indigo-500',
    stroke: '#6366f1',
    solidText: 'text-indigo-500',
    buttonGradient: 'from-indigo-600 to-purple-600 shadow-indigo-600/15 hover:from-indigo-700 hover:to-purple-700',
  },
  HR: {
    border: 'border-emerald-500/30',
    dot1: 'bg-emerald-500 text-emerald-400',
    dot2: 'bg-teal-500 text-teal-400',
    badgeBg: 'bg-emerald-600',
    icon: 'text-emerald-500 animate-pulse',
    gradient: 'from-emerald-600 to-teal-600',
    glow: 'bg-emerald-500',
    stroke: '#10b981',
    solidText: 'text-emerald-500',
    buttonGradient: 'from-emerald-600 to-teal-600 shadow-emerald-600/15 hover:from-emerald-700 hover:to-teal-700',
  },
  MANAGER: {
    border: 'border-amber-500/30',
    dot1: 'bg-amber-500 text-amber-400',
    dot2: 'bg-orange-500 text-orange-400',
    badgeBg: 'bg-amber-600',
    icon: 'text-amber-500 animate-pulse',
    gradient: 'from-amber-600 to-orange-600',
    glow: 'bg-amber-500',
    stroke: '#f59e0b',
    solidText: 'text-amber-500',
    buttonGradient: 'from-amber-600 to-orange-600 shadow-amber-600/15 hover:from-amber-700 hover:to-orange-700',
  },
  EMPLOYEE: {
    border: 'border-slate-500/30',
    dot1: 'bg-slate-500 text-slate-400',
    dot2: 'bg-blue-500 text-blue-400',
    badgeBg: 'bg-slate-600',
    icon: 'text-slate-500 animate-pulse',
    gradient: 'from-slate-600 to-blue-600',
    glow: 'bg-slate-500',
    stroke: '#64748b',
    solidText: 'text-slate-500',
    buttonGradient: 'from-slate-600 to-blue-600 shadow-slate-600/15 hover:from-slate-700 hover:to-blue-700',
  },
}

const containerVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 30 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring',
      damping: 24,
      stiffness: 280,
      staggerChildren: 0.08,
      delayChildren: 0.12
    }
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: -25,
    transition: { duration: 0.22, ease: 'easeInOut' }
  }
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 15 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', damping: 20, stiffness: 350 }
  }
}

export default function DashboardLayout() {
  const user = useAuthStore((s) => s.user)
  const { pathname } = useLocation()
  // Keep the leaving page on screen during its exit animation.
  const outlet = useOutlet()
  const pageKey = pathname

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [showWelcome, setShowWelcome] = useState(false)
  const [impersonateInfo, setImpersonateInfo] = useState<{ companyName?: string; impersonatedBy?: string } | null>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')
    const isImp = params.get('impersonate') === 'true'

    if (isImp && token) {
      sessionStorage.setItem('keystone_impersonation_token', token)
      const info = {
        companyName: params.get('company') || 'Company Workspace',
        impersonatedBy: 'Platform Owner',
      }
      sessionStorage.setItem('keystone_impersonation_info', JSON.stringify(info))
      setImpersonateInfo(info)

      const cleanUrl = window.location.pathname
      window.history.replaceState({}, document.title, cleanUrl)
    } else {
      const stored = sessionStorage.getItem('keystone_impersonation_info')
      if (stored) {
        try {
          setImpersonateInfo(JSON.parse(stored))
        } catch {}
      }
    }
  }, [])

  const handleExitImpersonation = () => {
    sessionStorage.removeItem('keystone_impersonation_token')
    sessionStorage.removeItem('keystone_impersonation_info')
    window.close()
    setTimeout(() => {
      window.location.href = '/superadmin/companies'
    }, 200)
  }

  useEffect(() => {
    let cancelled = false

    void organizationService.getMine().then((org) => {
      if (!cancelled) setOrganization(org)
    })

    return () => {
      cancelled = true
    }
  }, [])

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  // Update browser tab document title dynamically on navigation (BUG-039)
  useEffect(() => {
    const title = getPageTitle(pathname)
    document.title = `${title} | Keystone HRM`
  }, [pathname])

  // Show welcome modal once per role per session
  useEffect(() => {
    if (user) {
      const shown = sessionStorage.getItem(`welcome_shown_${user.role}_${user.id}`)
      if (shown !== 'true') {
        setShowWelcome(true)
      }
    }
  }, [user])

  // Auto-dismiss welcome screen after 3.5 seconds
  useEffect(() => {
    if (showWelcome) {
      const timer = setTimeout(() => {
        dismissWelcome()
      }, 3500)
      return () => clearTimeout(timer)
    }
  }, [showWelcome])

  const dismissWelcome = () => {
    if (user) {
      sessionStorage.setItem(`welcome_shown_${user.role}_${user.id}`, 'true')
    }
    setShowWelcome(false)
  }

  // Someone who has not finished the wizard has no company to show (§11.2).
  const hasOrg = Boolean(
    user?.activeOrganizationId ||
      user?.organizationId ||
      (user?.memberships && user.memberships.length > 0),
  )
  if (user && !hasOrg) {
    return <Navigate to="/onboarding" replace />
  }

  if (!user) return <Navigate to="/login" replace />

  const organizationName = organization?.name ?? 'Your company'
  const welcomeContent = ROLE_WELCOME_CONTENT[user.role]
  const accent = ROLE_ACCENT[user.role]
  const RoleIcon = welcomeContent.icon

  return (
    <AnimatePresence mode="wait">
      {showWelcome ? (
        <motion.div
          key="welcome-phase"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-paper p-4 overflow-hidden select-none"
        >
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={`relative z-10 w-[470px] h-[470px] rounded-full bg-surface border shadow-overlay flex flex-col items-center justify-center p-11 text-center ${accent.border}`}
          >
            {/* Orbiting Satellite Rings */}
            <div className="absolute inset-3 rounded-full border border-dashed border-wash/40 animate-spin [animation-duration:22s] pointer-events-none">
              <div className={`absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 size-2 rounded-full border border-surface shadow-[0_0_8px_currentColor] ${accent.dot1}`} />
            </div>
            <div className="absolute inset-6 rounded-full border border-dashed border-wash/20 animate-spin [animation-duration:34s] [animation-direction:reverse] pointer-events-none">
              <div className={`absolute bottom-0 right-1/2 translate-x-1/2 translate-y-1/2 size-1.5 rounded-full border border-surface shadow-[0_0_6px_currentColor] ${accent.dot2}`} />
            </div>

            <div className="flex flex-col items-center text-center">
              {/* Circular Avatar Profile Badge with Role overlay */}
              <motion.div
                variants={itemVariants}
                className="relative size-16 flex items-center justify-center rounded-full border border-hairline-strong bg-wash text-[20px] font-bold text-ink"
              >
                {user.name.includes('Priya') ? (
                  <img
                    src="/priya_avatar.png"
                    alt={user.name}
                    className="size-full rounded-full object-cover"
                  />
                ) : (
                  user.avatarInitials
                )}

                {/* Small overlay circle indicating secure login role — driven by the
                    real per-role accent map, not a hardcoded 3-way ternary (that
                    version silently mislabeled Employees before it was fixed). */}
                <div className={`absolute -bottom-0.5 -right-0.5 p-1 rounded-full text-white border border-surface z-10 ${accent.badgeBg}`}>
                  <RoleIcon size={11} />
                </div>
              </motion.div>

              <motion.div variants={itemVariants} className="flex items-center gap-1.5 mt-3 justify-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  AI Space Configured
                </span>
                <Sparkles size={11} className={accent.icon} />
              </motion.div>

              <motion.h2 variants={itemVariants} className="font-display text-[24px] font-bold leading-tight mt-1 text-ink">
                Welcome back, <span className={`bg-clip-text text-transparent bg-gradient-to-r ${accent.gradient}`}>{user.name}</span>!
              </motion.h2>
              <motion.p variants={itemVariants} className="text-[13px] font-semibold text-muted/80 mt-0.5">
                {welcomeContent.subtitle}
              </motion.p>
            </div>

            {/* Pill Rows for priority scope items */}
            <motion.div variants={itemVariants} className="mt-4 space-y-1.5 max-w-[310px] w-full">
              {welcomeContent.points.slice(0, 2).map((point, idx) => (
                <motion.div
                  key={idx}
                  variants={itemVariants}
                  className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-wash/40 border border-hairline/30 text-left"
                >
                  <CheckCircle2
                    size={13}
                    className={`shrink-0 ${accent.solidText}`}
                  />
                  <span className="text-[12px] font-bold text-muted-deep truncate">
                    {point}
                  </span>
                </motion.div>
              ))}
            </motion.div>

            {/* Circular Countdown Loader Ring */}
            <motion.div variants={itemVariants} className="relative size-11 flex items-center justify-center mt-3.5">
              {/* Breath glow behind */}
              <div className={`absolute inset-1 rounded-full blur-[4px] opacity-10 animate-ping [animation-duration:2.5s] ${accent.glow}`} />

              <svg className="absolute inset-0 size-full transform -rotate-90">
                <circle
                  cx="22"
                  cy="22"
                  r="19"
                  stroke="var(--color-wash)"
                  strokeWidth="2.5"
                  fill="transparent"
                />
                <motion.circle
                  cx="22"
                  cy="22"
                  r="19"
                  stroke={accent.stroke}
                  strokeWidth="2.5"
                  fill="transparent"
                  strokeDasharray={120}
                  initial={{ strokeDashoffset: 120 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 3.5, ease: 'linear' }}
                />
              </svg>
              <span className="text-[10px] font-bold text-muted">3s</span>
            </motion.div>

            {/* Enter Button */}
            <motion.button
              variants={itemVariants}
              whileHover={{ scale: 1.04, y: -0.5 }}
              whileTap={{ scale: 0.96 }}
              onClick={dismissWelcome}
              className={`mt-4 px-7 py-2.5 rounded-full text-white text-[13px] font-bold transition-all cursor-pointer border border-transparent bg-gradient-to-r ${accent.buttonGradient}`}
            >
              Enter Workspace Now
            </motion.button>
          </motion.div>
        </motion.div>
      ) : (
        <motion.div
          key="dashboard-layout"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="flex min-h-dvh flex-col bg-wash"
        >
          {impersonateInfo && (

              <div className="bg-gold text-pine-deep px-4 py-2 text-xs font-semibold flex items-center justify-between border-b border-pine-deep/10">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-pine-deep" />
                  <span>
                    You are viewing as Platform Owner (Read-Only)
                    {impersonateInfo.companyName && (
                      <span className="font-bold ml-1">• {impersonateInfo.companyName}</span>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleExitImpersonation}
                  className="bg-pine-deep text-white hover:bg-pine-deep px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  Exit View
                </button>
              </div>
            )}
          <Topbar
            user={user}
            onOpenSidebar={() => setDrawerOpen(true)}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
          />
          <div className="flex min-h-0 flex-1">
          {/* Desktop sidebar, under the top bar */}
          <aside className={`sticky top-12 hidden h-[calc(100dvh-3rem)] shrink-0 transition-all duration-200 lg:block ${sidebarCollapsed ? 'w-16' : 'w-[276px]'}`}>
            <Sidebar permissions={user.permissions} role={user.role} organizationName={organizationName} collapsed={sidebarCollapsed} />
          </aside>

          {/* Mobile drawer */}
          <AnimatePresence>
            {drawerOpen && (
              <div className="fixed inset-0 z-50 lg:hidden">
                <motion.div
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => setDrawerOpen(false)}
                  className="absolute inset-0 bg-ink/25"
                  aria-hidden="true"
                />

                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Navigation"
                  initial={reduced ? false : { x: -280 }}
                  animate={{ x: 0 }}
                  exit={reduced ? undefined : { x: -280 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="relative h-full w-[276px]"
                >
                  <Sidebar
                    permissions={user.permissions}
                    role={user.role}
                    organizationName={organizationName}
                    collapsed={false}
                    onNavigate={() => setDrawerOpen(false)}
                  />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close menu"
                    className="absolute top-4 -right-11 inline-flex size-9 items-center justify-center rounded-ctl border border-hairline bg-paper"
                  >
                    <X size={16} />
                  </button>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          <div className="flex min-w-0 flex-1 flex-col">


            <main className="min-w-0 flex-1">
              <div className="p-3 sm:p-5">
                <SubscriptionBanner />
                {/* Each page fades and rises in; the old page leaves quickly. */}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={pageKey}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE_OUT } }}
                    exit={{ opacity: 0, y: -4, transition: { duration: 0.12, ease: 'easeIn' } }}
                  >
                    {outlet}
                  </motion.div>
                </AnimatePresence>
              </div>
            </main>
          </div>
          </div>
          <CopilotSidebarDrawer />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

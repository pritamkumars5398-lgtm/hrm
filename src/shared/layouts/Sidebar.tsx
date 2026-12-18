import { useEffect, useMemo, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { EASE_OUT, SLIDE } from '@/shared/components/Tabs'
import {
  Home,
  Briefcase,
  HeartHandshake,
  Sparkles,
  Settings2,
  Plus,
  Bot,
  UserPlus,
  LifeBuoy,
  Rocket,
  type LucideIcon,
} from 'lucide-react'
import { navItemsFor, type NavItem, type ModuleKey } from '@/shared/config/navigation'
import { useCopilotDrawer } from '@/features/ai/copilotStore'
import { useNotificationsStore } from '@/features/notifications/store/notificationsStore'
import { useAuthStore } from '@/features/auth/store/authStore'
import { tenantBillingService, type BillingSummary } from '@/services/tenantBillingService'
import type { Role } from '@/services/authService'

type SidebarProps = {
  permissions: string[]
  role: Role
  organizationName: string
  collapsed?: boolean
  onNavigate?: () => void
}

type GroupKey = NavItem['group']

type Section = { heading?: string; items: NavItem[] }

type Group = {
  key: GroupKey
  railLabel: string
  title: string
  icon: LucideIcon
  sections: Section[]
  firstPath: string
}

/** Short, plain names for the list. Page titles elsewhere keep the long ones. */
const SHORT_LABEL: Partial<Record<ModuleKey, string>> = {
  leave: 'Leave',
  payslip: 'My payslip',
  recruitment: 'Recruitment',
  onboarding: 'Onboarding',
  timesheets: 'Timesheets',
  lms: 'Learning',
  assets: 'Assets',
  expenses: 'Expenses',
  travel: 'Travel',
  helpdesk: 'Helpdesk',
  holidays: 'Holidays',
  engagement: 'Kudos & feed',
  communication: 'Messages',
  documents: 'Documents',
  forms: 'Forms',
  'my-forms': 'My forms',
  workflows: 'Workflows',
  reports: 'Reports',
  compliance: 'Compliance',
  billing: 'Plan & billing',
  support: 'Help & support',
  team: 'Team members',
  'audit-logs': 'Audit logs',
}

/** Modules built in this round, tagged "New" in the list. */
const NEW_MODULES = new Set<ModuleKey>(['offboarding', 'projects', 'workflows', 'mcp'])

/** How each section's list is split under small headings, like ClickUp's "Manage". */
const LAYOUT: Record<GroupKey, { heading?: string; keys: ModuleKey[] }[]> = {
  main: [
    { keys: ['dashboard', 'approvals'] },
    { heading: 'People', keys: ['employees', 'attendance', 'leave', 'offboarding'] },
    { heading: 'Pay & growth', keys: ['payroll', 'payslip', 'performance'] },
  ],
  operations: [
    { heading: 'Hiring', keys: ['recruitment', 'onboarding'] },
    { heading: 'Work', keys: ['projects', 'timesheets', 'holidays'] },
    { heading: 'Requests', keys: ['expenses', 'travel', 'assets', 'helpdesk'] },
    { heading: 'Learning', keys: ['lms'] },
  ],
  engagement: [
    { keys: ['notifications', 'announcements'] },
    { heading: 'Culture', keys: ['engagement', 'communication'] },
    { heading: 'Documents & forms', keys: ['documents', 'forms', 'my-forms'] },
  ],
  ai_saas: [{ heading: 'Insights', keys: ['reports', 'compliance', 'workflows'] }],
  admin: [
    { heading: 'Company', keys: ['team', 'settings', 'audit-logs'] },
    { heading: 'Plan', keys: ['billing', 'support'] },
    { heading: 'Developers', keys: ['api-keys', 'mcp', 'integrations'] },
  ],
}

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.key === 'dashboard') return pathname === '/dashboard'
  return pathname === item.path || pathname.startsWith(`${item.path}/`)
}

function holds(permissions: string[], key: string): boolean {
  return permissions.includes('*') || permissions.includes(key) || permissions.includes(`${key.split('.')[0]}.*`)
}

export default function Sidebar({
  permissions,
  role,
  organizationName,
  collapsed = false,
  onNavigate,
}: SidebarProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const unread = useNotificationsStore((s) => s.unreadCount)
  const user = useAuthStore((s) => s.user)
  const isOwner = permissions.includes('*')

  const allItems = useMemo(() => navItemsFor(permissions, role), [permissions, role])
  const hasCopilot = allItems.some((i) => i.key === 'ai-copilot')

  const groups: Group[] = useMemo(() => {
    const meta: Record<GroupKey, { railLabel: string; title: string; icon: LucideIcon }> = {
      main: { railLabel: 'Home', title: 'Home', icon: Home },
      operations: { railLabel: 'Work', title: 'Work', icon: Briefcase },
      engagement: {
        railLabel: 'People',
        title: role === 'EMPLOYEE' ? 'General' : 'People',
        icon: HeartHandshake,
      },
      ai_saas: { railLabel: 'Insights', title: 'Insights', icon: Sparkles },
      admin: { railLabel: 'Admin', title: 'Admin', icon: Settings2 },
    }
    const order: GroupKey[] = ['main', 'operations', 'engagement', 'ai_saas', 'admin']

    return order
      .map((key) => {
        const mine = allItems.filter((i) => i.group === key && i.key !== 'ai-copilot')
        const used = new Set<ModuleKey>()
        const sections: Section[] = LAYOUT[key]
          .map((s) => {
            const items = s.keys
              .map((k) => mine.find((i) => i.key === k))
              .filter((i): i is NavItem => Boolean(i))
            items.forEach((i) => used.add(i.key))
            return { heading: s.heading, items }
          })
          .filter((s) => s.items.length > 0)
        const rest = mine.filter((i) => !used.has(i.key))
        if (rest.length) sections.push({ heading: sections.length ? 'More' : undefined, items: rest })
        const first = sections[0]?.items[0]
        return { key, ...meta[key], sections, firstPath: first?.path ?? '/dashboard' }
      })
      .filter((g) => g.sections.length > 0)
  }, [allItems, role])

  const groupOfPath = groups.find((g) =>
    g.sections.some((s) => s.items.some((i) => isItemActive(i, pathname))),
  )?.key
  const [selected, setSelected] = useState<GroupKey>(groupOfPath ?? groups[0]?.key ?? 'main')

  useEffect(() => {
    if (groupOfPath) setSelected(groupOfPath)
  }, [groupOfPath])

  const current = groups.find((g) => g.key === selected) ?? groups[0]

  // Plan footer, owners only (others can't read billing).
  const [billing, setBilling] = useState<BillingSummary | null>(null)
  useEffect(() => {
    if (!isOwner) return
    let cancelled = false
    tenantBillingService
      .getBillingSummary()
      .then((b) => !cancelled && setBilling(b))
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [isOwner])

  const go = (path: string) => {
    navigate(path)
    onNavigate?.()
  }

  const onRailClick = (group: Group) => {
    if (collapsed) return go(group.firstPath)
    setSelected(group.key)
  }

  // The "Create" button does the most common new-thing in each section.
  const create: { label: string; path: string } | null =
    current?.key === 'main' && holds(permissions, 'employees.manage')
      ? { label: 'Add employee', path: '/dashboard/employees/new' }
      : current?.key === 'engagement' && role !== 'EMPLOYEE'
        ? { label: 'New form', path: '/dashboard/forms/builder' }
        : null

  const railButton = (
    key: string,
    label: string,
    Icon: LucideIcon,
    onClick: () => void,
    state: 'selected' | 'holds' | 'idle' | 'gold' = 'idle',
  ) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={state === 'selected'}
      className="group flex w-14 shrink-0 cursor-pointer flex-col items-center gap-1 py-1"
    >
      <span
        className={`relative flex size-9 items-center justify-center rounded-xl transition-colors duration-200 ${
          state === 'selected'
            ? 'text-pine'
            : state === 'holds'
              ? 'text-pine group-hover:bg-surface/70'
              : state === 'gold'
                ? 'text-gold group-hover:bg-gold-tint'
              : 'text-muted group-hover:bg-surface/70 group-hover:text-ink'
        }`}
      >
        {state === 'selected' && (
          <motion.span
            layoutId="rail-selected"
            transition={SLIDE}
            className="absolute inset-0 rounded-xl bg-surface"
          />
        )}
        <Icon size={18} strokeWidth={1.75} className="relative transition-transform duration-200 group-active:scale-90" />
      </span>
      <span
        className={`text-[10px] leading-none transition-colors duration-200 ${
          state === 'idle' || state === 'gold' ? 'font-medium text-muted group-hover:text-ink' : 'font-semibold text-ink'
        }`}
      >
        {label}
      </span>
    </button>
  )

  return (
    <div className="flex h-full select-none bg-wash text-ink">
      {/* Rail */}
      <div className="flex h-full w-16 shrink-0 flex-col items-center overflow-y-auto py-2 [scrollbar-width:none]">
        <nav aria-label="Sections" className="flex flex-1 flex-col items-center gap-0.5">
          {groups.map((g) =>
            railButton(
              g.key,
              g.railLabel,
              g.icon,
              () => onRailClick(g),
              g.key === current?.key && !collapsed ? 'selected' : g.key === groupOfPath ? 'holds' : 'idle',
            ),
          )}
        </nav>

        <div className="mt-2 flex flex-col items-center gap-0.5">
          {hasCopilot &&
            railButton('copilot', 'Copilot', Bot, () => {
              useCopilotDrawer.getState().openCopilot()
              onNavigate?.()
            })}
          {holds(permissions, 'team.invite') && railButton('invite', 'Invite', UserPlus, () => go('/dashboard/team'))}
          {railButton('help', 'Help', LifeBuoy, () => go('/dashboard/support'))}
          {isOwner && railButton('upgrade', 'Upgrade', Rocket, () => go('/dashboard/billing'), 'gold')}
        </div>
      </div>

      {/* Inset list panel */}
      {!collapsed && current && (
        <div className="flex h-full w-[212px] shrink-0 py-2 pr-2">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-surface">
            <div className="flex h-11 shrink-0 items-center justify-between gap-2 px-3">
              <AnimatePresence mode="wait" initial={false}>
                <motion.h2
                  key={current.key}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: EASE_OUT }}
                  className="truncate text-[15px] font-semibold tracking-[-0.01em]"
                >
                  {current.title}
                </motion.h2>
              </AnimatePresence>
              {create && (
                <button
                  type="button"
                  onClick={() => go(create.path)}
                  title={create.label}
                  className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-pine px-2.5 text-[12px] font-medium text-white transition hover:bg-pine-deep"
                >
                  <Plus size={13} strokeWidth={2} />
                  Create
                </button>
              )}
            </div>

            <nav aria-label={current.title} className="relative flex-1 overflow-y-auto overflow-x-hidden px-1.5 pb-2">
              <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.key}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
              >
              {current.sections.map((section, idx) => (
                <div key={section.heading ?? `top-${idx}`} className={idx > 0 ? 'mt-3' : ''}>
                  {section.heading && (
                    <p className="px-2 pb-1 text-[11px] font-medium text-muted">{section.heading}</p>
                  )}
                  <ul className="space-y-px">
                    {section.items.map((item) => {
                      const Icon = item.icon
                      const active = isItemActive(item, pathname)
                      const count = item.key === 'notifications' && unread > 0 ? unread : null
                      return (
                        <li key={item.key}>
                          <NavLink
                            to={item.path}
                            onClick={onNavigate}
                            aria-current={active ? 'page' : undefined}
                            className={`relative flex h-[30px] items-center gap-2 rounded-lg px-2 text-[13px] transition-colors duration-150 ${
                              active ? 'font-medium text-ink' : 'text-ink/85 hover:bg-wash/70 hover:text-ink'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="nav-active-row"
                                transition={SLIDE}
                                className="absolute inset-0 rounded-lg bg-wash"
                              />
                            )}
                            <Icon
                              size={15}
                              strokeWidth={1.75}
                              className={`relative transition-colors duration-150 ${active ? 'text-pine' : 'text-muted'}`}
                            />
                            <span className="relative min-w-0 flex-1 truncate">{SHORT_LABEL[item.key] ?? item.label}</span>
                            {NEW_MODULES.has(item.key) && (
                              <span className="relative rounded-md bg-gold-tint px-1.5 py-px text-[10px] font-medium text-gold-deep">
                                New
                              </span>
                            )}
                            {count !== null && (
                              <span className="tnum relative text-[11px] text-muted">{count > 99 ? '99+' : count}</span>
                            )}
                          </NavLink>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
              </motion.div>
              </AnimatePresence>
            </nav>

            {/* Footer: plan for owners, who you are for everyone else */}
            <div className="m-1.5 shrink-0 rounded-lg bg-wash/70 px-2.5 py-2">
              {billing ? (
                <button
                  type="button"
                  onClick={() => go('/dashboard/billing')}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-medium text-ink">
                      {billing.plan?.name ?? billing.company.plan} plan
                    </span>
                    <span className="block truncate text-[11px] text-muted">{organizationName}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span
                      className={`tnum block text-[12px] font-medium ${
                        billing.subscription?.isExpired || billing.subscription?.isGrace ? 'text-clay' : 'text-gold-deep'
                      }`}
                    >
                      {billing.subscription?.daysLeft ?? '—'}
                    </span>
                    <span className="block text-[11px] text-muted">days left</span>
                  </span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-pine text-[11px] font-semibold text-white">
                    {user?.avatarInitials ?? '?'}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-medium">{user?.name}</span>
                    <span className="block truncate text-[11px] text-muted">{organizationName}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

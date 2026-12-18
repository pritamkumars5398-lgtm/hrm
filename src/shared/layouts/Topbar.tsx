import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Sparkles, Bell, LogOut, Menu, Settings, User, Check, CheckCheck, ChevronDown, Plus, Megaphone, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import Logo from '@/shared/components/Logo'
import Card from '@/shared/components/Card'
import GlobalSearch from '@/shared/components/GlobalSearch'
import { useAuthStore, type SessionUser } from '@/features/auth/store/authStore'
import { useNotificationsStore } from '@/features/notifications/store/notificationsStore'
import { timeAgo } from '@/shared/utils/timeAgo'
import { notificationsService } from '@/services/notificationsService'
import { requestPushToken, onForegroundPush } from '@/config/firebase'
import { subscribeToNotifications } from '@/config/socket'
import { useCopilotDrawer } from '@/features/ai/copilotStore'

type TopbarProps = {
  user: SessionUser
  onOpenSidebar: () => void
  sidebarCollapsed?: boolean
  onToggleSidebar?: () => void
}

const POLL_MS = 30000

/** Closes a popover on outside click or Escape. */
function useDismiss(onDismiss: () => void) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onDismiss()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss()
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onDismiss])

  return ref
}

export default function Topbar({
  user,
  onOpenSidebar,
  sidebarCollapsed = false,
  onToggleSidebar,
}: TopbarProps) {
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)
  const { notifications, unreadCount, load: loadNotifications, markRead, markAllRead, receiveRealtime } = useNotificationsStore()

  const [openMenu, setOpenMenu] = useState<'profile' | 'notifications' | 'workspaces' | null>(null)
  const ref = useDismiss(() => setOpenMenu((m) => (m === 'workspaces' ? null : m)))
  const rightRef = useDismiss(() => setOpenMenu((m) => (m === 'workspaces' ? m : null)))

  useEffect(() => {
    void loadNotifications()
  }, [loadNotifications])

  useEffect(() => {
    // The actual real-time channel — a notification lands here the instant
    // it's created server-side. The poll below is just a safety net for a
    // dropped connection or a missed event, not the primary path anymore.
    return subscribeToNotifications(receiveRealtime)
  }, [receiveRealtime])

  useEffect(() => {
    const interval = setInterval(() => void loadNotifications({ force: true }), POLL_MS)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // Silently no-ops with no Firebase web config, a denied permission
    // prompt, or an unsupported browser — push is a bonus channel on top of
    // the real in-app bell above, never required for it to work.
    void requestPushToken().then((token) => {
      if (token) void notificationsService.registerToken(token)
    })

    // A push landing while this tab is already open won't trigger the service
    // worker's background handler — refresh the bell immediately instead of
    // waiting up to POLL_MS for the next poll.
    return onForegroundPush(() => {
      void loadNotifications({ force: true })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 flex h-12 shrink-0 items-center gap-2 bg-wash/90 px-2 backdrop-blur-md sm:px-3 lg:pl-0">
      {/* Left: menu toggles, logo, workspace switcher */}
      <div ref={ref} className="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open menu"
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-ink lg:hidden"
        >
          <Menu size={16} />
        </button>

        {onToggleSidebar && (
          /* Same width as the rail below, so the toggle sits right above the rail icons. */
          <div className="hidden w-16 shrink-0 justify-center lg:flex">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          </div>
        )}

        <Link to="/dashboard" aria-label="Keystone home" className="hidden h-8 items-center px-1 sm:inline-flex">
          <Logo className="gap-1.5 [&>span:last-child]:text-[16px] [&>span:last-child]:leading-none [&>svg]:size-[18px]" />
        </Link>

        <span className="mx-1 hidden h-4 w-px bg-hairline sm:block" aria-hidden="true" />

        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'workspaces' ? null : 'workspaces'))}
            aria-label="Switch workspace"
            aria-expanded={openMenu === 'workspaces'}
            className="flex h-8 min-w-0 cursor-pointer items-center gap-2 rounded-lg px-1.5 transition-colors hover:bg-surface"
          >
            <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-pine text-[11px] font-semibold text-white">
              {(user.memberships.find((m) => m.organizationId === user.activeOrganizationId)?.organizationName || 'Workspace').charAt(0).toUpperCase()}
            </span>
            <span className="max-w-[180px] truncate text-[13px] leading-none font-semibold text-ink">
              {user.memberships.find((m) => m.organizationId === user.activeOrganizationId)?.organizationName || 'Workspace'}
            </span>
            <ChevronDown size={14} className="shrink-0 text-muted" />
          </button>

          {openMenu === 'workspaces' && (
            <Card overlay flush className="animate-enter absolute left-0 z-50 mt-2 w-64">
              <p className="border-b border-hairline px-4 py-2.5 text-[12px] font-semibold text-muted">
                Workspaces
              </p>
              <ul className="py-1">
                {user.memberships.map((m) => {
                  const isActive = m.organizationId === user.activeOrganizationId
                  return (
                    <li key={m.organizationId}>
                      <button
                        type="button"
                        onClick={() => {
                          if (isActive) return setOpenMenu(null)
                          useAuthStore.getState().setActiveOrg(m.organizationId)
                          setOpenMenu(null)
                          // Reload so every module loads the new company's data.
                          window.location.href = '/dashboard'
                        }}
                        className={`flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] transition-colors hover:bg-wash ${
                          isActive ? 'font-medium text-ink' : 'text-ink'
                        }`}
                      >
                        <span className="inline-flex size-5 shrink-0 items-center justify-center rounded bg-pine-tint text-[11px] font-semibold text-pine">
                          {(m.organizationName || '?').charAt(0).toUpperCase()}
                        </span>
                        <span className="flex-1 truncate">{m.organizationName || 'Unknown company'}</span>
                        {isActive && <Check size={14} className="shrink-0 text-pine" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
              <div className="border-t border-hairline p-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null)
                    navigate('/dashboard/add-company')
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-pine transition-colors hover:bg-pine-tint/40"
                >
                  <Plus size={15} />
                  Add company
                </button>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Centre: search pill with Ask AI, like ClickUp */}
      <div className="mx-auto hidden w-full max-w-[520px] items-center rounded-xl bg-surface pr-1 focus-within:ring-2 focus-within:ring-pine/20 md:flex [&>div]:max-w-none [&_input]:h-8 [&_input]:border-0 [&_input]:bg-transparent [&_input]:focus:ring-0">
        <GlobalSearch userRole={user.role} userPermissions={user.permissions} />
        <button
          type="button"
          onClick={() => useCopilotDrawer.getState().toggleCopilot()}
          aria-label="Ask AI"
          className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-wash px-2 text-[12px] font-medium text-ink transition hover:bg-pine-tint hover:text-pine"
        >
          Ask AI
          <Sparkles size={13} className="text-gold" />
        </button>
      </div>

      <div ref={rightRef} className="ml-auto flex items-center gap-0.5 md:ml-0">
        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'notifications' ? null : 'notifications'))}
            aria-label="Notifications"
            aria-expanded={openMenu === 'notifications'}
            className="relative inline-flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-gold ring-2 ring-wash" />
            )}
          </button>

          {openMenu === 'notifications' && (
            <Card overlay flush className="animate-enter absolute right-0 mt-2 w-80">
              <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
                <p className="text-[12px] font-semibold">
                  Notifications
                  {unreadCount > 0 && (
                    <span className="tnum ml-1.5 font-normal text-muted bg-wash px-1.5 py-0.2 rounded-full text-[11px]">
                      {unreadCount}
                    </span>
                  )}
                </p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllRead()}
                    className="flex items-center gap-1 text-[11.5px] font-semibold text-pine hover:underline cursor-pointer"
                  >
                    <CheckCheck size={12} />
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-[13px] font-medium text-ink">Nothing yet</p>
                  <p className="mt-1 text-[12px] text-muted">
                    Leave, payroll, performance and document updates will show up here.
                  </p>
                </div>
              ) : (
                <ul className="max-h-96 overflow-y-auto">
                  {notifications.map((n) => {
                    const content = (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-[13px] ${n.read ? 'text-muted font-medium' : 'text-ink font-bold'}`}>{n.title}</p>
                          {!n.read && <span className="mt-1 size-1.5 shrink-0 rounded-full bg-pine" />}
                        </div>
                        <p className="mt-0.5 text-[12px] text-muted">{n.body}</p>
                        <p className="tnum mt-1 text-[10.5px] text-muted/70 font-medium">{timeAgo(n.createdAt)}</p>
                      </>
                    )

                    const rowClass = 'block border-b border-hairline px-4 py-3 last:border-0 hover:bg-wash/50 transition-colors text-left w-full cursor-pointer'

                    return (
                      <li key={n.id}>
                        {n.link ? (
                          <Link
                            to={n.link}
                            onClick={() => {
                              setOpenMenu(null)
                              if (!n.read) void markRead(n.id)
                            }}
                            className={rowClass}
                          >
                            {content}
                          </Link>
                        ) : (
                          <button type="button" onClick={() => void markRead(n.id)} className={rowClass}>
                            {content}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}

              <div className="border-t border-hairline p-2 text-center bg-slate-50/70">
                <Link
                  to="/dashboard/announcements"
                  onClick={() => setOpenMenu(null)}
                  className="text-[11px] font-bold text-pine hover:underline flex items-center justify-center gap-1.5"
                >
                  <Megaphone size={12} />
                  <span>Manage Announcements & Broadcasts →</span>
                </Link>
              </div>
            </Card>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'profile' ? null : 'profile'))}
            aria-label="Account menu"
            aria-expanded={openMenu === 'profile'}
            className="flex items-center rounded-lg p-1 transition-colors hover:bg-surface"
          >
            {user.name.includes('Priya') ? (
              <img
                src="/priya_avatar.png"
                alt={user.name}
                className="size-6 rounded-full object-cover border border-hairline-strong"
              />
            ) : (
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-pine text-[10px] font-semibold text-white">
                {user.avatarInitials}
              </span>
            )}
            
          </button>

          {openMenu === 'profile' && (
            <Card overlay flush className="animate-enter absolute right-0 mt-2 w-56">
              <div className="border-b border-hairline px-4 py-3">
                <p className="truncate text-[13px] font-medium">{user.name}</p>
                <p className="truncate text-[12px] text-muted">{user.email}</p>
              </div>

              <ul className="p-1">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null)
                      navigate('/dashboard/profile')
                    }}
                    className="flex w-full items-center gap-2.5 rounded-ctl px-3 py-2 text-left text-[13px] text-muted transition-colors hover:bg-wash hover:text-ink"
                  >
                    <User size={15} />
                    Your profile
                  </button>
                </li>
                {user.role === 'OWNER' && (
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null)
                        navigate('/dashboard/settings')
                      }}
                      className="flex w-full items-center gap-2.5 rounded-ctl px-3 py-2 text-left text-[13px] text-muted transition-colors hover:bg-wash hover:text-ink"
                    >
                      <Settings size={15} />
                      Workspace Settings
                    </button>
                  </li>
                )}
              </ul>

              <div className="border-t border-hairline p-1">
                <button
                  type="button"
                  onClick={() => void onLogout()}
                  className="flex w-full items-center gap-2.5 rounded-ctl px-3 py-2 text-left text-[13px] text-clay transition-colors hover:bg-clay/5"
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </header>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Clock,
  CalendarDays,
  CreditCard,
  Bell,
  Briefcase,
  ChevronRight,
  User,
} from 'lucide-react'
import Card from '@/shared/components/Card'
import { useAuthStore } from '@/features/auth/store/authStore'
import { useAttendanceStore } from '@/features/attendance/store/attendanceStore'
import CheckInOutCard from '@/features/attendance/components/CheckInOutCard'
import { useNotificationsStore } from '@/features/notifications/store/notificationsStore'
import { useLeaveStore } from '@/features/leave/store/leaveStore'
import { LEAVE_TYPE_SHORT } from '@/features/leave/labels'
import { payslipService, type Payslip } from '@/services/payslipService'
import { timeAgo } from '@/shared/utils/timeAgo'

const LEAVE_DOT: Record<string, string> = {
  ANNUAL: 'bg-emerald-500',
  SICK: 'bg-amber-500',
  PERSONAL: 'bg-violet-500',
  UNPAID: 'bg-slate-400',
}

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const inr = (n: number) => `₹ ${Math.round(n).toLocaleString('en-IN')}`

type PendingItem = { id: string; title: string; detail: string; to: string }

export default function EmployeeDashboard() {
  const user = useAuthStore((s) => s.user)!
  const viewer = { permissions: user.permissions, name: user.name }

  const {
    data: attendanceData,
    checkingInOut,
    load: loadAttendance,
    checkIn,
    checkOut,
  } = useAttendanceStore()

  const { notifications, unreadCount, load: loadNotifications, markRead } = useNotificationsStore()
  const { data: leaveData, error: leaveError, load: loadLeave, isMine } = useLeaveStore()

  // Latest finished payslip (this month or the one before). Nothing is made up.
  const [payslip, setPayslip] = useState<Payslip | null>(null)
  const [payslipState, setPayslipState] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    void loadAttendance(viewer, { force: true })
    void loadNotifications()
    void loadLeave(viewer)

    let cancelled = false
    const now = new Date()
    const months = [monthKey(now), monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1))]
    Promise.all(months.map((m) => payslipService.list(m, { mine: true })))
      .then((lists) => {
        if (cancelled) return
        const done = lists.flat().filter((p) => (p.status === 'FINALIZED' || p.status === 'PAID') && p.id)
        setPayslip(done.sort((a, b) => b.month.localeCompare(a.month))[0] ?? null)
        setPayslipState('ready')
      })
      .catch(() => {
        if (!cancelled) setPayslipState('error')
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const firstName = user.name.split(' ')[0]

  // This month's attendance, counted from the person's own days up to today.
  const attendanceSummary = (() => {
    if (!attendanceData || attendanceData.scope !== 'me') return null
    const days = attendanceData.days.filter((d) => !d.isWeekend && d.date <= attendanceData.todayDate)
    return {
      present: days.reduce((n, d) => n + d.present + d.halfDay, 0),
      late: days.reduce((n, d) => n + d.late, 0),
      absent: days.reduce((n, d) => n + d.absent, 0),
      label: new Date(attendanceData.year, attendanceData.month, 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    }
  })()

  const leaveBalances = (leaveData?.balances ?? []).filter((b) => b.total > 0 || b.used > 0)
  const totalAvailable = leaveBalances.reduce((n, b) => n + Math.max(0, b.total - b.used - b.pending), 0)

  // Things waiting on this person, or on someone else for them.
  const pendingTasks: PendingItem[] = []
  const today = attendanceData?.myTodayStatus
  if (today && !today.onLeave && !today.checkedIn) {
    pendingTasks.push({ id: 'check-in', title: 'Check in for today', detail: 'You have not checked in yet.', to: '/dashboard/attendance' })
  } else if (today && today.checkedIn && !today.checkedOut) {
    pendingTasks.push({ id: 'check-out', title: 'Check out before you leave', detail: `Checked in at ${today.checkInTime ?? '—'}.`, to: '/dashboard/attendance' })
  }
  for (const r of (leaveData?.requests ?? []).filter((r) => r.status === 'PENDING' && isMine(r, viewer))) {
    pendingTasks.push({
      id: `leave-${r.id}`,
      title: `${LEAVE_TYPE_SHORT[r.type]} leave waiting for approval`,
      detail: `${shortDate(r.startDate)} – ${shortDate(r.endDate)} · ${r.days} day${r.days === 1 ? '' : 's'}`,
      to: '/dashboard/leave',
    })
  }
  if ((leaveData?.pendingApprovals.length ?? 0) > 0) {
    const n = leaveData!.pendingApprovals.length
    pendingTasks.push({ id: 'approvals', title: `${n} leave request${n === 1 ? '' : 's'} to decide`, detail: 'Your team is waiting on you.', to: '/dashboard/leave' })
  }
  if (unreadCount > 0) {
    pendingTasks.push({ id: 'unread', title: `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`, detail: 'Open them to catch up.', to: '/dashboard/notifications' })
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* 1. Greeting & Welcome Banner */}
      <div className="rounded-xl bg-white p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Employee Workspace
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-ink mt-1.5">
            Good day, <span className="text-emerald-700">{firstName} 👋</span>
          </h1>
          <p className="text-xs text-muted mt-0.5">
            Here is your daily work snapshot, attendance status, pending tasks, and salary details.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/dashboard/profile"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink hover:bg-wash transition"
          >
            <User size={13} /> View Full Profile
          </Link>
        </div>
      </div>

      {/* 2. Today's Check-in Card (PUNCH IN / PUNCH OUT) */}
      <div className="space-y-1.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
          <Clock size={13} className="text-emerald-600" /> Today's Check-in
        </h2>
        {attendanceData && (
          <CheckInOutCard
            status={attendanceData.myTodayStatus}
            loading={checkingInOut}
            name={user.name}
            onCheckIn={() => checkIn(viewer)}
            onCheckOut={() => checkOut(viewer)}
          />
        )}
      </div>

      {/* 3. Top Metrics Row: Attendance Summary, Leave Balance, Salary Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Attendance Summary */}
        <Card className="p-4 flex flex-col justify-between border border-hairline/80 hover:shadow-xs transition">
          <div className="flex items-center justify-between pb-2 border-b border-hairline">
            <h3 className="font-bold text-xs uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Clock size={14} className="text-emerald-600" /> Attendance Summary
            </h3>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded-full">
              {attendanceSummary?.label ?? 'This month'}
            </span>
          </div>
          {attendanceSummary ? (
            <div className="grid grid-cols-3 gap-2 text-center my-3">
              <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-100">
                <span className="text-[10px] text-muted font-bold block uppercase">Present</span>
                <span className="text-lg font-bold text-emerald-800">{attendanceSummary.present}</span>
              </div>
              <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-100">
                <span className="text-[10px] text-muted font-bold block uppercase">Late</span>
                <span className="text-lg font-bold text-amber-800">{attendanceSummary.late}</span>
              </div>
              <div className="p-2 rounded-lg bg-rose-50/70 border border-rose-100">
                <span className="text-[10px] text-muted font-bold block uppercase">Absent</span>
                <span className="text-lg font-bold text-rose-800">{attendanceSummary.absent}</span>
              </div>
            </div>
          ) : (
            <p className="my-3 text-xs text-muted">No attendance to show yet.</p>
          )}
          <Link
            to="/dashboard/attendance"
            className="text-[11.5px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center justify-between pt-1 border-t border-hairline"
          >
            <span>View Attendance Log</span>
            <ChevronRight size={13} />
          </Link>
        </Card>

        {/* Leave Balance */}
        <Card className="p-4 flex flex-col justify-between border border-hairline/80 hover:shadow-xs transition">
          <div className="flex items-center justify-between pb-2 border-b border-hairline">
            <h3 className="font-bold text-xs uppercase tracking-wider text-muted flex items-center gap-1.5">
              <CalendarDays size={14} className="text-amber-600" /> Leave Balance
            </h3>
            {leaveData && (
              <span className="text-[11px] font-bold text-ink">{totalAvailable} days left</span>
            )}
          </div>
          <div className="space-y-2 my-2.5">
            {leaveError && <p className="text-xs text-clay">{leaveError}</p>}
            {leaveData && !leaveData.hasEmployeeRecord && (
              <p className="text-xs text-muted">No employee record yet, so there is no leave balance.</p>
            )}
            {leaveData?.hasEmployeeRecord && leaveBalances.length === 0 && (
              <p className="text-xs text-muted">No leave set up for this year.</p>
            )}
            {leaveData?.hasEmployeeRecord && leaveBalances.map((item) => (
              <div key={item.type} className="flex items-center justify-between text-xs">
                <span className="text-muted font-medium flex items-center gap-1.5">
                  <span className={`size-2 rounded-full ${LEAVE_DOT[item.type] ?? 'bg-slate-400'}`} />
                  {LEAVE_TYPE_SHORT[item.type]}
                </span>
                <span className="font-bold text-ink">
                  {Math.max(0, item.total - item.used - item.pending)} left{' '}
                  <span className="text-muted font-normal text-[10.5px]">
                    ({item.used} used{item.pending > 0 ? `, ${item.pending} pending` : ''})
                  </span>
                </span>
              </div>
            ))}
          </div>
          <Link
            to="/dashboard/leave"
            className="text-[11.5px] font-bold text-amber-700 hover:text-amber-800 flex items-center justify-between pt-1 border-t border-hairline"
          >
            <span>Apply for Leave</span>
            <ChevronRight size={13} />
          </Link>
        </Card>

        {/* Salary Summary */}
        <Card className="p-4 flex flex-col justify-between border border-hairline/80 hover:shadow-xs transition">
          <div className="flex items-center justify-between pb-2 border-b border-hairline">
            <h3 className="font-bold text-xs uppercase tracking-wider text-muted flex items-center gap-1.5">
              <CreditCard size={14} className="text-indigo-600" /> Salary Summary
            </h3>
            {payslip && (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded-full">
                Final
              </span>
            )}
          </div>
          <div className="my-2.5 space-y-1">
            {payslipState === 'loading' && <p className="text-xs text-muted">Loading…</p>}
            {payslipState === 'error' && <p className="text-xs text-clay">We could not load your payslip.</p>}
            {payslipState === 'ready' && payslip && (
              <>
                <p className="text-[11px] text-muted font-medium">
                  Net pay ({new Date(`${payslip.month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })})
                </p>
                <p className="text-2xl font-black text-ink font-display">{inr(payslip.netSalary)}</p>
              </>
            )}
            {payslipState === 'ready' && !payslip && (
              <p className="text-xs text-muted">No payslip is ready yet.</p>
            )}
          </div>
          <Link
            to="/dashboard/payslip"
            className="text-[11.5px] font-bold text-indigo-700 hover:text-indigo-800 flex items-center justify-between pt-1 border-t border-hairline"
          >
            <span>Download Latest Payslip</span>
            <ChevronRight size={13} />
          </Link>
        </Card>
      </div>

      {/* 4. Bottom Row: Pending Tasks & Recent Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pending Tasks */}
        <Card className="p-4 flex flex-col justify-between border border-hairline/80">
          <div className="flex items-center justify-between pb-2.5 border-b border-hairline">
            <h3 className="font-bold text-xs uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Briefcase size={14} className="text-emerald-600" /> Pending items
            </h3>
            <span className="text-[11px] font-bold text-muted bg-wash px-2 py-0.5 rounded-full">
              {pendingTasks.length}
            </span>
          </div>

          <div className="divide-y divide-hairline my-1">
            {pendingTasks.map((t) => (
              <Link key={t.id} to={t.to} className="py-2.5 flex items-center justify-between gap-3 hover:bg-wash/30 rounded-lg px-1 transition">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-bold text-ink text-xs truncate">{t.title}</p>
                  <p className="text-[11px] text-muted font-medium">{t.detail}</p>
                </div>
                <ChevronRight size={13} className="shrink-0 text-muted" />
              </Link>
            ))}
            {pendingTasks.length === 0 && (
              <div className="py-8 text-center text-xs text-muted">Nothing waiting on you.</div>
            )}
          </div>
        </Card>

        {/* Notifications & Announcements */}
        <Card className="p-4 flex flex-col justify-between border border-hairline/80">
          <div className="flex items-center justify-between pb-2.5 border-b border-hairline">
            <h3 className="font-bold text-xs uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Bell size={14} className="text-emerald-600" /> Notifications & Alerts
            </h3>
            <Link to="/dashboard/notifications" className="text-[11px] font-bold text-emerald-700 hover:underline">
              View all
            </Link>
          </div>

          <div className="divide-y divide-hairline my-1">
            {notifications.slice(0, 3).map((n) => (
              <div
                key={n.id}
                onClick={() => { if (!n.read) void markRead(n.id) }}
                className="py-2.5 flex items-start gap-3 cursor-pointer hover:bg-wash/30 rounded-lg px-1 transition"
              >
                <div className={`size-7 rounded-full shrink-0 flex items-center justify-center mt-0.5 ${
                  !n.read ? 'bg-emerald-100 text-emerald-800' : 'bg-wash text-muted'
                }`}>
                  <Bell size={12} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className={`text-xs truncate ${!n.read ? 'font-bold text-ink' : 'font-medium text-ink/80'}`}>{n.title}</p>
                    <span className="text-[10px] text-muted shrink-0">{timeAgo(n.createdAt)}</span>
                  </div>
                  <p className="text-[11px] text-muted line-clamp-1 mt-0.5">{n.body}</p>
                </div>
              </div>
            ))}
            {notifications.length === 0 && (
              <div className="py-8 text-center text-xs text-muted">
                No new notifications. You're all caught up!
              </div>
            )}
          </div>

          <Link
            to="/dashboard/notifications"
            className="text-[11.5px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center justify-between pt-2 border-t border-hairline mt-1"
          >
            <span>Notification Settings & History</span>
            <ChevronRight size={13} />
          </Link>
        </Card>
      </div>
    </div>
  )
}


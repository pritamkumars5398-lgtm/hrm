import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  Clock,
  Download,
  Loader2,
  TrendingDown,
  TrendingUp,
  Users,
  Sparkles,
} from 'lucide-react'
import { motion } from 'framer-motion'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import { Tabs, TabPanel } from '@/shared/components/Tabs'
import { useAuthStore } from '@/features/auth/store/authStore'
import { reportsService, type ReportsData } from '@/services/reportsService'
import { formatMoneyCompact } from '@/services/payrollService'
import { hasPermission } from '@/shared/config/navigation'

// ─── Types ────────────────────────────────────────────────────────────────────
// Recruitment and performance reports come back when /reports returns their numbers.
type Tab = 'overview' | 'employees' | 'attendance' | 'leave' | 'payroll'

const TABS: { key: Tab; label: string; icon: typeof Users; permission?: string }[] = [
  { key: 'overview',     label: 'Overview',     icon: Sparkles },
  { key: 'employees',   label: 'Employees',    icon: Users,         permission: 'employees.view' },
  { key: 'attendance',  label: 'Attendance',   icon: Clock,         permission: 'attendance.view' },
  { key: 'leave',       label: 'Leave',        icon: CalendarDays,  permission: 'leave.view' },
  { key: 'payroll',     label: 'Payroll',      icon: Banknote,      permission: 'payroll.view' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getDeptColor = (dept: string) => {
  const colors: Record<string, string> = {
    Engineering: 'bg-emerald-500',
    Sales: 'bg-amber-500',
    Product: 'bg-sky-500',
    HR: 'bg-rose-500',
    Marketing: 'bg-violet-500',
    Design: 'bg-fuchsia-500',
    Finance: 'bg-indigo-500',
    Operations: 'bg-slate-500',
  }
  return colors[dept] || 'bg-pine'
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  color = 'teal',
}: {
  icon: typeof Users
  label: string
  value: string
  hint?: string
  color?: 'teal' | 'rose' | 'emerald' | 'indigo' | 'amber' | 'violet' | 'sky'
}) {
  const colorMap = {
    teal:    { bg: 'bg-teal-50 text-teal-600 border-teal-100',     bar: 'bg-teal-500' },
    rose:    { bg: 'bg-rose-50 text-rose-600 border-rose-100',     bar: 'bg-rose-500' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600 border-emerald-100', bar: 'bg-emerald-500' },
    indigo:  { bg: 'bg-indigo-50 text-indigo-600 border-indigo-100', bar: 'bg-indigo-500' },
    amber:   { bg: 'bg-amber-50 text-amber-600 border-amber-100',   bar: 'bg-amber-500' },
    violet:  { bg: 'bg-violet-50 text-violet-600 border-violet-100', bar: 'bg-violet-500' },
    sky:     { bg: 'bg-sky-50 text-sky-600 border-sky-100',         bar: 'bg-sky-500' },
  }[color]

  return (
    <motion.div whileHover={{ y: -3, transition: { duration: 0.18 } }}>
      <Card className="p-4 h-[140px] flex flex-col justify-between border border-hairline transition-all">
        <div className="flex items-start justify-between">
          <div className={`p-2 rounded-lg border ${colorMap.bg}`}>
            <Icon size={15} />
          </div>
        </div>
        <div>
          <p className="text-[11px] text-muted font-bold uppercase tracking-wider">{label}</p>
          <p className="text-[24px] font-display font-bold text-ink mt-1">{value}</p>
          {hint && <p className="text-[11px] text-muted mt-0.5">{hint}</p>}
        </div>
      </Card>
    </motion.div>
  )
}

function SkeletonCard() {
  return (
    <Card className="p-4 h-[140px]">
      <div className="h-8 w-8 rounded-lg animate-pulse bg-wash" />
      <div className="mt-4 h-3 w-20 animate-pulse rounded bg-wash" />
      <div className="mt-2 h-6 w-16 animate-pulse rounded bg-wash" />
    </Card>
  )
}

// ─── Section: Overview ────────────────────────────────────────────────────────
function OverviewSection({ data, isLoading, onExport, exporting, permissions }: {
  data: ReportsData | null
  isLoading: boolean
  onExport: () => void
  exporting: boolean
  permissions: string[]
}) {
  const maxHC = data ? Math.max(...data.headcountByMonth.map((m) => m.value)) : 1

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
          [0,1,2,3].map(i => <SkeletonCard key={i} />)
        ) : data ? (
          <>
            <StatCard icon={Users}       label="Total Headcount"   value={String(data.activeCount)}       hint={`${data.headcount} on record`}           color="teal"    />
            <StatCard icon={TrendingDown} label="Attrition Rate"    value={`${data.attritionRate}%`}       hint="people who left, of all on record"                color="rose"    />
            <StatCard icon={Clock}        label="Avg Attendance"    value={`${data.avgAttendance}%`}       hint="this month, company-wide"                color="emerald" />
            {data.payrollCost !== null ? (
              <StatCard icon={Banknote}   label="Payroll Cost"      value={formatMoneyCompact(data.payrollCost)} hint="gross, latest run"                color="indigo" />
            ) : (
              <StatCard icon={CalendarDays} label="Leave Taken"     value={String(data.leaveDaysTaken)}   hint="approved days, this year"                color="amber" />
            )}
          </>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Department table */}
        <Card flush className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
            <h2 className="text-[13px] font-semibold text-ink">Department Statistics</h2>
            <button
              type="button"
              onClick={onExport}
              disabled={exporting || isLoading}
              className="inline-flex items-center gap-1.5 text-[12px] font-bold text-pine hover:text-pine-deep disabled:opacity-50"
            >
              {exporting ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
              Export
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px]">
              <thead>
                <tr className="border-b border-hairline bg-wash">
                  {['Department', 'Headcount', 'Share', 'Attendance', 'Leave Days'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[11px] font-bold text-muted uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {isLoading ? (
                  [0,1,2,3,4].map(i => (
                    <tr key={i}>
                      {[0,1,2,3,4].map(j => (
                        <td key={j} className="px-4 py-3"><div className="h-3 w-14 animate-pulse rounded bg-wash" /></td>
                      ))}
                    </tr>
                  ))
                ) : data?.departments.map(row => (
                  <tr key={row.department} className="hover:bg-wash/30 transition-colors text-[13px] text-ink">
                    <td className="px-4 py-3 font-semibold flex items-center gap-2">
                      <span className={`size-2 rounded-full inline-block ${getDeptColor(row.department)}`} />
                      {row.department}
                    </td>
                    <td className="tnum px-4 py-3 font-medium">{row.headcount}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-14 rounded-full bg-wash overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${row.share}%` }}
                            transition={{ duration: 0.7 }}
                            className={`h-full rounded-full ${getDeptColor(row.department)}`}
                          />
                        </div>
                        <span className="tnum text-[11px] text-muted font-semibold">{row.share}%</span>
                      </div>
                    </td>
                    <td className="tnum px-4 py-3 text-muted font-medium">{row.attendanceRate}%</td>
                    <td className="tnum px-4 py-3 text-muted font-medium">{row.leaveDaysTaken}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Headcount trend bar chart */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-[13px] font-semibold text-ink">Headcount Trend</h2>
            <p className="text-[12px] text-muted mt-0.5">Last 6 months</p>
            {isLoading ? (
              <div className="mt-6 flex h-36 items-end gap-2">
                {[0,1,2,3,4,5].map(i => <div key={i} className="flex-1 animate-pulse rounded-t bg-wash" style={{ height: `${40 + i * 10}%` }} />)}
              </div>
            ) : (
              <>
                <div className="mt-6 flex h-36 items-end gap-2">
                  {data?.headcountByMonth.map((m, i) => {
                    const colors = ['bg-indigo-400','bg-sky-400','bg-teal-400','bg-emerald-500','bg-pine','bg-emerald-700']
                    return (
                      <div key={m.label} className="flex flex-1 flex-col items-center gap-1">
                        <span className="tnum text-[10px] font-bold text-ink">{m.value}</span>
                        <div className="w-full relative bg-wash rounded-t h-full overflow-hidden">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${(m.value / maxHC) * 100}%` }}
                            transition={{ duration: 0.7, ease: 'easeOut' }}
                            className={`absolute bottom-0 w-full rounded-t ${colors[i] || 'bg-pine'}`}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div className="flex gap-2 mt-2 pt-2 border-t border-hairline">
                  {data?.headcountByMonth.map(m => (
                    <span key={m.label} className="flex-1 text-center text-[10px] text-muted font-bold">{m.label}</span>
                  ))}
                </div>
              </>
            )}
          </div>
          {!isLoading && data && (
            <div className="mt-4 bg-pine-tint/40 border border-pine/15 rounded p-2.5 text-[11.5px] text-pine-deep leading-relaxed">
              Headcount went from <strong>{data.headcountByMonth[0]?.value}</strong> to <strong>{data.headcountByMonth[data.headcountByMonth.length - 1]?.value}</strong> over 6 months.
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

// ─── Section: Employees ───────────────────────────────────────────────────────
function DepartmentBars({ data, isLoading, value, suffix }: {
  data: ReportsData | null
  isLoading: boolean
  value: (row: ReportsData['departments'][number]) => number
  suffix: string
}) {
  if (isLoading) return <>{[0, 1, 2, 3].map((i) => <div key={i} className="h-8 animate-pulse rounded bg-wash" />)}</>
  if (!data || data.departments.length === 0) return <p className="text-[13px] text-muted">No departments yet.</p>
  return (
    <>
      {data.departments.map((row) => {
        const v = value(row)
        return (
          <div key={row.department}>
            <div className="flex items-center justify-between mb-1">
              <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                <span className={`size-2 rounded-full ${getDeptColor(row.department)}`} />
                {row.department}
              </span>
              <span className="tnum text-[12px] text-muted font-bold">{v}{suffix}</span>
            </div>
            <div className="h-2 rounded-full bg-wash overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, Math.max(0, suffix === '%' ? v : row.share))}%` }}
                transition={{ duration: 0.7 }}
                className={`h-full rounded-full ${getDeptColor(row.department)}`}
              />
            </div>
          </div>
        )
      })}
    </>
  )
}

function EmployeesSection({ data, isLoading }: { data: ReportsData | null; isLoading: boolean }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? [0, 1, 2].map((i) => <SkeletonCard key={i} />) : (
          <>
            <StatCard icon={Users} label="Active employees" value={String(data?.activeCount ?? 0)} hint={`${data?.headcount ?? 0} on record`} color="teal" />
            <StatCard icon={TrendingDown} label="Attrition rate" value={`${data?.attritionRate ?? 0}%`} hint="people who left, of all on record" color="rose" />
            <StatCard icon={TrendingUp} label="Retention rate" value={`${Math.round((100 - (data?.attritionRate ?? 0)) * 10) / 10}%`} hint="people still here" color="indigo" />
          </>
        )}
      </div>

      <Card flush>
        <div className="border-b border-hairline px-4 py-3">
          <h2 className="text-[13px] font-semibold text-ink">Headcount by department</h2>
        </div>
        <div className="p-4 space-y-3">
          <DepartmentBars data={data} isLoading={isLoading} value={(r) => r.headcount} suffix="" />
        </div>
      </Card>
    </div>
  )
}

// ─── Section: Attendance ──────────────────────────────────────────────────────
function AttendanceSection({ data, isLoading }: { data: ReportsData | null; isLoading: boolean }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? <SkeletonCard /> : (
          <StatCard icon={Clock} label="Average attendance" value={`${data?.avgAttendance ?? 0}%`} hint="company-wide, this month" color="emerald" />
        )}
      </div>

      <Card flush>
        <div className="border-b border-hairline px-4 py-3">
          <h2 className="text-[13px] font-semibold text-ink">Attendance by department</h2>
        </div>
        <div className="p-4 space-y-3">
          <DepartmentBars data={data} isLoading={isLoading} value={(r) => r.attendanceRate} suffix="%" />
        </div>
      </Card>
    </div>
  )
}

// ─── Section: Leave ───────────────────────────────────────────────────────────
function LeaveSection({ data, isLoading }: { data: ReportsData | null; isLoading: boolean }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? <SkeletonCard /> : (
          <StatCard icon={CalendarDays} label="Leave taken" value={String(data?.leaveDaysTaken ?? 0)} hint="approved days, this year" color="teal" />
        )}
      </div>

      <Card flush>
        <div className="border-b border-hairline px-4 py-3">
          <h2 className="text-[13px] font-semibold text-ink">Leave days by department</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-hairline bg-wash">
                {['Department', 'Leave days', 'Per person'].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left text-[11px] font-bold text-muted uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {isLoading ? [0, 1, 2, 3].map((i) => (
                <tr key={i}>{[0, 1, 2].map((j) => <td key={j} className="px-4 py-3"><div className="h-3 w-14 animate-pulse rounded bg-wash" /></td>)}</tr>
              )) : data?.departments.map((row) => (
                <tr key={row.department} className="hover:bg-wash/30 transition-colors text-[13px]">
                  <td className="px-4 py-3 font-semibold flex items-center gap-2">
                    <span className={`size-2 rounded-full ${getDeptColor(row.department)}`} />
                    {row.department}
                  </td>
                  <td className="tnum px-4 py-3 text-muted font-medium">{row.leaveDaysTaken}</td>
                  <td className="tnum px-4 py-3 text-muted font-medium">
                    {row.headcount > 0 ? (row.leaveDaysTaken / row.headcount).toFixed(1) : '0'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

// ─── Section: Payroll ─────────────────────────────────────────────────────────
function PayrollSection({ data, isLoading }: { data: ReportsData | null; isLoading: boolean }) {
  if (!isLoading && data?.payrollCost == null) {
    return (
      <Card className="p-8 text-center">
        <p className="text-[14px] font-medium text-ink">No payroll figures to show</p>
        <p className="mt-1 text-[13px] text-muted">Payroll totals appear here after a payroll run is finished.</p>
      </Card>
    )
  }
  const cost = data?.payrollCost ?? 0
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {isLoading ? [0, 1].map((i) => <SkeletonCard key={i} />) : (
        <>
          <StatCard icon={Banknote} label="Gross payroll" value={formatMoneyCompact(cost)} hint="latest run" color="indigo" />
          <StatCard
            icon={Banknote}
            label="Average gross"
            value={data && data.activeCount > 0 ? formatMoneyCompact(Math.round(cost / data.activeCount)) : '—'}
            hint="per active employee"
            color="violet"
          />
        </>
      )}
    </div>
  )
}

// ─── Main ReportsPage ─────────────────────────────────────────────────────────
export default function ReportsPage() {
  const user = useAuthStore((s) => s.user)!
  const permissions = user.permissions ?? []

  const [data, setData] = useState<ReportsData | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('overview')

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    void reportsService
      .get(permissions)
      .then((result) => { if (!cancelled) { setData(result); setStatus('ready') } })
      .catch(() => { if (!cancelled) setStatus('error') })
    return () => { cancelled = true }
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  const handleExport = async () => {
    setExporting(true)
    setExportError(null)
    try { await reportsService.exportCsv() }
    catch { setExportError('We could not export your reports.') }
    finally { setExporting(false) }
  }

  const isLoading = status === 'loading' || !data

  // Filter tabs based on permissions
  const visibleTabs = TABS.filter(tab =>
    !tab.permission || hasPermission(permissions, tab.permission) || permissions.includes('*')
  )

  // Reset to overview if current tab becomes invisible
  const currentTab = visibleTabs.find(t => t.key === activeTab) ? activeTab : 'overview'

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em] text-ink">
              HR Reports & Analytics
            </h1>
            <span className="flex size-6 items-center justify-center rounded-full bg-pine-tint text-pine">
              <Sparkles size={13} />
            </span>
          </div>
          <p className="mt-1.5 text-[14px] text-muted">
            Headcount, attendance, leave and payroll for your company.
          </p>
        </div>
        <Button onClick={() => void handleExport()} disabled={exporting || isLoading} className="font-bold">
          {exporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          Export CSV
        </Button>
      </div>

      {exportError && (
        <Card className="flex items-start gap-3 border-clay/30 bg-clay/5 p-3.5">
          <AlertCircle size={16} className="mt-px shrink-0 text-clay" />
          <p className="text-[13px] font-medium text-clay">{exportError}</p>
        </Card>
      )}

      {status === 'error' && (
        <Card className="flex items-start gap-3 border-clay/30 bg-clay/5 p-5">
          <AlertCircle size={17} className="mt-px shrink-0 text-clay" />
          <p className="text-[14px] font-medium text-clay">We could not build your reports.</p>
        </Card>
      )}

      {status !== 'error' && (
        <>
          {/* Tabs */}
          <Tabs
            tabs={visibleTabs.map(({ key, label, icon }) => ({ key, label, icon }))}
            value={currentTab}
            onChange={setActiveTab}
            aria-label="Report sections"
          />

          {/* Tab content */}
          <TabPanel tabKey={currentTab}>
            {currentTab === 'overview'     && <OverviewSection     data={data} isLoading={isLoading} onExport={handleExport} exporting={exporting} permissions={permissions} />}
            {currentTab === 'employees'   && <EmployeesSection    data={data} isLoading={isLoading} />}
            {currentTab === 'attendance'  && <AttendanceSection   data={data} isLoading={isLoading} />}
            {currentTab === 'leave'       && <LeaveSection        data={data} isLoading={isLoading} />}
            {currentTab === 'payroll'     && <PayrollSection      data={data} isLoading={isLoading} />}
          </TabPanel>
        </>
      )}
    </motion.div>
  )
}

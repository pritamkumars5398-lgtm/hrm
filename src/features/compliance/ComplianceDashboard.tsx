import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ShieldCheck, AlertTriangle, Clock, CheckCircle, ArrowRight, RefreshCw, ListChecks, AlertCircle } from 'lucide-react'
import { apiErrorMessage } from '@/services/apiClient'
import { complianceService } from './complianceService'
import type { ComplianceDashboardData, ComplianceObligation, ComplianceRequirement } from './complianceService'
import type { ComplianceTab } from './CompliancePage'
import { statusLabel, statusTone } from './complianceUi'

type Props = {
  canManage: boolean
  onOpenTab: (tab: ComplianceTab) => void
}

export default function ComplianceDashboard({ canManage, onOpenTab }: Props) {
  const [metrics, setMetrics] = useState<ComplianceDashboardData | null>(null)
  const [obligations, setObligations] = useState<ComplianceObligation[]>([])
  const [requirements, setRequirements] = useState<ComplianceRequirement[]>([])
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [dash, obls, reqs] = await Promise.all([
        complianceService.getDashboard(),
        complianceService.getObligations(),
        complianceService.getRequirements(),
      ])
      setMetrics(dash)
      setObligations(obls)
      setRequirements(reqs)
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load the compliance overview.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const runScan = async () => {
    setScanning(true)
    setError(null)
    try {
      await complianceService.runScan()
      await load()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not run the scan.'))
    } finally {
      setScanning(false)
    }
  }

  if (loading && !metrics) {
    return <div className="p-8 text-center text-muted text-xs animate-pulse">Loading compliance overview...</div>
  }

  const reqName = new Map(requirements.map((r) => [r.id, r.name]))
  // Most urgent first: overdue / non-compliant, then by due date.
  const urgent = [...obligations]
    .filter((o) => o.status !== 'COMPLIANT' && o.status !== 'WAIVED')
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
    .slice(0, 6)

  const score = metrics?.healthScore ?? 0

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertCircle size={16} /> {error}</span>
          <button onClick={() => void load()} className="font-bold underline cursor-pointer">Try again</button>
        </div>
      )}

      {metrics && (
        <>
          <div className="bg-white p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-muted font-medium">Health score</p>
              <p className={`text-3xl font-bold font-display ${score >= 90 ? 'text-emerald-600' : score >= 70 ? 'text-amber-600' : 'text-rose-600'}`}>
                {metrics.totalCount === 0 ? '—' : `${score}%`}
              </p>
              <p className="text-xs text-muted mt-1">
                {metrics.totalCount === 0
                  ? 'No obligations yet. Add a requirement to start tracking.'
                  : `${metrics.compliantCount} of ${metrics.totalCount} obligations met or waived.`}
              </p>
            </div>
            {canManage && (
              <button
                onClick={runScan}
                disabled={scanning}
                className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-4 py-2.5 rounded-xl cursor-pointer text-xs transition disabled:opacity-50 self-start md:self-auto"
              >
                <RefreshCw size={14} className={scanning ? 'animate-spin' : ''} />
                {scanning ? 'Checking...' : 'Re-check everyone now'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Met" value={metrics.compliantCount} icon={<CheckCircle size={16} />} tone="text-emerald-600" note="Met or waived." />
            <Stat label="Pending" value={metrics.pendingCount} icon={<Clock size={16} />} tone="text-amber-600" note="Waiting on the employee or a review." />
            <Stat label="Overdue or expired" value={metrics.overdueCount + metrics.nonCompliantCount} icon={<AlertTriangle size={16} />} tone="text-rose-600" note="Past due date, expired or failed." />
            <Stat label="Open violations" value={metrics.activeViolations} icon={<ShieldCheck size={16} />} tone="text-cyan-600" note="Need a fix." />
          </div>
        </>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-sm text-ink">Needs attention</h3>
          {urgent.length === 0 ? (
            <div className="p-6 text-center text-muted text-xs">Nothing outstanding.</div>
          ) : (
            <div className="divide-y divide-hairline">
              {urgent.map((obl) => (
                <div key={obl.id} className="py-3 flex items-center justify-between text-xs px-2">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-ink">{reqName.get(obl.requirementId) ?? 'Requirement'}</p>
                    <p className="text-muted text-[10px]">Due {obl.dueDate || 'no date'}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${statusTone(obl.status)}`}>
                    {statusLabel(obl.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-sm text-ink">Go to</h3>
          <div className="flex flex-col gap-2">
            <QuickLink icon={<ListChecks size={14} className="text-cyan-600" />} label="Requirements" onClick={() => onOpenTab('requirements')} />
            <QuickLink icon={<ShieldCheck size={14} className="text-cyan-600" />} label="Employee status" onClick={() => onOpenTab('employees')} />
            <QuickLink icon={<AlertTriangle size={14} className="text-rose-600" />} label="Violations" onClick={() => onOpenTab('violations')} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, icon, tone, note }: { label: string; value: number; icon: ReactNode; tone: string; note: string }) {
  return (
    <div className="bg-white p-4 rounded-2xl space-y-2">
      <div className={`flex items-center justify-between font-bold text-xs ${tone}`}>
        <span>{label}</span>
        {icon}
      </div>
      <p className="text-2xl font-bold text-ink">{value}</p>
      <p className="text-[10px] text-muted">{note}</p>
    </div>
  )
}

function QuickLink({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center justify-between p-3 rounded-xl border border-hairline hover:border-cyan-500 hover:bg-cyan-50/20 transition cursor-pointer text-left text-xs text-ink font-semibold"
    >
      <span className="flex items-center gap-2">{icon} {label}</span>
      <ArrowRight size={14} className="text-muted" />
    </button>
  )
}

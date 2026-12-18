import { useState } from 'react'
import { ShieldCheck, LayoutDashboard, ListChecks, Users, ClipboardList, AlertTriangle } from 'lucide-react'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import { Tabs, TabPanel, type TabItem } from '@/shared/components/Tabs'
import ComplianceDashboard from './ComplianceDashboard'
import RequirementsView from './RequirementsView'
import EmployeeComplianceList from './EmployeeComplianceList'
import ComplianceTasksView from './ComplianceTasksView'
import ViolationsTracker from './ViolationsTracker'

export type ComplianceTab = 'overview' | 'requirements' | 'employees' | 'tasks' | 'violations'

const TABS: TabItem<ComplianceTab>[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'requirements', label: 'Requirements', icon: ListChecks },
  { key: 'employees', label: 'Employees', icon: Users },
  { key: 'tasks', label: 'Tasks', icon: ClipboardList },
  { key: 'violations', label: 'Violations', icon: AlertTriangle },
]

/**
 * Compliance hub. Every tab talks to the real /compliance API. Write actions
 * (add requirement, run a scan, create tasks, update violations) only show for
 * people holding compliance.manage; the backend enforces the same rule.
 */
export default function CompliancePage() {
  const user = useAuthStore((s) => s.user)
  const canManage = hasPermission(user?.permissions ?? [], 'compliance.manage')
  const [tab, setTab] = useState<ComplianceTab>('overview')

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-700 text-xs font-semibold uppercase tracking-wider mb-1">
            <ShieldCheck size={14} /> Compliance
          </div>
          <h1 className="text-2xl font-bold font-display text-ink">Compliance</h1>
          <p className="text-sm text-muted mt-1">
            Requirements, who they apply to, open tasks and violations.
          </p>
        </div>

        <Tabs<ComplianceTab>
          variant="pill"
          aria-label="Compliance sections"
          value={tab}
          onChange={setTab}
          tabs={TABS}
          className="max-w-full overflow-x-auto"
        />
      </div>

      <TabPanel tabKey={tab}>
        {tab === 'overview' && <ComplianceDashboard canManage={canManage} onOpenTab={setTab} />}
        {tab === 'requirements' && <RequirementsView canManage={canManage} />}
        {tab === 'employees' && <EmployeeComplianceList />}
        {tab === 'tasks' && <ComplianceTasksView canManage={canManage} />}
        {tab === 'violations' && <ViolationsTracker canManage={canManage} />}
      </TabPanel>
    </div>
  )
}

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import { Tabs, TabPanel } from '@/shared/components/Tabs'
import SalaryStructuresView from './components/SalaryStructuresView'
import MonthlyPayrollView from './components/MonthlyPayrollView'
import PayrollRunView from './components/PayrollRunView'

const TABS = [
  { key: 'salary', label: 'Salary structures' },
  { key: 'monthly', label: 'Monthly payroll' },
  { key: 'run', label: 'Payroll run' },
  { key: 'fnf', label: 'F&F settlement' },
] as const

export default function PayrollPage() {
  const user = useAuthStore((s) => s.user)!
  const canManage = hasPermission(user.permissions, 'payroll.manage')
  const [searchParams] = useSearchParams()
  // Coming back from a payslip page (?tab=monthly) should land on the tab you left, not reset to the first one.
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>(() => {
    const wanted = searchParams.get('tab')
    return TABS.find((t) => t.key === wanted)?.key ?? 'salary'
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="space-y-6"
    >
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em] text-ink">
            Payroll
          </h1>
          <span className="flex size-6 items-center justify-center rounded-full bg-pine-tint text-pine">
            <Sparkles size={13} />
          </span>
        </div>
        <p className="mt-1.5 text-[14px] text-muted">
          Salary structures, monthly payslips and the month's payroll run.
        </p>
      </div>

      <Tabs tabs={[...TABS]} value={tab} onChange={setTab} aria-label="Payroll sections" />

      <TabPanel tabKey={tab}>
      {tab === 'salary' && <SalaryStructuresView canManage={canManage} />}
      {tab === 'monthly' && <MonthlyPayrollView canManage={canManage} />}
      {tab === 'run' && <PayrollRunView canManage={canManage} />}
      {tab === 'fnf' && (
        <div className="bg-white p-6 rounded-2xl space-y-2">
          <h3 className="text-[14px] font-semibold text-ink">Full & final settlement</h3>
          <p className="text-[13px] text-muted">
            No settlements to show here yet. Full & final pay is worked out on each exit case when someone leaves.
            Their last month's payslip is prorated to the last working day automatically.
          </p>
        </div>
      )}
      </TabPanel>
    </motion.div>
  )
}

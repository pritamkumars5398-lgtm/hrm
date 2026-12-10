import {
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarClock,
  Check,
  ClipboardList,
  FileText,
  GitBranch,
  HeartHandshake,
  Laptop,
  MessageSquare,
  Pencil,
  Receipt,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { landingService } from '@/services/landingService'
import {
  DASHBOARD_MODULES,
  HR_TOOLS,
  REFERRAL_SOURCES,
  type RegisterFormState,
} from '@/features/auth/validation/registerSchema'
import { FieldError, FieldLabel, SelectField, TextField } from '@/components/auth/FormFields'

type StepProps = {
  data: RegisterFormState
  errors: Record<string, string>
  onChange: <K extends keyof RegisterFormState>(key: K, value: RegisterFormState[K]) => void
}

const MODULE_ICONS: Record<string, typeof Building2> = {
  'Core HR': Building2,
  Attendance: CalendarCheck,
  Leave: CalendarClock,
  Payroll: Wallet,
  Performance: TrendingUp,
  'Recruitment ATS': Briefcase,
  'LMS Academy': BookOpen,
  'Asset Control': Laptop,
  'Expense Claims': Receipt,
  'Engagement & Kudos': HeartHandshake,
  'Chat & WhatsApp': MessageSquare,
  'Document Center': FileText,
  'Form Builder': ClipboardList,
  'Workflow Engine': GitBranch,
  'Reports & Analytics': BarChart3,
  'Statutory Compliance': ShieldCheck,
  'AI HR Copilot': Bot,
}

const TIER_TO_PLAN: Record<string, { planId: 'silver' | 'gold' | 'platinum'; label: string }> = {
  'p-starter': { planId: 'silver', label: 'Silver' },
  'p-growth': { planId: 'gold', label: 'Gold' },
  'p-enterprise': { planId: 'platinum', label: 'Platinum' },
}

export function Step5NeedsAndPlan({ data, errors, onChange }: StepProps) {
  const tiers = landingService.getPricingTiers()

  const toggleModule = (mod: string) => {
    const next = data.enabledModules.includes(mod)
      ? data.enabledModules.filter((m) => m !== mod)
      : [...data.enabledModules, mod]
    onChange('enabledModules', next)
  }

  return (
    <div className="space-y-5">
      <div>
        <FieldLabel label="Modules wanted" required hint="Select the modules you need" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {DASHBOARD_MODULES.map((mod) => {
            const Icon = MODULE_ICONS[mod] ?? Building2
            const selected = data.enabledModules.includes(mod)
            return (
              <button
                key={mod}
                type="button"
                onClick={() => toggleModule(mod)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[12.5px] font-medium transition-colors ${
                  selected
                    ? 'border-pine bg-pine-tint text-pine-deep'
                    : 'border-hairline bg-white text-ink hover:bg-wash'
                }`}
              >
                <Icon size={15} className={selected ? 'text-pine shrink-0' : 'text-muted shrink-0'} />
                <span className="truncate">{mod}</span>
              </button>
            )
          })}
        </div>
        <FieldError message={errors.enabledModules} />
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <SelectField
          id="reg-hrTool"
          label="Current HR tool"
          options={HR_TOOLS}
          value={data.currentHrTool}
          onChange={(e) => onChange('currentHrTool', e.target.value)}
        />
        <SelectField
          id="reg-referral"
          label="How did you hear about us?"
          options={REFERRAL_SOURCES}
          value={data.referralSource}
          onChange={(e) => onChange('referralSource', e.target.value)}
        />
      </div>

      <TextField
        id="reg-goal"
        label="Main goal with Keystone"
        hint="Optional"
        placeholder="e.g. Automate monthly payroll and attendance for 50 staff"
        value={data.mainGoal}
        onChange={(e) => onChange('mainGoal', e.target.value)}
      />

      {/* Plan selection reading directly from landingService.getPricingTiers() */}
      <div>
        <FieldLabel
          label="Choose your plan"
          hint="14-day free trial · No card required"
        />
        <div className="grid gap-3 sm:grid-cols-3">
          {tiers.map((tier) => {
            const mapped = TIER_TO_PLAN[tier.id] ?? { planId: 'silver', label: 'Silver' }
            const active = data.planId === mapped.planId
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => onChange('planId', mapped.planId)}
                className={`flex flex-col rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'border-2 border-pine bg-pine-tint/40'
                    : 'border-hairline bg-white hover:border-hairline-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-pine">
                    {mapped.label} · {tier.name}
                  </span>
                  {active && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-pine text-white">
                      <Check size={12} />
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[22px] font-bold text-ink">
                  {tier.priceMonthly === null ? 'Custom' : `£${tier.priceMonthly}`}
                  {tier.priceMonthly !== null && (
                    <span className="ml-1 text-[11px] font-normal text-muted">
                      /{tier.cadence}
                    </span>
                  )}
                </p>
                <ul className="mt-3 space-y-1.5 text-[11.5px] text-muted">
                  {tier.features.slice(0, 3).map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <Check size={12} className="mt-0.5 shrink-0 text-pine" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function Step6Review({
  data,
  errors,
  onChange,
  onJumpToStep,
}: StepProps & { onJumpToStep: (step: number) => void }) {
  const sections = [
    {
      step: 1,
      title: 'Admin Account',
      items: [
        ['Name', data.fullName],
        ['Work email', data.email],
        ['Mobile', `+91 ${data.phone}`],
        ['Designation', data.designation],
      ],
    },
    {
      step: 2,
      title: 'Company Profile',
      items: [
        ['Legal name', data.legalName],
        ['Display name', data.brandName || data.legalName],
        ['Industry / Type', `${data.industry} · ${data.companyType}`],
        ['Size', data.companySize],
      ],
    },
    {
      step: 3,
      title: 'Address & Statutory',
      items: [
        ['Address', `${data.addressLine1}, ${data.city}, ${data.state} - ${data.pinCode}`],
        ['PAN / GSTIN', [data.panNumber || '—', data.gstNumber || '—'].join(' · ')],
      ],
    },
    {
      step: 4,
      title: 'Workforce & Leave Policy',
      items: [
        ['Employees', `${data.currentEmployees} current`],
        ['Working days', data.workingDays.join(', ')],
        [
          'Leave policy',
          `Annual ${data.leaveAnnualDays} · Sick ${data.leaveSickDays} · Personal ${data.leavePersonalDays}`,
        ],
      ],
    },
    {
      step: 5,
      title: 'Plan & Modules',
      items: [
        ['Selected plan', `${data.planId.toUpperCase()} (14-day free trial)`],
        ['Modules', `${data.enabledModules.length} selected`],
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {sections.map((sec) => (
          <div key={sec.step} className="rounded-xl border border-hairline bg-paper p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-[13px] font-bold text-ink">{sec.title}</h4>
              <button
                type="button"
                onClick={() => onJumpToStep(sec.step)}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-pine hover:underline"
              >
                <Pencil size={12} /> Edit
              </button>
            </div>
            <dl className="grid gap-1.5 text-[12.5px] sm:grid-cols-2">
              {sec.items.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium text-ink truncate">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      <div className="space-y-2.5 rounded-xl border border-hairline bg-white p-4">
        <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-ink">
          <input
            type="checkbox"
            checked={data.acceptedTerms}
            onChange={(e) => onChange('acceptedTerms', e.target.checked)}
            className="mt-0.5 size-4 accent-pine"
          />
          <span>
            I accept the <strong>Terms of Service</strong> and{' '}
            <strong>Privacy Policy</strong>.<span className="text-clay">*</span>
          </span>
        </label>
        <FieldError message={errors.acceptedTerms} />

        <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-muted">
          <input
            type="checkbox"
            checked={data.optInUpdates}
            onChange={(e) => onChange('optInUpdates', e.target.checked)}
            className="mt-0.5 size-4 accent-pine"
          />
          <span>Send me product updates and HR compliance tips on email / WhatsApp.</span>
        </label>
      </div>
    </div>
  )
}


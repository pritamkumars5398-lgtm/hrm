import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react'
import AuthSplitLayout from '@/components/auth/AuthSplitLayout'
import { TextField } from '@/components/auth/FormFields'
import { apiClient, apiErrorMessage } from '@/services/apiClient'

type RequestAccessForm = {
  name: string
  email: string
  phone: string
  company: string
  employeeCount: string
  planInterest: string
  message: string
  bot_check: string
}

const TEAM_SIZE_OPTIONS = [
  '1-10',
  '11-25',
  '26-50',
  '51-100',
  '101-250',
  '250+',
] as const

const PLAN_OPTIONS = [
  { value: 'silver', label: 'Starter (Silver)' },
  { value: 'gold', label: 'Growth (Gold)' },
  { value: 'platinum', label: 'Enterprise (Platinum)' },
] as const

function normalizePlan(raw: string | null): string {
  const lower = (raw ?? '').trim().toLowerCase()
  if (lower === 'gold' || lower === 'platinum' || lower === 'silver') return lower
  return 'gold'
}

export default function RequestAccessPage() {
  const [searchParams] = useSearchParams()
  const initialPlan = normalizePlan(searchParams.get('plan'))

  const [submitted, setSubmitted] = useState(false)
  const [submittedCompany, setSubmittedCompany] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RequestAccessForm>({
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      company: '',
      employeeCount: '11-25',
      planInterest: initialPlan,
      message: '',
      bot_check: '',
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await apiClient.post('/api/enquiries', {
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim() || undefined,
        company: values.company.trim(),
        employeeCount: values.employeeCount,
        planInterest: values.planInterest,
        message: values.message.trim() || undefined,
        source: 'workspace_request',
        bot_check: values.bot_check,
      })
      setSubmittedCompany(values.company.trim())
      setSubmitted(true)
    } catch (err) {
      setFormError(
        apiErrorMessage(err, 'Could not submit your request. Please try again.'),
      )
    }
  })

  if (submitted) {
    return (
      <AuthSplitLayout
        title="Request"
        highlightWord="received"
        subtitle="Thank you for your interest in Keystone HRM."
        footer={
          <>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-pine hover:underline">
              Sign in &rarr;
            </Link>
          </>
        }
      >
        <div className="space-y-5">
          <div className="rounded-xl border border-pine/25 bg-pine-tint/40 p-5 text-center space-y-3">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-pine text-white">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="text-base font-bold text-ink">
              Workspace request submitted
            </h2>
            <p className="text-[13px] text-muted leading-relaxed">
              We have received the onboarding request for{' '}
              <span className="font-semibold text-ink">{submittedCompany}</span>.
              Our team will review your details and send your workspace login
              credentials shortly.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link
              to="/login"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-pine px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-pine-deep transition"
            >
              Go to Sign in
              <ArrowRight size={14} />
            </Link>
            <Link
              to="/"
              className="flex-1 inline-flex items-center justify-center rounded-full border border-hairline bg-surface px-4 py-2.5 text-[13.5px] font-semibold text-ink hover:bg-wash transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </AuthSplitLayout>
    )
  }

  return (
    <AuthSplitLayout
      title="Request"
      highlightWord="workspace"
      subtitle="Company workspaces are provisioned by our team. Share your details and we will set up your account."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-pine hover:underline">
            Sign in &rarr;
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {/* Honeypot field */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
          {...register('bot_check')}
        />

        {formError && (
          <div
            role="alert"
            aria-live="polite"
            className="flex gap-2.5 rounded-xl border border-clay/30 bg-clay-tint px-3.5 py-3 text-[13px] text-clay-deep"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <p>{formError}</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <TextField
            id="req-name"
            label="Full name"
            placeholder="Priya Nair"
            error={errors.name?.message}
            {...register('name', {
              required: 'Enter your full name.',
              minLength: { value: 2, message: 'Name is too short.' },
            })}
          />
          <TextField
            id="req-email"
            label="Work email"
            type="email"
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register('email', {
              required: 'Enter your work email.',
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Enter a valid email address.',
              },
            })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <TextField
            id="req-company"
            label="Company name"
            placeholder="Acme Technologies Pvt Ltd"
            error={errors.company?.message}
            {...register('company', {
              required: 'Enter your company name.',
              minLength: { value: 2, message: 'Company name is too short.' },
            })}
          />
          <TextField
            id="req-phone"
            label="Phone number"
            type="tel"
            placeholder="+91 98765 43210"
            error={errors.phone?.message}
            {...register('phone', {
              required: 'Enter a contact phone number.',
            })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <label className="block space-y-1.5">
            <span className="text-[12px] font-semibold text-ink">Team size</span>
            <select
              {...register('employeeCount')}
              className="w-full rounded-ctl border border-hairline bg-surface px-3 py-2 text-[13.5px] text-ink focus:border-pine focus:outline-none"
            >
              {TEAM_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} employees
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-semibold text-ink">Plan interest</span>
            <select
              {...register('planInterest')}
              className="w-full rounded-ctl border border-hairline bg-surface px-3 py-2 text-[13.5px] text-ink focus:border-pine focus:outline-none"
            >
              {PLAN_OPTIONS.map((plan) => (
                <option key={plan.value} value={plan.value}>
                  {plan.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[12px] font-semibold text-ink">
            Requirements <span className="text-muted font-normal">(optional)</span>
          </span>
          <textarea
            rows={3}
            placeholder="Tell us about your payroll, attendance, or onboarding needs..."
            {...register('message')}
            className="w-full rounded-ctl border border-hairline bg-surface px-3 py-2 text-[13.5px] text-ink focus:border-pine focus:outline-none resize-none"
          />
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-pine px-5 py-2.5 text-[14px] font-semibold text-white shadow-sm hover:bg-pine-deep transition cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              Submitting request...
            </>
          ) : (
            <>
              Request Workspace Access
              <ArrowRight size={15} />
            </>
          )}
        </button>
      </form>
    </AuthSplitLayout>
  )
}

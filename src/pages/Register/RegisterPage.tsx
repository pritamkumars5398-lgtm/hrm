import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react'
import AuthSplitLayout from '@/components/auth/AuthSplitLayout'
import { useAuthStore } from '@/features/auth/store/authStore'
import { AuthError, authService } from '@/services/authService'
import {
  normalizeIndianMobile,
  validateStep,
  type RegisterFormState,
} from '@/features/auth/validation/registerSchema'
import { Step1Account, Step2CompanyProfile } from './steps/StepAccountAndCompany'
import { Step3AddressAndStatutory, Step4WorkforceSetup } from './steps/StepAddressAndWorkforce'
import { Step5NeedsAndPlan, Step6Review } from './steps/StepNeedsAndReview'

const DRAFT_KEY = 'keystone.register.draft'

const STEP_META = [
  { num: 1, title: 'Account', subtitle: 'Create your Company Super Admin account.' },
  { num: 2, title: 'Company', subtitle: 'Tell us about your company profile.' },
  { num: 3, title: 'Address', subtitle: 'Registered office and optional statutory details.' },
  { num: 4, title: 'Workforce', subtitle: 'Configure departments, leave policy, and payroll defaults.' },
  { num: 5, title: 'Plan', subtitle: 'Choose your modules and 14-day free trial plan.' },
  { num: 6, title: 'Review', subtitle: 'Confirm everything before launching your workspace.' },
] as const

function initialDraft(planFromUrl: string | null): RegisterFormState {
  const validPlan =
    planFromUrl === 'gold' || planFromUrl === 'platinum' ? planFromUrl : 'silver'

  const base: RegisterFormState = {
    fullName: '',
    email: '',
    phone: '',
    designation: '',
    password: '',
    confirmPassword: '',
    otpCode: '',
    otpVerified: false,
    legalName: '',
    brandName: '',
    logo: '',
    industry: '',
    companyType: '',
    companySize: '',
    yearEstablished: '',
    website: '',
    companyEmail: '',
    companyPhone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pinCode: '',
    country: 'India',
    workLocationSameAsRegistered: true,
    workLocations: [],
    panNumber: '',
    gstNumber: '',
    cinNumber: '',
    tanNumber: '',
    pfNumber: '',
    esiNumber: '',
    ptNumber: '',
    currentEmployees: '1',
    expectedEmployees12m: '',
    departmentCount: '',
    employmentTypes: ['Full-time'],
    departments: ['HR', 'Engineering'],
    designations: [],
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    standardDailyHours: '8',
    timeZone: 'Asia/Kolkata',
    financialYearStart: 'April',
    currency: '₹ INR',
    attendanceMethods: ['Web check-in'],
    leaveAnnualDays: '25',
    leaveSickDays: '10',
    leavePersonalDays: '5',
    payCycleType: 'FIXED',
    payCycleFixedDay: '1',
    pfApplicable: false,
    esiApplicable: false,
    ptApplicable: false,
    tdsApplicable: false,
    enabledModules: ['Core HR', 'Attendance', 'Leave', 'Payroll', 'Performance'],
    currentHrTool: 'None',
    mainGoal: '',
    planId: validPlan,
    referralSource: '',
    acceptedTerms: false,
    optInUpdates: true,
  }

  try {
    const raw = sessionStorage.getItem(DRAFT_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw) as Partial<RegisterFormState>
    // Never restore passwords from sessionStorage
    return {
      ...base,
      ...parsed,
      password: '',
      confirmPassword: '',
      planId: planFromUrl ? validPlan : parsed.planId ?? validPlan,
    }
  } catch {
    return base
  }
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const existingUser = useAuthStore((s) => s.user)
  const setSession = useAuthStore((s) => s.setSession)

  const planParam = searchParams.get('plan')
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<RegisterFormState>(() => initialDraft(planParam))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [succeeded, setSucceeded] = useState(false)

  // Save draft to sessionStorage whenever form changes, explicitly stripping passwords
  useEffect(() => {
    try {
      const { password: _p, confirmPassword: _c, ...safeDraft } = form
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(safeDraft))
    } catch {
      // Ignore storage quota errors
    }
  }, [form])

  const hasOrg = Boolean(
    existingUser?.activeOrganizationId ||
      existingUser?.organizationId ||
      (existingUser?.memberships && existingUser.memberships.length > 0),
  )
  if (isAuthenticated && hasOrg && !succeeded) {
    return <Navigate to="/dashboard" replace />
  }

  const updateField = <K extends keyof RegisterFormState>(
    key: K,
    value: RegisterFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key as string]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key as string]
        return next
      })
    }
  }

  const handleNext = () => {
    setSubmitError(null)
    const stepErrors = validateStep(step, form)
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors)
      return
    }
    setErrors({})
    setStep((s) => Math.min(6, s + 1))
  }

  const handleBack = () => {
    setSubmitError(null)
    setErrors({})
    setStep((s) => Math.max(1, s - 1))
  }

  const handleSubmit = async () => {
    if (submitting) return
    setSubmitError(null)
    const stepErrors = validateStep(6, form)
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors)
      return
    }

    setSubmitting(true)
    try {
      const res = await authService.registerCompany({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: normalizeIndianMobile(form.phone),
        designation: form.designation.trim(),
        password: form.password,
        otpCode: form.otpCode || undefined,
        legalName: form.legalName.trim(),
        brandName: form.brandName.trim() || undefined,
        logo: form.logo || undefined,
        industry: form.industry,
        companyType: form.companyType,
        companySize: form.companySize,
        yearEstablished: form.yearEstablished ? Number(form.yearEstablished) : undefined,
        website: form.website.trim() || undefined,
        companyEmail: form.companyEmail.trim().toLowerCase(),
        companyPhone: form.companyPhone.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim() || undefined,
        city: form.city.trim(),
        state: form.state,
        pinCode: form.pinCode.trim(),
        country: form.country.trim() || 'India',
        workLocationSameAsRegistered: form.workLocationSameAsRegistered,
        workLocations: form.workLocationSameAsRegistered ? [] : form.workLocations,
        panNumber: form.panNumber.trim().toUpperCase() || undefined,
        gstNumber: form.gstNumber.trim().toUpperCase() || undefined,
        cinNumber: form.cinNumber.trim().toUpperCase() || undefined,
        tanNumber: form.tanNumber.trim().toUpperCase() || undefined,
        pfNumber: form.pfNumber.trim() || undefined,
        esiNumber: form.esiNumber.trim() || undefined,
        ptNumber: form.ptNumber.trim() || undefined,
        currentEmployees: Number(form.currentEmployees || 0),
        expectedEmployees12m: form.expectedEmployees12m
          ? Number(form.expectedEmployees12m)
          : undefined,
        departmentCount: form.departmentCount ? Number(form.departmentCount) : undefined,
        employmentTypes: form.employmentTypes,
        departments: form.departments,
        designations: form.designations,
        workingDays: form.workingDays,
        standardDailyHours: Number(form.standardDailyHours || 8),
        timeZone: form.timeZone,
        financialYearStart: form.financialYearStart,
        currency: form.currency.includes('INR') ? 'INR' : form.currency,
        attendanceMethods: form.attendanceMethods,
        leaveAnnualDays: Number(form.leaveAnnualDays || 25),
        leaveSickDays: Number(form.leaveSickDays || 10),
        leavePersonalDays: Number(form.leavePersonalDays || 5),
        payCycleType: form.payCycleType,
        payCycleFixedDay: Number(form.payCycleFixedDay || 1),
        pfApplicable: form.pfApplicable,
        esiApplicable: form.esiApplicable,
        ptApplicable: form.ptApplicable,
        tdsApplicable: form.tdsApplicable,
        enabledModules: form.enabledModules,
        currentHrTool: form.currentHrTool || undefined,
        mainGoal: form.mainGoal.trim() || undefined,
        planId: form.planId,
        referralSource: form.referralSource || undefined,
        acceptedTerms: form.acceptedTerms,
        optInUpdates: form.optInUpdates,
      })

      sessionStorage.removeItem(DRAFT_KEY)
      setSession(res.user)
      setSucceeded(true)
      setTimeout(() => {
        navigate(res.redirect || '/dashboard', { replace: true })
      }, 900)
    } catch (err) {
      setSubmitError(
        err instanceof AuthError
          ? err.message
          : 'Could not create your workspace. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const currentMeta = STEP_META[step - 1]!
  const progressPct = Math.round((step / 6) * 100)

  return (
    <AuthSplitLayout
      wide
      title={succeeded ? 'Workspace' : 'Register your'}
      highlightWord={succeeded ? 'created!' : 'company'}
      subtitle={succeeded ? 'Taking you to your new dashboard...' : currentMeta.subtitle}
      footer={
        <>
          Already have a workspace?{' '}
          <Link to="/login" className="font-semibold text-pine hover:underline">
            Sign in &rarr;
          </Link>
        </>
      }
    >
      {succeeded ? (
        <div className="flex flex-col items-center py-10 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-pine-tint text-pine">
            <CheckCircle2 size={30} />
          </div>
          <h2 className="mt-4 font-display text-[22px] font-semibold text-ink">
            {form.brandName || form.legalName} is live
          </h2>
          <p className="mt-1.5 text-[14px] text-muted">
            Your 14-day free trial and HR defaults are ready.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Progress Header */}
          <div>
            <div className="mb-2 flex items-center justify-between text-[12px] font-semibold text-muted">
              <span>
                Step {step} of 6 · <strong className="text-ink">{currentMeta.title}</strong>
              </span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-wash">
              <div
                className="h-full rounded-full bg-pine transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {/* Desktop step labels */}
            <div className="mt-3 hidden grid-cols-6 gap-1.5 sm:grid">
              {STEP_META.map((s) => (
                <button
                  key={s.num}
                  type="button"
                  disabled={s.num > step}
                  onClick={() => s.num < step && setStep(s.num)}
                  className={`rounded-lg px-2 py-1 text-left text-[11px] font-semibold transition-colors ${
                    s.num === step
                      ? 'bg-pine-tint text-pine-deep'
                      : s.num < step
                        ? 'text-pine hover:bg-wash'
                        : 'text-muted/60 cursor-default'
                  }`}
                >
                  {s.num}. {s.title}
                </button>
              ))}
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2.5 rounded-xl border border-clay/30 bg-clay-tint px-3.5 py-3 text-[13px] text-clay-deep"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p>{submitError}</p>
                {submitError.toLowerCase().includes('already exists') && (
                  <Link to="/login" className="inline-block font-semibold underline">
                    Sign in instead &rarr;
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Step Body */}
          <div className="transition-opacity duration-200">
            {step === 1 && (
              <Step1Account data={form} errors={errors} onChange={updateField} />
            )}
            {step === 2 && (
              <Step2CompanyProfile data={form} errors={errors} onChange={updateField} />
            )}
            {step === 3 && (
              <Step3AddressAndStatutory data={form} errors={errors} onChange={updateField} />
            )}
            {step === 4 && (
              <Step4WorkforceSetup data={form} errors={errors} onChange={updateField} />
            )}
            {step === 5 && (
              <Step5NeedsAndPlan data={form} errors={errors} onChange={updateField} />
            )}
            {step === 6 && (
              <Step6Review
                data={form}
                errors={errors}
                onChange={updateField}
                onJumpToStep={(target) => setStep(target)}
              />
            )}
          </div>

          {/* Wizard Navigation */}
          <div className="flex items-center justify-between gap-3 border-t border-hairline pt-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl border border-hairline-strong bg-white px-4 py-2.5 text-[13.5px] font-semibold text-ink hover:bg-wash disabled:opacity-50"
              >
                <ArrowLeft size={15} /> Back
              </button>
            ) : (
              <span />
            )}

            {step < 6 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-pine px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-pine-deep"
              >
                Next <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-pine px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-pine-deep disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {submitting ? 'Creating workspace...' : 'Create my workspace'}
              </button>
            )}
          </div>
        </div>
      )}
    </AuthSplitLayout>
  )
}


import { useState } from 'react'
import { CheckCircle2, ImagePlus, Loader2, MailCheck, Trash2 } from 'lucide-react'
import { authService, AuthError } from '@/services/authService'
import {
  COMPANY_SIZES,
  COMPANY_TYPES,
  INDUSTRIES,
  passwordStrength,
  type RegisterFormState,
} from '@/features/auth/validation/registerSchema'
import {
  FieldError,
  FieldLabel,
  PasswordField,
  SelectField,
  TextField,
} from '@/components/auth/FormFields'

type StepProps = {
  data: RegisterFormState
  errors: Record<string, string>
  onChange: <K extends keyof RegisterFormState>(key: K, value: RegisterFormState[K]) => void
}

const STRENGTH_COLORS = [
  'bg-gray-200',
  'bg-clay',
  'bg-ochre',
  'bg-emerald-500',
  'bg-pine',
]

export function Step1Account({ data, errors, onChange }: StepProps) {
  const [otpSending, setOtpSending] = useState(false)
  const [otpVerifying, setOtpVerifying] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otpInfo, setOtpInfo] = useState<string | null>(null)
  const [otpError, setOtpError] = useState<string | null>(null)

  const strength = passwordStrength(data.password)

  const handleSendOtp = async () => {
    setOtpError(null)
    setOtpInfo(null)
    if (!data.email.trim()) {
      setOtpError('Enter your work email first.')
      return
    }
    setOtpSending(true)
    try {
      const res = await authService.sendEmailOtp(data.email.trim(), data.fullName)
      setOtpSent(res.sent)
      setOtpInfo(res.message)
    } catch (err) {
      setOtpError(err instanceof AuthError ? err.message : 'Could not send code.')
    } finally {
      setOtpSending(false)
    }
  }

  const handleVerifyOtp = async () => {
    setOtpError(null)
    setOtpVerifying(true)
    try {
      const res = await authService.verifyEmailOtp(data.email.trim(), data.otpCode)
      if (res.verified) {
        onChange('otpVerified', true)
        setOtpInfo('Email verified.')
      }
    } catch (err) {
      setOtpError(err instanceof AuthError ? err.message : 'Invalid verification code.')
    } finally {
      setOtpVerifying(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="reg-fullName"
          label="Full name"
          required
          placeholder="e.g. Aditya Sharma"
          value={data.fullName}
          onChange={(e) => onChange('fullName', e.target.value)}
          error={errors.fullName}
        />
        <TextField
          id="reg-designation"
          label="Designation"
          required
          placeholder="e.g. Founder & CEO"
          value={data.designation}
          onChange={(e) => onChange('designation', e.target.value)}
          error={errors.designation}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <TextField
            id="reg-email"
            type="email"
            label="Work email"
            required
            placeholder="you@company.com"
            value={data.email}
            onChange={(e) => {
              onChange('email', e.target.value)
              if (data.otpVerified) onChange('otpVerified', false)
            }}
            error={errors.email}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {data.otpVerified ? (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-pine">
                <CheckCircle2 size={14} /> Email verified
              </span>
            ) : (
              <button
                type="button"
                disabled={otpSending}
                onClick={handleSendOtp}
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-pine hover:underline disabled:opacity-50"
              >
                {otpSending ? <Loader2 size={12} className="animate-spin" /> : <MailCheck size={13} />}
                Verify email with OTP (optional)
              </button>
            )}
          </div>
        </div>

        <TextField
          id="reg-phone"
          type="tel"
          label="Mobile number"
          required
          prefixText="+91"
          maxLength={10}
          placeholder="9876543210"
          value={data.phone}
          onChange={(e) => onChange('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
          error={errors.phone}
        />
      </div>

      {(otpSent || otpInfo || otpError) && !data.otpVerified && (
        <div className="rounded-xl border border-hairline bg-paper p-3.5">
          {otpInfo && <p className="text-[12.5px] text-muted">{otpInfo}</p>}
          {otpError && <p role="alert" className="text-[12.5px] font-medium text-clay">{otpError}</p>}
          {otpSent && (
            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={data.otpCode}
                onChange={(e) => onChange('otpCode', e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit OTP"
                className="w-36 rounded-lg border border-hairline-strong bg-white px-3 py-1.5 text-[13.5px] tracking-widest"
              />
              <button
                type="button"
                disabled={otpVerifying || data.otpCode.length < 6}
                onClick={handleVerifyOtp}
                className="rounded-lg bg-pine px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-pine-deep disabled:opacity-50"
              >
                {otpVerifying ? 'Verifying...' : 'Verify'}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <PasswordField
            id="reg-password"
            label="Password"
            required
            placeholder="Minimum 8 characters"
            value={data.password}
            onChange={(e) => onChange('password', e.target.value)}
            error={errors.password}
          />
          {data.password && (
            <div className="mt-2">
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((level) => (
                  <span
                    key={level}
                    className={`h-1 rounded-full transition-colors ${
                      strength.score >= level ? STRENGTH_COLORS[strength.score] : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1 text-[11.5px] text-muted">
                Strength: <span className="font-semibold text-ink">{strength.label}</span>
              </p>
            </div>
          )}
        </div>

        <PasswordField
          id="reg-confirmPassword"
          label="Confirm password"
          required
          placeholder="Re-enter password"
          value={data.confirmPassword}
          onChange={(e) => onChange('confirmPassword', e.target.value)}
          error={errors.confirmPassword}
        />
      </div>
    </div>
  )
}

export function Step2CompanyProfile({ data, errors, onChange }: StepProps) {
  const [logoError, setLogoError] = useState<string | null>(null)

  const handleLogoUpload = (file: File | undefined) => {
    setLogoError(null)
    if (!file) return
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml']
    if (!validTypes.includes(file.type)) {
      setLogoError('Upload a PNG, JPG, or SVG image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Logo must be 2 MB or smaller.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') onChange('logo', reader.result)
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="reg-legalName"
          label="Company legal name"
          required
          placeholder="e.g. Anu Atelier Pvt. Ltd."
          value={data.legalName}
          onChange={(e) => onChange('legalName', e.target.value)}
          error={errors.legalName}
        />
        <TextField
          id="reg-brandName"
          label="Brand / display name"
          hint="Optional"
          placeholder="e.g. Anu Atelier"
          value={data.brandName}
          onChange={(e) => onChange('brandName', e.target.value)}
        />
      </div>

      {/* Logo Upload */}
      <div>
        <FieldLabel htmlFor="reg-logo" label="Company logo" hint="PNG, JPG or SVG · Max 2 MB" />
        <div className="flex flex-wrap items-center gap-4">
          {data.logo ? (
            <div className="relative flex size-16 items-center justify-center overflow-hidden rounded-xl border border-hairline bg-paper p-1.5">
              <img src={data.logo} alt="Company logo preview" className="max-h-full max-w-full object-contain" />
            </div>
          ) : (
            <div className="flex size-16 items-center justify-center rounded-xl border border-dashed border-hairline-strong bg-paper text-muted">
              <ImagePlus size={20} />
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="reg-logo"
              className="cursor-pointer rounded-xl border border-hairline-strong bg-white px-3.5 py-2 text-[13px] font-semibold text-ink hover:bg-wash"
            >
              {data.logo ? 'Replace logo' : 'Upload logo'}
              <input
                id="reg-logo"
                type="file"
                accept="image/png,image/jpeg,image/svg+xml"
                className="sr-only"
                onChange={(e) => handleLogoUpload(e.target.files?.[0])}
              />
            </label>
            {data.logo && (
              <button
                type="button"
                onClick={() => onChange('logo', '')}
                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-clay hover:bg-clay-tint"
              >
                <Trash2 size={14} /> Remove
              </button>
            )}
          </div>
        </div>
        <FieldError message={logoError ?? undefined} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          id="reg-industry"
          label="Industry"
          required
          options={INDUSTRIES}
          value={data.industry}
          onChange={(e) => onChange('industry', e.target.value)}
          error={errors.industry}
        />
        <SelectField
          id="reg-companyType"
          label="Company type"
          required
          options={COMPANY_TYPES}
          value={data.companyType}
          onChange={(e) => onChange('companyType', e.target.value)}
          error={errors.companyType}
        />
        <SelectField
          id="reg-companySize"
          label="Company size"
          required
          options={COMPANY_SIZES}
          value={data.companySize}
          onChange={(e) => onChange('companySize', e.target.value)}
          error={errors.companySize}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="reg-yearEstablished"
          type="number"
          label="Year established"
          hint="Optional"
          placeholder="e.g. 2021"
          min={1800}
          max={2100}
          value={data.yearEstablished}
          onChange={(e) => onChange('yearEstablished', e.target.value)}
        />
        <TextField
          id="reg-website"
          type="url"
          label="Website"
          hint="Optional"
          placeholder="https://company.com"
          value={data.website}
          onChange={(e) => onChange('website', e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="reg-companyEmail"
          type="email"
          label="Company email"
          required
          placeholder="hr@company.com"
          value={data.companyEmail}
          onChange={(e) => onChange('companyEmail', e.target.value)}
          error={errors.companyEmail}
        />
        <TextField
          id="reg-companyPhone"
          type="tel"
          label="Company phone"
          required
          placeholder="0522-4001234 or 9876543210"
          value={data.companyPhone}
          onChange={(e) => onChange('companyPhone', e.target.value)}
          error={errors.companyPhone}
        />
      </div>
    </div>
  )
}


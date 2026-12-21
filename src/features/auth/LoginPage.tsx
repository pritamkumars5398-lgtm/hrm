import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { AlertCircle, ArrowRight, Building2, Check, Loader2 } from 'lucide-react'
import AuthSplitLayout from '@/components/auth/AuthSplitLayout'
import { PasswordField, TextField } from '@/components/auth/FormFields'
import { AuthError, authService, type User } from '@/services/authService'
import { useAuthStore } from './store/authStore'
import GoogleButton from './components/GoogleButton'
import GoogleSignInDialog from './components/GoogleSignInDialog'
import { useGoogleSignIn } from './hooks/useGoogleSignIn'
import { hasGoogleOAuth } from '@/config/env'

type LoginForm = {
  email: string
  password: string
  rememberMe: boolean
}

function safeNextPath(raw: string | null): string {
  if (raw && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw
  }
  return '/dashboard'
}

export default function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPath = safeNextPath(searchParams.get('next'))
  const sessionExpired = searchParams.get('reason') === 'expired'

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const existingUser = useAuthStore((s) => s.user)
  const setSession = useAuthStore((s) => s.setSession)
  const setActiveOrg = useAuthStore((s) => s.setActiveOrg)

  const [formError, setFormError] = useState<string | null>(null)
  const [googleOpen, setGoogleOpen] = useState(false)
  const [pickerUser, setPickerUser] = useState<User | null>(null)

  const { signIn } = useGoogleSignIn({
    onSuccess: (user) => enter(user),
    onError: (msg) => setFormError(msg),
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    defaultValues: { email: '', password: '', rememberMe: true },
  })

  const existingHasOrg = Boolean(
    existingUser?.activeOrganizationId ||
      existingUser?.organizationId ||
      (existingUser?.memberships && existingUser.memberships.length > 0),
  )
  if (isAuthenticated && existingHasOrg && !pickerUser) {
    return <Navigate to={nextPath} replace />
  }

  const enter = (user: User) => {
    setSession(user)
    const memberships = user.memberships ?? []
    if (memberships.length > 1) {
      setPickerUser(user)
      return
    }
    const hasOrg = Boolean(user.organizationId || memberships.length > 0)
    navigate(hasOrg ? nextPath : '/onboarding', { replace: true })
  }

  const chooseWorkspace = (organizationId: string) => {
    setActiveOrg(organizationId)
    navigate(nextPath, { replace: true })
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const user = await authService.login({
        email: values.email.trim(),
        password: values.password,
        rememberMe: values.rememberMe,
      })
      enter(user)
    } catch (err) {
      setFormError(
        err instanceof AuthError ? err.message : 'Network error. Please try again.',
      )
    }
  })

  if (pickerUser && pickerUser.memberships && pickerUser.memberships.length > 1) {
    return (
      <AuthSplitLayout
        title="Choose your"
        highlightWord="workspace"
        subtitle="Your account belongs to multiple companies. Pick the one you want to open."
      >
        <div className="space-y-3">
          {pickerUser.memberships.map((m) => (
            <button
              key={m.organizationId}
              type="button"
              onClick={() => chooseWorkspace(m.organizationId)}
              className="flex w-full items-center justify-between rounded-xl border border-hairline bg-paper px-4 py-3.5 text-left transition-colors hover:border-pine hover:bg-pine-tint/40"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-pine-tint text-pine">
                  <Building2 size={18} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-ink">
                    {m.organizationName || m.organizationId}
                  </p>
                  <p className="truncate text-[12px] text-muted">{m.jobTitle || 'Member'}</p>
                </div>
              </div>
              <Check size={16} className="text-pine shrink-0" />
            </button>
          ))}
        </div>
      </AuthSplitLayout>
    )
  }

  return (
    <AuthSplitLayout
      title="Welcome"
      highlightWord="back"
      subtitle="Sign in to your Keystone workspace and pick up where you left off."
      footer={
        <>
          Need a company workspace?{' '}
          <Link to="/request-access" className="font-semibold text-pine hover:underline">
            Request access &rarr;
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        <GoogleButton
          label="Continue with Google"
          disabled={isSubmitting}
          onClick={() => {
            if (hasGoogleOAuth) signIn()
            else setGoogleOpen(true)
          }}
        />

        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-hairline" />
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted">
            or
          </span>
          <span className="h-px flex-1 bg-hairline" />
        </div>

        {(formError || sessionExpired) && (
          <div
            role="alert"
            aria-live="polite"
            className="flex gap-2.5 rounded-xl border border-clay/30 bg-clay-tint px-3.5 py-3 text-[13px] text-clay-deep"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <p>{formError || 'Session expired, sign in again.'}</p>
          </div>
        )}

        <form onSubmit={onSubmit} noValidate autoComplete="off" className="space-y-4">
          <TextField
            id="login-email"
            type="email"
            label="Work email"
            required
            autoComplete="off"
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register('email', {
              required: 'Enter your work email.',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid work email.' },
            })}
          />

          <div>
            <PasswordField
              id="login-password"
              label="Password"
              required
              autoComplete="new-password"
              placeholder="Enter your password"
              error={errors.password?.message}
              {...register('password', { required: 'Enter your password.' })}
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-muted">
                <input
                  type="checkbox"
                  className="size-3.5 accent-pine"
                  {...register('rememberMe')}
                />
                Remember me
              </label>
              <Link
                to="/forgot-password"
                className="text-[12.5px] font-semibold text-pine hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pine px-4 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-pine-deep disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      </div>

      <GoogleSignInDialog
        open={googleOpen}
        onClose={() => setGoogleOpen(false)}
        onSignedIn={enter}
      />
    </AuthSplitLayout>
  )
}

import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import AuthSplitLayout from '@/components/auth/AuthSplitLayout'
import { PasswordField } from '@/components/auth/FormFields'
import { authService, AuthError } from '@/services/authService'
import { useAuthStore } from './store/authStore'

type ResetForm = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const user = useAuthStore((s) => s.user)
  const setSession = useAuthStore((s) => s.setSession)

  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  // If neither a reset ?token= nor a logged-in temporary-password user is present, redirect.
  if (!token && !user?.requiresPasswordReset) {
    return <Navigate to={user ? '/dashboard' : '/login'} replace />
  }

  const newPasswordValue = watch('newPassword')

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      if (token) {
        await authService.resetPasswordWithToken(token, values.newPassword)
        setDone(true)
        setTimeout(() => navigate('/login', { replace: true }), 1200)
        return
      }

      if (user) {
        await authService.changePassword({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        })
        setSession({ ...user, requiresPasswordReset: false } as never)
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(
        err instanceof AuthError ? err.message : 'Something went wrong. Please try again.',
      )
    }
  })

  return (
    <AuthSplitLayout
      title="Set a new"
      highlightWord="password"
      subtitle={
        token
          ? 'Choose a strong password for your Keystone account.'
          : 'For security, update your temporary password before entering your workspace.'
      }
      footer={
        <Link to="/login" className="font-semibold text-pine hover:underline">
          Back to sign in &rarr;
        </Link>
      }
    >
      {done ? (
        <div className="flex flex-col items-center py-6 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-pine-tint text-pine">
            <CheckCircle2 size={24} />
          </div>
          <p className="mt-3 text-[14px] font-semibold text-ink">
            Password updated! Redirecting to sign in...
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="flex gap-2.5 rounded-xl border border-clay/30 bg-clay-tint px-3.5 py-3 text-[13px] text-clay-deep"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {!token && (
            <PasswordField
              id="reset-current"
              label="Temporary password"
              required
              error={errors.currentPassword?.message}
              {...register('currentPassword', {
                required: 'Enter your temporary password.',
              })}
            />
          )}

          <PasswordField
            id="reset-new"
            label="New password"
            required
            placeholder="Minimum 8 characters"
            error={errors.newPassword?.message}
            {...register('newPassword', {
              required: 'Enter a new password.',
              minLength: { value: 8, message: 'Password must be at least 8 characters.' },
            })}
          />

          <PasswordField
            id="reset-confirm"
            label="Confirm new password"
            required
            placeholder="Re-enter new password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              required: 'Confirm your new password.',
              validate: (val) => val === newPasswordValue || 'Passwords do not match.',
            })}
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pine px-4 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-pine-deep disabled:opacity-60"
          >
            {isSubmitting && <Loader2 size={16} className="animate-spin" />}
            {isSubmitting ? 'Updating...' : 'Update password'}
          </button>
        </form>
      )}
    </AuthSplitLayout>
  )
}

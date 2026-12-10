import { useEffect, useRef, useCallback } from 'react'
import { env, hasGoogleOAuth } from '@/config/env'
import { AuthError, type User } from '@/services/authService'

type UseGoogleSignInOptions = {
  onSuccess: (user: User) => void
  onError?: (message: string) => void
}

/**
 * Initialises the GIS SDK once `window.google` is ready (including when the
 * async `gsi/client` script finishes loading after React mounts on live URLs)
 * and returns a `signIn()` function that opens the Google account chooser.
 */
export function useGoogleSignIn({ onSuccess, onError }: UseGoogleSignInOptions) {
  const onSuccessRef = useRef(onSuccess)
  onSuccessRef.current = onSuccess
  const onErrorRef = useRef(onError)
  onErrorRef.current = onError

  const initialized = useRef(false)

  const ensureInitialized = useCallback((): boolean => {
    if (!hasGoogleOAuth || !window.google?.accounts?.id) return false
    if (initialized.current) return true

    initialized.current = true
    window.google.accounts.id.initialize({
      client_id: env.googleClientId!,
      callback: async (response) => {
        try {
          const { authService } = await import('@/services/authService')
          const user = await authService.loginWithGoogle({ credential: response.credential })
          onSuccessRef.current(user)
        } catch (error) {
          const msg =
            error instanceof AuthError
              ? error.message
              : 'Google sign-in failed. Please try again.'
          onErrorRef.current?.(msg)
        }
      },
      cancel_on_tap_outside: true,
    })
    return true
  }, [])

  useEffect(() => {
    if (!hasGoogleOAuth) return
    if (ensureInitialized()) return

    // Poll briefly while the async Google GSI script finishes loading
    const timer = window.setInterval(() => {
      if (ensureInitialized()) {
        window.clearInterval(timer)
      }
    }, 200)

    return () => window.clearInterval(timer)
  }, [ensureInitialized])

  /** Call this from your button's onClick to open the Google account chooser. */
  const signIn = useCallback(() => {
    if (!hasGoogleOAuth) return
    if (!ensureInitialized() || !window.google?.accounts?.id) {
      onErrorRef.current?.('Google Sign-In is still loading. Please try again in a moment.')
      return
    }
    window.google.accounts.id.prompt()
  }, [ensureInitialized])

  return { signIn }
}

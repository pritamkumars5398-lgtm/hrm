import { hasBackend } from '@/config/env'
import { apiClient, apiErrorMessage } from './apiClient'
import { DEMO_PASSWORD, mockUsers, type Role, type User } from '@/mock/mockUsers'

export type { Role, User }

export type SignupPayload = {
  fullName: string
  email: string
  password: string
}

export type LoginPayload = {
  email: string
  password: string
  rememberMe?: boolean
}

export type WorkLocationInput = {
  name?: string
  addressLine1: string
  addressLine2?: string
  city: string
  state: string
  pinCode: string
  country?: string
}

export type RegisterCompanyPayload = {
  fullName: string
  email: string
  phone: string
  designation: string
  password: string
  otpCode?: string
  legalName: string
  brandName?: string
  logo?: string
  industry: string
  companyType: string
  companySize: string
  yearEstablished?: number
  website?: string
  companyEmail: string
  companyPhone: string
  addressLine1: string
  addressLine2?: string
  city: string
  state: string
  pinCode: string
  country?: string
  workLocationSameAsRegistered?: boolean
  workLocations?: WorkLocationInput[]
  panNumber?: string
  gstNumber?: string
  cinNumber?: string
  tanNumber?: string
  pfNumber?: string
  esiNumber?: string
  ptNumber?: string
  currentEmployees: number
  expectedEmployees12m?: number
  departmentCount?: number
  employmentTypes?: string[]
  departments?: string[]
  designations?: string[]
  workingDays?: string[]
  standardDailyHours?: number
  timeZone?: string
  financialYearStart?: string
  currency?: string
  attendanceMethods?: string[]
  leaveAnnualDays?: number
  leaveSickDays?: number
  leavePersonalDays?: number
  payCycleType?: 'FIXED' | 'RANGE'
  payCycleFixedDay?: number
  pfApplicable?: boolean
  esiApplicable?: boolean
  ptApplicable?: boolean
  tdsApplicable?: boolean
  enabledModules?: string[]
  currentHrTool?: string
  mainGoal?: string
  planId?: 'silver' | 'gold' | 'platinum'
  referralSource?: string
  acceptedTerms: boolean
  optInUpdates?: boolean
}

/**
 * Stands in for the profile Google returns after a successful OAuth exchange.
 * `credential` is only used by the simulated (no-client-ID) path — the real
 * path receives a signed id_token from the GIS SDK and sends it straight to
 * the backend without this type being involved.
 */
export type GoogleAccount = {
  email: string
  name: string
  /** Prototype-only hint shown in the simulated chooser. */
  note: string
}

/** Thrown for expected, displayable failures — a wrong password, a taken email. */
export class AuthError extends Error {}

const LATENCY_MS = 700
const delay = () => new Promise((r) => setTimeout(r, LATENCY_MS))

/** Session users the mock demo creates at runtime, alongside the seeded ones. */
const runtimeUsers: User[] = []

const findByEmail = (email: string) =>
  [...mockUsers, ...runtimeUsers].find((u) => u.email.toLowerCase() === email.trim().toLowerCase())

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0]![0]!
  const last = parts.length > 1 ? parts[parts.length - 1]![0] : ''
  return (first + last).toUpperCase()
}

/**
 * Talks to the NestJS auth module when VITE_API_BASE_URL is set, and falls back
 * to mock data when it is not — so the Vercel demo runs with no backend at all,
 * while local development runs against the real thing. Components never know
 * which path they got (§9).
 */
export const authService = {
  async login(payload: LoginPayload): Promise<User> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<User>('/auth/login', payload)
        return data
      } catch (error) {
        throw new AuthError(
          apiErrorMessage(error, 'Invalid email or password.'),
        )
      }
    }

    await delay()
    const user = findByEmail(payload.email)
    // Deliberately identical message for unknown-email and wrong-password —
    // telling an attacker which one was wrong is an account-enumeration leak.
    if (!user || user.password !== payload.password) {
      throw new AuthError('That email and password combination does not match an account.')
    }
    return user
  },

  async registerCompany(payload: RegisterCompanyPayload): Promise<{
    user: User
    organization: Record<string, unknown>
    redirect: string
  }> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<{
          user: User
          organization: Record<string, unknown>
          redirect: string
        }>('/auth/register', payload)
        return data
      } catch (error) {
        throw new AuthError(
          apiErrorMessage(error, 'We could not register your workspace. Please try again.'),
        )
      }
    }

    await delay()
    if (findByEmail(payload.email)) {
      throw new AuthError('An account with this email already exists. Sign in instead.')
    }
    const orgId = `org-${crypto.randomUUID().slice(0, 8)}`
    const user: User = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      organizationId: orgId,
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      name: payload.fullName.trim(),
      jobTitle: payload.designation.trim(),
      role: 'OWNER',
      avatarInitials: initialsOf(payload.fullName),
      memberships: [
        {
          id: `mem-${crypto.randomUUID().slice(0, 8)}`,
          userId: '',
          organizationId: orgId,
          organizationName: payload.brandName?.trim() || payload.legalName.trim(),
          jobTitle: payload.designation.trim(),
          permissions: ['*'],
        },
      ],
    }
    runtimeUsers.push(user)
    return { user, organization: { id: orgId, name: payload.legalName }, redirect: '/dashboard' }
  },

  async sendEmailOtp(email: string, name?: string): Promise<{
    sent: boolean
    otpRequired: boolean
    message: string
  }> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<{
          sent: boolean
          otpRequired: boolean
          message: string
        }>('/auth/send-otp', { email, name })
        return data
      } catch (error) {
        throw new AuthError(apiErrorMessage(error, 'Could not send verification code.'))
      }
    }
    await delay()
    return {
      sent: false,
      otpRequired: false,
      message: 'OTP email service is not enabled in offline mode.',
    }
  },

  async verifyEmailOtp(email: string, code: string): Promise<{ verified: boolean }> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<{ verified: boolean }>('/auth/verify-otp', {
          email,
          code,
        })
        return data
      } catch (error) {
        throw new AuthError(apiErrorMessage(error, 'Invalid or expired verification code.'))
      }
    }
    await delay()
    return { verified: code.trim().length === 6 }
  },

  async resetPasswordWithToken(token: string, newPassword: string): Promise<void> {
    if (hasBackend) {
      try {
        await apiClient.post('/auth/reset-password', { token, newPassword })
        return
      } catch (error) {
        throw new AuthError(apiErrorMessage(error, 'Reset link is invalid or has expired.'))
      }
    }
    await delay()
  },

  async signup(payload: SignupPayload): Promise<User> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<User>('/auth/signup', payload)
        return data
      } catch (error) {
        throw new AuthError(apiErrorMessage(error, 'We could not create your account.'))
      }
    }

    await delay()
    if (findByEmail(payload.email)) {
      throw new AuthError('An account with this email already exists. Try signing in instead.')
    }

    // The person who signs up owns the company they are about to create (§11.2).
    // organizationId stays null until the Company Details step.
    const user: User = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      organizationId: null,
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      name: payload.fullName.trim(),
      jobTitle: '',
      role: 'OWNER',
      avatarInitials: initialsOf(payload.fullName),
    }

    runtimeUsers.push(user)
    return user
  },

  /**
   * Real GIS flow: receives a signed id_token `credential` from the GIS SDK
   * and sends it straight to the backend, which verifies it against Google's
   * public JWKS. The email/name the server trusts are extracted server-side.
   *
   * Simulated flow (no VITE_GOOGLE_CLIENT_ID): receives a GoogleAccount from
   * the fake chooser dialog and sends email+name directly — this is only safe
   * because the simulated flow never runs against real credentials.
   */
  async loginWithGoogle(params: { credential: string } | GoogleAccount): Promise<User> {
    if (hasBackend) {
      try {
        // Both paths hit the same endpoint. The real path sends { credential };
        // the simulated path sends { email, name } for the mock backend handler.
        const body =
          'credential' in params
            ? { credential: params.credential }
            : { email: params.email, name: params.name }
        const { data } = await apiClient.post<User>('/auth/google', body)
        return data
      } catch (error) {
        throw new AuthError(apiErrorMessage(error, 'Google Sign-In failed.'))
      }
    }

    // Mock path (no backend configured) — simulated chooser only.
    if (!('credential' in params)) {
      await delay()
      const existing = findByEmail(params.email)
      if (existing) return existing

      const user: User = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        organizationId: null,
        email: params.email.trim().toLowerCase(),
        password: '',
        name: params.name,
        jobTitle: '',
        role: 'OWNER',
        avatarInitials: initialsOf(params.name),
      }
      runtimeUsers.push(user)
      return user
    }

    throw new AuthError('Google Sign-In requires the backend to be running.')
  },

  /**
   * Requires the current password even though you are already signed in — it
   * stops someone at an unlocked laptop from silently taking the account over.
   */
  async changePassword(payload: {
    currentPassword: string
    newPassword: string
  }): Promise<void> {
    if (hasBackend) {
      try {
        await apiClient.post('/auth/change-password', payload)
        return
      } catch (error) {
        throw new AuthError(apiErrorMessage(error, 'We could not change your password.'))
      }
    }

    await delay()
    throw new AuthError('Changing your password needs the backend running.')
  },

  /** Restores the session from the httpOnly cookie on a page refresh. */
  async me(): Promise<User | null> {
    if (!hasBackend) return null

    try {
      const { data } = await apiClient.get<User>('/auth/me')
      return data
    } catch {
      // 401 simply means "not signed in" — not an error worth surfacing.
      return null
    }
  },

  async logout(): Promise<void> {
    if (hasBackend) {
      try {
        await apiClient.post('/auth/logout')
      } catch {
        // Even if the call fails, the client clears its own session below.
      }
    }
  },

  /**
   * Resolves whether or not the email exists — confirming which addresses have
   * accounts would be the same enumeration leak `login` avoids.
   *
   * No email is sent in this phase (§11.3 — no SMTP), so a matching account
   * hands back a mock link to keep the flow demoable.
   */
  async requestPasswordReset({ email }: { email: string }): Promise<{ resetLink: string | null; message?: string }> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<{ ok: boolean; message: string }>(
          '/auth/forgot-password',
          { email },
        )
        return { resetLink: null, message: data.message }
      } catch (error) {
        throw new AuthError(
          apiErrorMessage(error, 'Could not process password reset request.'),
        )
      }
    }

    await delay()

    const user = findByEmail(email)
    if (!user) return { resetLink: null }

    const token = crypto.randomUUID()
    return { resetLink: `${window.location.origin}/reset-password?token=${token}` }
  },

  /** The accounts the simulated chooser offers. Not a real Google session. */
  getSimulatedGoogleAccounts(): GoogleAccount[] {
    return [
      { email: 'owner@demo.com', name: 'Priya Nair', note: 'Existing Owner account' },
      { email: 'hr@demo.com', name: 'Marta Lindqvist', note: 'Existing HR account' },
      { email: 'ada@newco.com', name: 'Ada Lovelace', note: 'New — creates a workspace' },
    ]
  },

  getDemoCredentials() {
    return {
      password: DEMO_PASSWORD,
      accounts: mockUsers.map((u) => ({ email: u.email, role: u.role, name: u.name })),
    }
  },
}

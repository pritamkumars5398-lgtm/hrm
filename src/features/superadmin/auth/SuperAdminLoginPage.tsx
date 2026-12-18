import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Shield,
  Sparkles,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Building,
  KeyRound,
  X,
} from 'lucide-react';
import Logo from '@/shared/components/Logo';
import { useSuperAdminAuthStore } from './superAdminAuthStore';

export default function SuperAdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, verify2FA, forgotPassword, isLoading } = useSuperAdminAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 2FA state
  const [requires2FA, setRequires2FA] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [totpCode, setTotpCode] = useState('');

  // Forgot password modal
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/superadmin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    try {
      const res = await login(email, password);
      if (res.requires2FA && res.tempToken) {
        setRequires2FA(true);
        setTempToken(res.tempToken);
        return;
      }

      const user = res.user;
      if (user) {
        if (user.role === 'support') {
          navigate('/superadmin/support', { replace: true });
        } else if (user.role === 'billing') {
          navigate('/superadmin/subscriptions', { replace: true });
        } else {
          navigate(from === '/superadmin/login' ? '/superadmin' : from, { replace: true });
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to sign in. Please verify your credentials.');
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!totpCode.trim()) {
      setErrorMessage('Please enter your 6-digit authentication code.');
      return;
    }

    try {
      const user = await verify2FA(tempToken, totpCode.trim());
      if (user.role === 'support') {
        navigate('/superadmin/support', { replace: true });
      } else if (user.role === 'billing') {
        navigate('/superadmin/subscriptions', { replace: true });
      } else {
        navigate(from === '/superadmin/login' ? '/superadmin' : from, { replace: true });
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid two-factor authentication code.');
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotSuccess(null);

    if (!forgotEmail.trim()) {
      setForgotError('Please enter your administrator email address.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await forgotPassword(forgotEmail);
      setForgotSuccess(res.message);
    } catch (err: any) {
      setForgotError(err.message || 'Could not send reset link.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-paper text-ink font-sans antialiased">
      {/* ── LEFT PANEL: AUTH FORM (Off-White) ── */}
      <div className="w-full lg:w-[50%] xl:w-[46%] min-h-screen flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        {/* Top Logo / Link back to tenant portal */}
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2">
            <Logo />
            <span className="text-[11px] font-bold uppercase tracking-widest text-pine bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full ml-1">
              SuperAdmin
            </span>
          </Link>
          <Link
            to="/login"
            className="text-xs font-medium text-muted hover:text-ink transition-colors"
          >
            ← Company Login
          </Link>
        </div>

        {/* Center: Login Form */}
        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="mb-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-semibold uppercase tracking-wider mb-3">
              <KeyRound className="w-3.5 h-3.5 text-gold" />
              Platform Staff Portal
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
              Welcome back
            </h1>
            <p className="text-sm text-muted mt-2">
              Sign in with your Keystone platform owner or staff credentials to manage companies, plans, and revenue.
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMessage}</div>
            </motion.div>
          )}

          {requires2FA ? (
            <form onSubmit={handle2FASubmit} className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
                <Shield className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm text-ink mb-0.5">Two-Factor Authentication Required</div>
                  <div className="text-muted">Enter the 6-digit security code from your authenticator app or an 8-character backup code.</div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                  Authentication Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="123456 or XXXX-XXXX"
                    autoFocus
                    required
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-hairline bg-white text-base tracking-widest font-mono text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pine to-pine hover:from-[#4aa076] hover:to-pine-deep text-white font-semibold text-sm shadow-[#3A8A55]/20 transition-all disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Verifying code...</span>
                  </>
                ) : (
                  <>
                    <span>Verify & Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setRequires2FA(false);
                  setTotpCode('');
                  setErrorMessage(null);
                }}
                className="w-full py-2 text-center text-xs text-muted hover:text-ink transition-colors"
              >
                ← Back to password login
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Field */}
              <div>
                <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@keystonehrm.com"
                    autoComplete="email"
                    required
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-hairline bg-white text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine transition-all"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-ink uppercase tracking-wider">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotError(null);
                      setForgotSuccess(null);
                      setForgotEmail(email);
                      setShowForgotModal(true);
                    }}
                    className="text-xs font-medium text-pine hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full h-11 pl-10 pr-11 rounded-xl border border-hairline bg-white text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pine to-pine hover:from-[#4aa076] hover:to-pine-deep text-white font-semibold text-sm shadow-[#3A8A55]/20 transition-all disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Verifying credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in to Keystone</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Quick Credential Hint for Dev / Review */}
          <div className="mt-8 pt-6 border-t border-hairline text-xs text-muted">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-ink">Default Seeding (Click to autofill):</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('owner@keystonehrm.com');
                  setPassword('SuperAdmin123!');
                  setErrorMessage(null);
                }}
                className="p-2 rounded-lg bg-white border border-hairline hover:border-pine hover:bg-emerald-50/50 text-left transition-all cursor-pointer group"
              >
                <div className="font-semibold text-[11px] text-ink group-hover:text-pine">Owner</div>
                <div className="text-[10px] text-muted font-mono truncate">owner@keystonehrm.com</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('support@keystonehrm.com');
                  setPassword('Support123!');
                  setErrorMessage(null);
                }}
                className="p-2 rounded-lg bg-white border border-hairline hover:border-pine hover:bg-emerald-50/50 text-left transition-all cursor-pointer group"
              >
                <div className="font-semibold text-[11px] text-ink group-hover:text-pine">Support</div>
                <div className="text-[10px] text-muted font-mono truncate">support@keystonehrm.com</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('billing@keystonehrm.com');
                  setPassword('Billing123!');
                  setErrorMessage(null);
                }}
                className="p-2 rounded-lg bg-white border border-hairline hover:border-pine hover:bg-emerald-50/50 text-left transition-all cursor-pointer group"
              >
                <div className="font-semibold text-[11px] text-ink group-hover:text-pine">Billing</div>
                <div className="text-[10px] text-muted font-mono truncate">billing@keystonehrm.com</div>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-xs text-muted flex items-center justify-between pt-4 border-t border-hairline">
          <span>© 2026 Keystone HRM Platform Ltd.</span>
          <span className="text-[11px] font-mono text-muted/70">v2.4.0-superadmin</span>
        </div>
      </div>

      {/* ── RIGHT PANEL: DEEP-GREEN ILLUSTRATION PANEL ── */}
      <div className="hidden lg:flex flex-1 relative bg-gradient-to-br from-pine-deep via-pine-deep to-pine-deep text-white overflow-hidden p-12 xl:p-16 flex-col justify-between select-none">
        {/* Background glow & accents */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-pine/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gold/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header Badge */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-medium text-emerald-200">
            <span className="w-2 h-2 rounded-full bg-pine animate-pulse" />
            <span className="tracking-wide">Platform Owner Console</span>
          </div>
          <div className="text-xs font-mono text-white/50 tracking-wider">
            FLEET CONTROLLER
          </div>
        </div>

        {/* Center Showcase Headline & Floating Cards */}
        <div className="relative z-10 my-auto max-w-lg py-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/20 border border-gold/40 text-[#f5d98b] text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5 text-gold" />
            Multi-Tenant SaaS Spine
          </div>

          <h2 className="font-display text-4xl xl:text-5xl font-extrabold leading-[1.15] text-white tracking-tight">
            Run every company from one console.
          </h2>

          <p className="mt-5 text-base text-white/75 leading-relaxed font-light">
            Companies, subscriptions, support and revenue — connected, accurate, and always in sync.
          </p>

          {/* Floating Glass Stats Card */}
          <div className="mt-10 p-5 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Active Tenants</div>
                  <div className="text-xs text-white/60">Live across 12 regions</div>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                100% Isolated
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1 text-center">
              <div className="bg-white/5 p-2.5 rounded-xl border border-white/10">
                <div className="text-lg font-bold font-display text-white">₹31.2L</div>
                <div className="text-[10px] text-white/60 uppercase tracking-wider mt-0.5">MRR</div>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl border border-white/10">
                <div className="text-lg font-bold font-display text-emerald-300">99.99%</div>
                <div className="text-[10px] text-white/60 uppercase tracking-wider mt-0.5">Uptime</div>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl border border-white/10">
                <div className="text-lg font-bold font-display text-gold">0.1s</div>
                <div className="text-[10px] text-white/60 uppercase tracking-wider mt-0.5">Sync Latency</div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Testimonial / Architecture Note */}
        <div className="relative z-10 pt-4 flex items-center gap-4 text-xs text-white/60">
          <Shield className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>Strict cryptographic session tokens, rate limiting, and server-side RBAC guard enforcement.</span>
        </div>
      </div>

      {/* ── FORGOT PASSWORD MODAL ── */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white rounded-2xl border border-hairline shadow-2xl p-6 sm:p-8"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-pine flex items-center justify-center border border-emerald-100">
                <KeyRound className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-muted hover:text-ink p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h3 className="font-display text-xl font-bold text-ink">
              Reset Admin Password
            </h3>
            <p className="text-sm text-muted mt-1 mb-5">
              Enter your platform administrator email. A secure password reset link will be dispatched immediately.
            </p>

            {forgotSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{forgotSuccess}</div>
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                {forgotError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                    Platform Email
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="owner@keystonehrm.com"
                    required
                    className="w-full h-11 px-3.5 rounded-xl border border-hairline bg-white text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
                  />
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 rounded-xl text-sm font-medium text-muted hover:bg-paper"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2 rounded-xl bg-pine text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50"
                  >
                    {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}

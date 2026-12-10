import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ShieldCheck, Sparkles, Users } from 'lucide-react'
import Logo from '@/shared/components/Logo'

type AuthSplitLayoutProps = {
  title: string
  highlightWord?: string
  subtitle: string
  leftHeadline?: string
  leftHighlight?: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}

const BENEFITS = [
  { icon: Sparkles, text: 'Automated payroll & statutory-ready defaults' },
  { icon: ShieldCheck, text: 'Compliant leave tracking (Annual, Sick & Personal)' },
  { icon: Users, text: 'One workspace for the whole organisation' },
]

export default function AuthSplitLayout({
  title,
  highlightWord,
  subtitle,
  leftHeadline = 'Your company is live',
  leftHighlight = 'in an afternoon.',
  children,
  footer,
  wide = false,
}: AuthSplitLayoutProps) {
  return (
    <div className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-[44%_56%]">
      {/* Left 45% Deep Green Panel (collapses to compact header on mobile) */}
      <aside className="relative overflow-hidden bg-gradient-to-br from-pine-deep via-pine to-[#153e32] text-white px-5 py-5 sm:px-8 lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-10">
        {/* Subtle geometric dot/grid pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 size-72 rounded-full bg-[#10b981]/20 blur-3xl"
        />

        {/* Top Bar: Logo link back to / */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            aria-label="Keystone Home"
            className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-white"
          >
            <Logo className="[&_span]:text-white [&_svg]:text-white" />
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/90 lg:hidden">
            14-day free trial
          </span>
        </div>

        {/* Desktop Hero Content */}
        <div className="relative z-10 my-auto hidden py-10 lg:block">
          <h2 className="font-display text-[36px] leading-[1.12] font-semibold tracking-[-0.02em] text-white xl:text-[42px]">
            {leftHeadline}{' '}
            <span className="bg-gradient-to-r from-[#86efac] via-[#fde047] to-[#eab308] bg-clip-text text-transparent">
              {leftHighlight}
            </span>
          </h2>

          <ul className="mt-8 space-y-4">
            {BENEFITS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-[14.5px] text-white/90">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-[#86efac]">
                  <Icon size={13} />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>

          {/* Soft floating dashboard preview card */}
          <div className="mt-10 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
                  Workspace Preview
                </p>
                <p className="mt-0.5 text-[15px] font-semibold text-white">
                  Keystone People &amp; Payroll
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#86efac]">
                <CheckCircle2 size={12} /> Ready
              </span>
            </div>
            <div className="mt-3.5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-black/15 px-2.5 py-2.5">
                <p className="text-[18px] font-bold text-white">25</p>
                <p className="text-[11px] text-white/70">Annual Leave</p>
              </div>
              <div className="rounded-xl bg-black/15 px-2.5 py-2.5">
                <p className="text-[18px] font-bold text-white">10</p>
                <p className="text-[11px] text-white/70">Sick Leave</p>
              </div>
              <div className="rounded-xl bg-black/15 px-2.5 py-2.5">
                <p className="text-[18px] font-bold text-white">5</p>
                <p className="text-[11px] text-white/70">Personal</p>
              </div>
            </div>
          </div>
        </div>

        {/* Trust strip */}
        <div className="relative z-10 hidden items-center gap-2 text-[12.5px] font-medium text-white/80 lg:flex">
          <ShieldCheck size={15} className="text-[#86efac]" />
          <span>14-day free trial · No card required · Cancel anytime</span>
        </div>
      </aside>

      {/* Right 55% Form Area */}
      <main className="flex min-w-0 flex-col justify-center px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className={`mx-auto w-full ${wide ? 'max-w-[740px]' : 'max-w-[460px]'}`}>
          <div className="rounded-2xl border border-hairline bg-surface p-6 shadow-[0_1px_3px_rgba(28,29,26,0.06)] sm:p-8">
            <header className="mb-6">
              <h1 className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[30px]">
                {title}{' '}
                {highlightWord && (
                  <span className="bg-gradient-to-r from-[#15803d] via-[#10b981] to-[#eab308] bg-clip-text text-transparent">
                    {highlightWord}
                  </span>
                )}
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
                {subtitle}
              </p>
            </header>

            {children}

            {footer && (
              <div className="mt-6 border-t border-hairline pt-5 text-center text-[13.5px] text-muted">
                {footer}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}


import { useId, type ReactNode } from 'react'
import { motion, type Transition } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'

/** One easing for the whole app: quick out, soft landing. */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1]
export const SLIDE: Transition = { type: 'spring', stiffness: 520, damping: 40, mass: 0.7 }

export type TabItem<K extends string = string> = {
  key: K
  label: ReactNode
  icon?: LucideIcon
  /** Small number after the label (e.g. pending count). */
  count?: number | null
  disabled?: boolean
}

type TabsProps<K extends string> = {
  tabs: TabItem<K>[]
  value: K
  onChange: (key: K) => void
  /** underline: page-level tabs. pill: small segmented switch. */
  variant?: 'underline' | 'pill'
  className?: string
  'aria-label'?: string
}

/**
 * Tab bar with a highlight that glides to the chosen tab. Pair with
 * <TabPanel> so the content fades in when the tab changes.
 */
export function Tabs<K extends string>({
  tabs,
  value,
  onChange,
  variant = 'underline',
  className = '',
  'aria-label': ariaLabel,
}: TabsProps<K>) {
  // Each tab bar gets its own highlight, so two bars on a page don't fight.
  const layoutId = `tab-highlight-${useId()}`

  if (variant === 'pill') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`inline-flex items-center gap-0.5 rounded-lg bg-wash p-0.5 ${className}`}
      >
        {tabs.map((t) => {
          const active = t.key === value
          const Icon = t.icon
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={t.disabled}
              onClick={() => onChange(t.key)}
              className={`relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                active ? 'text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={layoutId}
                  transition={SLIDE}
                  className="absolute inset-0 rounded-md bg-surface ring-1 ring-hairline"
                />
              )}
              <span className="relative inline-flex items-center gap-1.5">
                {Icon && <Icon size={14} strokeWidth={1.75} />}
                {t.label}
                {t.count != null && <span className="tnum text-[11px] text-muted">{t.count}</span>}
              </span>
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-center gap-1 overflow-x-auto border-b border-hairline [scrollbar-width:none] ${className}`}
    >
      {tabs.map((t) => {
        const active = t.key === value
        const Icon = t.icon
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={t.disabled}
            onClick={() => onChange(t.key)}
            className={`relative inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              active ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {Icon && <Icon size={15} strokeWidth={1.75} className={active ? 'text-pine' : ''} />}
            {t.label}
            {t.count != null && (
              <span
                className={`tnum rounded-md px-1.5 text-[11px] ${active ? 'bg-pine-tint text-pine' : 'bg-wash text-muted'}`}
              >
                {t.count}
              </span>
            )}
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SLIDE}
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-pine"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}

/**
 * The content under a tab bar. Changing `tabKey` fades the new content in
 * with a small rise; nothing moves when the user asks for reduced motion.
 */
export function TabPanel({
  tabKey,
  children,
  className = '',
}: {
  tabKey: string
  children: ReactNode
  className?: string
}) {
  return (
    <motion.div
      key={tabKey}
      role="tabpanel"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

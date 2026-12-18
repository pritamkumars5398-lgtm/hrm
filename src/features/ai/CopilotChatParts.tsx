import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
} from 'framer-motion'
import {
  ArrowUp,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Sparkles,
  X,
  Zap,
} from 'lucide-react'
import type { AiAttachment } from '@/services/aiService'
import { formatFileSize } from './fileAttachmentUtils'
import { COMPOSER_MODES, type ComposerMode, type CopilotPrompt } from './copilotUi'

/** Closes a popover when the user clicks outside it or presses Escape. */
function useDismiss(open: boolean, ref: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, ref, onClose])
}

const POPOVER_MOTION = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 4 },
  transition: { duration: 0.15 },
}

/* ── Small pieces ────────────────────────────────────────────────────────── */

export function CopilotMark({ size = 'md' }: { size?: 'md' | 'xl' }) {
  if (size === 'xl') {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gold-tint text-gold">
        <Sparkles size={20} />
      </div>
    )
  }
  return (
    <div className="flex size-8 shrink-0 items-center justify-center rounded-ctl bg-gold-tint text-gold">
      <Sparkles size={16} />
    </div>
  )
}

/** Four-point star filled with a pine → gold gradient. Optional soft pine glow behind it. */
export function GradientMark({ size = 44, glow = false }: { size?: number; glow?: boolean }) {
  const id = useId().replace(/:/g, '')
  const glowStyle: CSSProperties = {
    background: 'radial-gradient(circle, color-mix(in srgb, var(--color-pine) 25%, transparent) 0%, transparent 70%)',
  }
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      {glow && (
        <span aria-hidden="true" className="absolute -inset-6 rounded-full blur-xl" style={glowStyle} />
      )}
      <svg viewBox="0 0 24 24" width={size} height={size} className="relative" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--color-pine)" />
            <stop offset="100%" stopColor="var(--color-gold)" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${id})`}
          d="M11 2.5c.55 4.9 3.6 7.95 8.5 8.5-4.9.55-7.95 3.6-8.5 8.5-.55-4.9-3.6-7.95-8.5-8.5 4.9-.55 7.95-3.6 8.5-8.5Z"
        />
        <path
          fill={`url(#${id})`}
          d="M19 13.5c.25 2.1 1.4 3.25 3.5 3.5-2.1.25-3.25 1.4-3.5 3.5-.25-2.1-1.4-3.25-3.5-3.5 2.1-.25 3.25-1.4 3.5-3.5Z"
        />
      </svg>
    </span>
  )
}

export function GhostIconButton({
  onClick,
  label,
  children,
}: {
  onClick: () => void
  label: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-night-muted transition hover:bg-night-raised hover:text-night-ink"
    >
      {children}
    </button>
  )
}

/** "New chat" pill with a small menu. The store keeps no list of past chats, so the menu only offers a new chat. */
export function NewChatMenu({ onNewChat }: { onNewChat: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(open, ref, () => setOpen(false))

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex cursor-pointer items-center gap-1 rounded-full bg-night-raised py-1.5 pl-3 pr-2 text-xs text-night-ink transition hover:bg-night-line"
      >
        New chat
        <ChevronDown size={13} className="text-night-muted" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            {...POPOVER_MOTION}
            className="absolute left-0 top-full z-30 mt-1 w-44 rounded-xl bg-night-raised p-1 ring-1 ring-night-line"
          >
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onNewChat()
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-night-ink hover:bg-night-line"
            >
              <RotateCcw size={13} className="text-night-muted" />
              New chat
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ── Empty-state hero ────────────────────────────────────────────────────── */

export type SnapshotItem = { key: string; label: string; warn?: boolean; onClick: () => void }

const CHIP_ICON_COLORS = ['text-pine', 'text-gold', 'text-clay', 'text-ochre', 'text-pine-tint', 'text-gold-tint', 'text-clay-tint']

function CapabilityChip({
  item,
  index,
  disabled,
  onPick,
}: {
  item: CopilotPrompt
  index: number
  disabled?: boolean
  onPick: (p: string) => void
}) {
  const Icon = item.icon
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPick(item.prompt)}
      className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] text-night-ink transition hover:bg-night-raised disabled:cursor-not-allowed disabled:opacity-60"
    >
      {Icon && <Icon size={15} className={CHIP_ICON_COLORS[index % CHIP_ICON_COLORS.length]} />}
      {item.label}
    </button>
  )
}

/** Slowly scrolling chip row. Pauses on hover; static and wrapped for reduced motion. */
function CapabilityMarquee({
  items,
  disabled,
  onPick,
}: {
  items: CopilotPrompt[]
  disabled?: boolean
  onPick: (prompt: string) => void
}) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const trackRef = useRef<HTMLDivElement>(null)
  const paused = useRef(false)

  useAnimationFrame((_, delta) => {
    if (reduce || paused.current || !trackRef.current) return
    const half = trackRef.current.scrollWidth / 2
    if (half <= 0) return
    let next = x.get() - delta * 0.025
    if (-next >= half) next += half
    x.set(next)
  })

  if (reduce) {
    return (
      <div className="flex flex-wrap justify-center gap-1.5">
        {items.map((item, i) => (
          <CapabilityChip key={item.label} item={item} index={i} disabled={disabled} onPick={onPick} />
        ))}
      </div>
    )
  }

  const mask = 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)'
  return (
    <div
      className="w-full overflow-hidden"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
    >
      <motion.div ref={trackRef} style={{ x }} className="flex w-max gap-1">
        {[...items, ...items].map((item, i) => (
          <CapabilityChip
            key={`${item.label}-${i}`}
            item={item}
            index={i % items.length}
            disabled={disabled}
            onPick={onPick}
          />
        ))}
      </motion.div>
    </div>
  )
}

export function CopilotHero({
  snapshot,
  capabilities,
  disabled,
  onPick,
}: {
  snapshot: SnapshotItem[]
  capabilities: CopilotPrompt[]
  disabled?: boolean
  onPick: (prompt: string) => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex h-full min-h-[300px] flex-col items-center justify-center gap-5 text-center"
    >
      <GradientMark size={44} glow />
      <div className="space-y-2">
        <h2 className="text-[32px] font-semibold leading-tight tracking-tight text-night-ink">
          Your HR <span className="text-night-muted">AI</span>
        </h2>
        {snapshot.length > 0 && (
          <p className="text-xs text-night-muted">
            {snapshot.map((s, i) => (
              <span key={s.key}>
                {i > 0 && <span className="mx-1.5">·</span>}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={s.onClick}
                  className={`cursor-pointer transition hover:text-night-ink disabled:cursor-not-allowed ${
                    s.warn ? 'text-gold' : ''
                  }`}
                >
                  {s.label}
                </button>
              </span>
            ))}
          </p>
        )}
      </div>
      <CapabilityMarquee items={capabilities} disabled={disabled} onPick={onPick} />
    </motion.div>
  )
}

/* ── Typing indicator ────────────────────────────────────────────────────── */

export function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex items-center gap-2.5"
      aria-label="Copilot is thinking"
    >
      <GradientMark size={20} />
      <span className="flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-1.5 rounded-full bg-night-muted"
            animate={{ opacity: [0.25, 1, 0.25] }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </span>
    </motion.div>
  )
}

/* ── Composer ────────────────────────────────────────────────────────────── */

type ComposerProps = {
  value: string
  onChange: (value: string) => void
  /** Called with the selected mode's prefix ("" for Ask). */
  onSubmit: (prefix: string) => void
  onAttachClick: () => void
  onPasteFiles?: (files: File[]) => void
  attachments: AiAttachment[]
  onRemoveAttachment: (id: string) => void
  attachError: string | null
  disabled: boolean
  asking: boolean
  disabledPlaceholder: string
  prompts: CopilotPrompt[]
  onPickPrompt: (prompt: string) => void
  /** Rendered inside the same block, above the mode row (e.g. the upgrade card). */
  topSlot?: ReactNode
}

const MAX_TEXTAREA_PX = 112 // ~5 lines

export function CopilotComposer({
  value,
  onChange,
  onSubmit,
  onAttachClick,
  onPasteFiles,
  attachments,
  onRemoveAttachment,
  attachError,
  disabled,
  asking,
  disabledPlaceholder,
  prompts,
  onPickPrompt,
  topSlot,
}: ComposerProps) {
  const textRef = useRef<HTMLTextAreaElement>(null)
  const promptsRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<ComposerMode>('ask')
  const [promptsOpen, setPromptsOpen] = useState(false)
  useDismiss(promptsOpen, promptsRef, () => setPromptsOpen(false))

  const activeMode = COMPOSER_MODES.find((m) => m.key === mode) ?? COMPOSER_MODES[0]!
  const canSend = !disabled && !asking && (value.trim().length > 0 || attachments.length > 0)

  useLayoutEffect(() => {
    const el = textRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_PX)}px`
  }, [value])

  const send = () => {
    if (canSend) onSubmit(activeMode.prefix)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send()
    }
  }

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onPasteFiles) return
    const files = Array.from(e.clipboardData.files ?? [])
    if (files.length > 0) {
      e.preventDefault()
      onPasteFiles(files)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    send()
  }

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-2xl bg-night-raised">
        {topSlot}
        <form onSubmit={handleSubmit} className="space-y-2 p-2">
          {/* Mode row */}
          <div className="flex items-center gap-1 px-0.5 pt-0.5" role="tablist" aria-label="Copilot mode">
            {COMPOSER_MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                role="tab"
                aria-selected={mode === m.key}
                onClick={() => {
                  setMode(m.key)
                  textRef.current?.focus()
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs transition ${
                  mode === m.key
                    ? 'text-night-ink ring-1 ring-night-line'
                    : 'text-night-muted hover:text-night-ink'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Input box */}
          <div className="rounded-2xl bg-night p-2 ring-1 ring-night-line transition focus-within:ring-pine">
            {attachError && <p className="px-1 pb-1 text-[11px] text-clay-tint">{attachError}</p>}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-0.5 pb-1.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex max-w-[200px] items-center gap-1.5 rounded-lg bg-night-raised py-1 pl-1.5 pr-1 text-[11px] text-night-ink"
                  >
                    {att.previewUrl ? (
                      <img src={att.previewUrl} alt={att.name} className="size-5 shrink-0 rounded object-cover" />
                    ) : att.mimeType.startsWith('image/') ? (
                      <ImageIcon size={12} className="shrink-0 text-gold" />
                    ) : (
                      <FileText size={12} className="shrink-0 text-gold" />
                    )}
                    <span className="truncate">{att.name}</span>
                    <span className="shrink-0 text-[10px] text-night-muted">{formatFileSize(att.size)}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveAttachment(att.id)}
                      aria-label={`Remove ${att.name}`}
                      className="cursor-pointer rounded p-0.5 text-night-muted hover:bg-night-line hover:text-night-ink"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <textarea
              ref={textRef}
              rows={2}
              disabled={disabled}
              placeholder={disabled ? disabledPlaceholder : activeMode.placeholder}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              className="block max-h-28 min-h-10 w-full resize-none bg-transparent px-1.5 py-1 text-[13.5px] leading-5 text-night-ink placeholder:text-night-muted focus:outline-none disabled:opacity-60"
            />

            {/* Bottom row */}
            <div className="mt-1 flex items-center gap-1">
              <button
                type="button"
                disabled={disabled}
                onClick={onAttachClick}
                title="Attach images, PDFs or files"
                aria-label="Attach files"
                className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-night-raised text-night-muted transition hover:text-night-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={15} />
              </button>

              <div ref={promptsRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPromptsOpen((v) => !v)}
                  aria-expanded={promptsOpen}
                  className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-xs text-night-muted transition hover:bg-night-raised hover:text-night-ink"
                >
                  <Zap size={13} />
                  Prompts
                </button>
                <AnimatePresence>
                  {promptsOpen && (
                    <motion.div
                      {...POPOVER_MOTION}
                      className="absolute bottom-full left-0 z-30 mb-1.5 w-64 rounded-xl bg-night-raised p-1 ring-1 ring-night-line"
                    >
                      {prompts.map((p) => {
                        const Icon = p.icon
                        return (
                          <button
                            key={p.label}
                            type="button"
                            disabled={asking}
                            onClick={() => {
                              setPromptsOpen(false)
                              onPickPrompt(p.prompt)
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-night-ink hover:bg-night-line disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {Icon && <Icon size={13} className="shrink-0 text-night-muted" />}
                            {p.label}
                          </button>
                        )
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <span className="ml-auto flex items-center gap-1.5 pr-1.5 text-[11px] text-night-muted">
                <GradientMark size={13} />
                Gemini
              </span>
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send"
                className={`flex size-8 shrink-0 items-center justify-center rounded-full transition ${
                  canSend
                    ? 'cursor-pointer bg-pine text-white hover:bg-pine-deep'
                    : 'cursor-not-allowed bg-night-raised text-night-muted'
                }`}
              >
                <ArrowUp size={16} />
              </button>
            </div>
          </div>
        </form>
      </div>
      <p className="text-center text-[11px] text-night-muted">Copilot can make mistakes. Check important numbers.</p>
    </div>
  )
}

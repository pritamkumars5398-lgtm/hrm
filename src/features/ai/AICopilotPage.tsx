import { useState, useEffect, useCallback, useRef } from 'react'
import {
  BookOpen,
  Briefcase,
  RefreshCw,
  RotateCcw,
  Target,
  TrendingDown,
  Trophy,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import {
  aiService,
  AiTokenLimitError,
  type AiAttachment,
  type AiMetrics,
  type AiMessage,
} from '../../services/aiService'
import CopilotMessageBubble from './CopilotMessageBubble'
import CopilotTokenBanner from './CopilotTokenBanner'
import { CopilotComposer, CopilotHero, CopilotMark, TypingIndicator } from './CopilotChatParts'
import { COPILOT_CAPABILITIES, plural, type CopilotPrompt } from './copilotUi'
import { processSelectedFiles } from './fileAttachmentUtils'

const PAGE_SUGGESTIONS: CopilotPrompt[] = [
  { label: 'Employee of the year', prompt: 'Who is the best employee of the year? Give their name so I can surprise them.', icon: Trophy },
  { label: 'Attrition risk', prompt: 'Who has the highest attrition risk in the company?', icon: TrendingDown },
  { label: 'Payroll and TDS audit', prompt: 'Summarize August payroll audit and statutory deductions', icon: Wallet },
  { label: 'Leave policy', prompt: 'What is our earned leave and maternity leave policy?', icon: BookOpen },
  { label: 'Resume screening', prompt: 'How are candidate resume matches looking for active jobs?', icon: Target },
]

function sentence(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text
}

function InsightCard({
  icon: Icon,
  label,
  value,
  detail,
  warn = false,
}: {
  icon: LucideIcon
  label: string
  value: string
  detail: string
  warn?: boolean
}) {
  return (
    <div className="space-y-1 rounded-card bg-surface p-4">
      <div className="flex items-center gap-1.5 text-xs text-muted">
        <Icon size={14} />
        {label}
      </div>
      <p className={`text-lg font-semibold ${warn ? 'text-gold-deep' : 'text-ink'}`}>{value}</p>
      <p className="text-xs text-muted">{detail}</p>
    </div>
  )
}

export default function AICopilotPage() {
  const [metrics, setMetrics] = useState<AiMetrics | null>(null)
  const [messages, setMessages] = useState<AiMessage[]>([])
  const [query, setQuery] = useState('')
  const [attachments, setAttachments] = useState<AiAttachment[]>([])
  const [attachError, setAttachError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [asking, setAsking] = useState(false)
  const [typingMessageId, setTypingMessageId] = useState<string | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const [m, hist] = await Promise.all([
        aiService.getMetrics(),
        aiService.getHistory(),
      ])
      setMetrics(m)
      setMessages(hist)
    } catch (err: unknown) {
      console.error('Failed to load AI Copilot data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, asking, typingMessageId])

  const handleFilesAdded = async (files: FileList | File[]) => {
    setAttachError(null)
    const { attachments: next, errors } = await processSelectedFiles(files, attachments.length)
    if (errors.length > 0) setAttachError(errors[0] ?? null)
    if (next.length > 0) setAttachments((prev) => [...prev, ...next])
  }

  const handleAsk = async (queryText?: string, modePrefix = '') => {
    const typed = query.trim()
    const rawQuery = (queryText ?? (typed ? `${modePrefix}${typed}` : '')).trim()
    const currentAttachments = queryText ? [] : attachments
    if ((!rawQuery && currentAttachments.length === 0) || asking) return

    const displayText =
      rawQuery || `Analyze ${currentAttachments.map((a) => a.name).join(', ')}`

    const userMsg: AiMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: displayText,
      attachments: currentAttachments.map((a) => ({
        id: a.id,
        name: a.name,
        mimeType: a.mimeType,
        size: a.size,
        previewUrl: a.previewUrl,
      })),
    }
    setMessages((prev) => [...prev, userMsg])
    if (!queryText) {
      setQuery('')
      setAttachments([])
      setAttachError(null)
    }

    try {
      setAsking(true)
      const res = await aiService.ask(rawQuery, currentAttachments)
      if (res.quota) {
        const nextQuota = res.quota
        setMetrics((prev) => (prev ? { ...prev, quota: nextQuota } : prev))
      }
      const aiMsg: AiMessage = {
        id: res.id,
        sender: 'ai',
        text: res.response,
      }
      setTypingMessageId(res.id)
      setMessages((prev) => [...prev, aiMsg])
    } catch (err: unknown) {
      if (err instanceof AiTokenLimitError) {
        setMetrics((prev) => (prev ? { ...prev, quota: err.quota } : prev))
        setMessages((prev) => [
          ...prev,
          {
            id: `limit-${Date.now()}`,
            sender: 'ai',
            text: '**AI Token Limit Reached.** You have used all your available tokens. Please upgrade your subscription in **Plan & Billing** to continue.',
          },
        ])
        return
      }
      console.error('AI ask failed:', err)
      const errId = `err-${Date.now()}`
      const errorMsg: AiMessage = {
        id: errId,
        sender: 'ai',
        text: 'Sorry, I encountered an issue processing your query. Please try again.',
      }
      setTypingMessageId(errId)
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setAsking(false)
    }
  }

  const handleClearHistory = async () => {
    if (!confirm('Are you sure you want to clear your AI Copilot conversation history?')) return
    try {
      await aiService.clearHistory()
      await fetchData()
    } catch (err: unknown) {
      console.error('Failed to clear history:', err)
    }
  }

  const quotaExhausted = Boolean(metrics?.quota?.exhausted)
  const hasUserMessages = messages.some((m) => m.sender === 'user')
  const payrollWarn = Boolean(metrics && /^\d/.test(metrics.payrollAudit.status))

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <CopilotMark />
          <div>
            <h1 className="text-lg font-semibold text-ink">HR Copilot</h1>
            <p className="text-xs text-muted">Payroll checks, people insights and policy answers from your workspace.</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void fetchData()}
            title="Refresh insights"
            className="flex cursor-pointer items-center gap-1.5 rounded-ctl px-2.5 py-1.5 text-xs text-muted transition hover:bg-wash hover:text-ink"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleClearHistory()}
            title="Clear chat history"
            className="flex cursor-pointer items-center gap-1.5 rounded-ctl px-2.5 py-1.5 text-xs text-muted transition hover:bg-wash hover:text-ink"
          >
            <RotateCcw size={14} />
            Reset chat
          </button>
        </div>
      </div>

      {/* Insights */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <InsightCard
          icon={Wallet}
          label="Payroll audit"
          value={metrics ? sentence(metrics.payrollAudit.status) : '—'}
          detail={metrics ? metrics.payrollAudit.details : 'Loading…'}
          warn={payrollWarn}
        />
        <InsightCard
          icon={TrendingDown}
          label="Exits in the last 12 months"
          value={metrics ? plural(metrics.attritionRisk.flaggedCount, 'exit') : '—'}
          detail={metrics ? metrics.attritionRisk.driver : 'Loading…'}
        />
        <InsightCard
          icon={Briefcase}
          label="Hiring conversion"
          value={metrics ? `${metrics.resumeMatch.ratePercent}% hired` : '—'}
          detail={metrics ? metrics.resumeMatch.details : 'Loading…'}
        />
      </div>

      {/* Chat */}
      <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl bg-night p-5 text-night-ink ring-1 ring-night-line">
        <div className="copilot-night-scroll max-h-[520px] min-h-[340px] overflow-y-auto">
          {!hasUserMessages ? (
            <CopilotHero
              snapshot={[]}
              capabilities={COPILOT_CAPABILITIES}
              disabled={asking}
              onPick={(prompt) => void handleAsk(prompt)}
            />
          ) : (
            <div className="space-y-5 py-1">
              {messages.map((m) => (
                <CopilotMessageBubble
                  key={m.id}
                  message={m}
                  animateTyping={m.id === typingMessageId}
                  onTypingDone={() => setTypingMessageId((cur) => (cur === m.id ? null : cur))}
                />
              ))}
              {asking && <TypingIndicator />}
            </div>
          )}
          {loading && !hasUserMessages && (
            <p className="text-center text-[11px] text-night-muted">Connecting to HR Copilot…</p>
          )}
          <div ref={chatEndRef} />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="*/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              void handleFilesAdded(e.target.files)
              e.target.value = ''
            }
          }}
        />
        <CopilotComposer
          value={query}
          onChange={setQuery}
          onSubmit={(prefix) => void handleAsk(undefined, prefix)}
          onAttachClick={() => fileInputRef.current?.click()}
          attachments={attachments}
          onRemoveAttachment={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
          attachError={attachError}
          disabled={quotaExhausted}
          asking={asking}
          disabledPlaceholder="Upgrade your plan to continue chatting…"
          prompts={PAGE_SUGGESTIONS}
          onPickPrompt={(prompt) => void handleAsk(prompt)}
          topSlot={<CopilotTokenBanner quota={metrics?.quota} />}
        />
      </div>
    </div>
  )
}

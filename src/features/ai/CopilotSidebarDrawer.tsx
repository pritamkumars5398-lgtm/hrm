import { useState, useEffect, useCallback, useRef, type DragEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ChevronsRight, Maximize2, Paperclip, Sparkles } from 'lucide-react'
import {
  aiService,
  AiTokenLimitError,
  DEFAULT_STARTER_PROMPTS,
  type AiAttachment,
  type AiMetrics,
  type AiMessage,
} from '@/services/aiService'
import { useCopilotDrawer } from './copilotStore'
import CopilotMessageBubble from './CopilotMessageBubble'
import CopilotTokenBanner from './CopilotTokenBanner'
import {
  CopilotComposer,
  CopilotHero,
  GhostIconButton,
  NewChatMenu,
  TypingIndicator,
  type SnapshotItem,
} from './CopilotChatParts'
import { COPILOT_CAPABILITIES, plural } from './copilotUi'
import { processSelectedFiles } from './fileAttachmentUtils'

export default function CopilotSidebarDrawer() {
  const { isOpen, openCopilot, closeCopilot } = useCopilotDrawer()
  const navigate = useNavigate()
  const [metrics, setMetrics] = useState<AiMetrics | null>(null)
  const [messages, setMessages] = useState<AiMessage[]>([])
  const [query, setQuery] = useState('')
  const [attachments, setAttachments] = useState<AiAttachment[]>([])
  const [attachError, setAttachError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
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
    if (!isOpen) return

    const prevBodyOverflow = document.body.style.overflow
    const prevHtmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = prevBodyOverflow
      document.documentElement.style.overflow = prevHtmlOverflow
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen) {
      void fetchData()
    }
  }, [isOpen, fetchData])

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, asking, typingMessageId, isOpen])

  const handleFilesAdded = async (files: FileList | File[]) => {
    setAttachError(null)
    const { attachments: next, errors } = await processSelectedFiles(files, attachments.length)
    if (errors.length > 0) {
      setAttachError(errors[0] ?? null)
    }
    if (next.length > 0) {
      setAttachments((prev) => [...prev, ...next])
    }
  }

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files?.length) {
      void handleFilesAdded(e.dataTransfer.files)
    }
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
        const errId = `limit-${Date.now()}`
        setMessages((prev) => [
          ...prev,
          {
            id: errId,
            sender: 'ai',
            text: '**AI Token Limit Reached.** You have used all your available tokens. Please upgrade your subscription in **Plan & Billing** to continue using HR AI Copilot.',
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

  const handleClear = async () => {
    if (!confirm('Clear AI Copilot chat history?')) return
    try {
      setTypingMessageId(null)
      await aiService.clearHistory()
      await fetchData()
    } catch (e) {
      console.error(e)
    }
  }

  const isQuotaExhausted = Boolean(metrics?.quota?.exhausted)
  const hasUserMessages = messages.some((m) => m.sender === 'user')

  const missingStructures = metrics ? Number(/^(\d+)/.exec(metrics.payrollAudit.status)?.[1] ?? 0) : 0
  const snapshot: SnapshotItem[] = metrics
    ? [
        {
          key: 'people',
          label: plural(metrics.activeWorkforceCount, 'employee'),
          onClick: () => void handleAsk(DEFAULT_STARTER_PROMPTS[0].prompt),
        },
        {
          key: 'payroll',
          label:
            missingStructures > 0
              ? `${plural(missingStructures, 'salary structure')} missing`
              : 'Payroll clean',
          warn: missingStructures > 0,
          onClick: () => void handleAsk(DEFAULT_STARTER_PROMPTS[1].prompt),
        },
        {
          key: 'jobs',
          label: plural(metrics.resumeMatch.activeJobsCount, 'open job'),
          onClick: () => void handleAsk('How are candidate resume matches looking for active jobs?'),
        },
      ]
    : []

  const openFullPage = () => {
    closeCopilot()
    navigate('/dashboard/ai-copilot')
  }

  return (
    <>
      {/* Floating launcher */}
      {!isOpen && (
        <button
          type="button"
          onClick={openCopilot}
          aria-label="Open HR Copilot"
          className="fixed bottom-5 right-5 z-40 flex cursor-pointer items-center gap-2 rounded-full bg-pine py-2 pl-2.5 pr-3.5 text-white transition hover:bg-pine-deep"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-white/15 text-gold">
            <Sparkles size={13} />
          </span>
          <span className="text-xs font-semibold">HR Copilot</span>
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex justify-end overscroll-none">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={closeCopilot}
              className="absolute inset-0 bg-ink/25 backdrop-blur-2xs"
              aria-hidden="true"
            />

            {/* Drawer */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="HR Copilot"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className="relative z-10 m-2 flex h-[calc(100%-1rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-night text-night-ink ring-1 ring-night-line"
            >
              {isDragging && (
                <div className="pointer-events-none absolute inset-0 z-20 m-2 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-pine bg-night/90">
                  <Paperclip size={22} className="mb-1 text-pine" />
                  <p className="text-xs text-night-ink">Drop images or files to attach</p>
                </div>
              )}

              {/* Top bar */}
              <div className="flex h-14 shrink-0 items-center justify-between px-3">
                <NewChatMenu onNewChat={() => void handleClear()} />
                <div className="flex items-center gap-0.5">
                  <GhostIconButton onClick={openFullPage} label="Open full page">
                    <Maximize2 size={15} />
                  </GhostIconButton>
                  <GhostIconButton onClick={closeCopilot} label="Collapse HR Copilot">
                    <ChevronsRight size={17} />
                  </GhostIconButton>
                </div>
              </div>

              {/* Messages / empty state */}
              <div className="copilot-night-scroll flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
                {!hasUserMessages ? (
                  <CopilotHero
                    snapshot={snapshot}
                    capabilities={COPILOT_CAPABILITIES}
                    disabled={asking}
                    onPick={(prompt) => void handleAsk(prompt)}
                  />
                ) : (
                  <div className="space-y-5 pt-2">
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

              {/* Upgrade card + composer */}
              <div className="shrink-0 space-y-2 px-3 pb-3">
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
                  onPasteFiles={(files) => void handleFilesAdded(files)}
                  attachments={attachments}
                  onRemoveAttachment={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
                  attachError={attachError}
                  disabled={isQuotaExhausted}
                  asking={asking}
                  disabledPlaceholder="Upgrade your plan to continue…"
                  prompts={COPILOT_CAPABILITIES}
                  onPickPrompt={(prompt) => void handleAsk(prompt)}
                  topSlot={<CopilotTokenBanner quota={metrics?.quota} onUpgradeClick={closeCopilot} />}
                />
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

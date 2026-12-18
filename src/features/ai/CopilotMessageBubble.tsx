import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Copy, FileText, Image as ImageIcon, Paperclip } from 'lucide-react'
import type { AiMessage } from '@/services/aiService'
import { GradientMark } from './CopilotChatParts'
import CopilotMarkdown from './CopilotMarkdown'
import { formatFileSize } from './fileAttachmentUtils'
import { useTypingEffect } from './useTypingEffect'

type CopilotMessageBubbleProps = {
  message: AiMessage
  animateTyping?: boolean
  onTypingDone?: () => void
}

export default function CopilotMessageBubble({
  message,
  animateTyping = false,
  onTypingDone,
}: CopilotMessageBubbleProps) {
  const [copied, setCopied] = useState(false)
  const isUser = message.sender === 'user'

  const { visibleText, isTyping } = useTypingEffect(
    message.text,
    !isUser && animateTyping,
    onTypingDone,
  )

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard unavailable
    }
  }

  const attachmentsBlock =
    message.attachments && message.attachments.length > 0 ? (
      <div className="mb-1.5 flex flex-wrap gap-1.5">
        {message.attachments.map((att) =>
          att.previewUrl ? (
            <div key={att.id} className="max-w-[160px] overflow-hidden rounded-lg bg-night">
              <img src={att.previewUrl} alt={att.name} className="max-h-28 w-auto object-cover" />
              <div className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] text-night-muted">
                <ImageIcon size={10} className="shrink-0" />
                <span className="truncate">{att.name}</span>
              </div>
            </div>
          ) : (
            <div
              key={att.id}
              className="flex items-center gap-1.5 rounded-lg bg-night px-2 py-1 text-[11px] text-night-ink"
            >
              {att.mimeType.startsWith('image/') ? (
                <ImageIcon size={12} className="text-night-muted" />
              ) : att.mimeType === 'application/pdf' || att.mimeType.startsWith('text/') ? (
                <FileText size={12} className="text-night-muted" />
              ) : (
                <Paperclip size={12} className="text-night-muted" />
              )}
              <span className="max-w-[140px] truncate">{att.name}</span>
              <span className="text-[10px] text-night-muted">{formatFileSize(att.size)}</span>
            </div>
          ),
        )}
      </div>
    ) : null

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {isUser ? (
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-night-raised px-3.5 py-2 text-[13.5px] leading-relaxed text-night-ink">
          {attachmentsBlock}
          <p className="whitespace-pre-line break-words">{message.text}</p>
        </div>
      ) : (
        <>
          <div className="mt-0.5 shrink-0">
            <GradientMark size={20} />
          </div>
          <div className="group min-w-0 flex-1 pt-0.5">
            {attachmentsBlock}
            <CopilotMarkdown content={visibleText} isTyping={isTyping} />
            {!isTyping && (
              <button
                type="button"
                onClick={handleCopy}
                title="Copy response"
                aria-label="Copy response"
                className="mt-1 flex cursor-pointer items-center gap-1 rounded-lg px-1 py-0.5 text-[11px] text-night-muted opacity-0 transition-opacity hover:bg-night-raised hover:text-night-ink focus:opacity-100 group-hover:opacity-100"
              >
                {copied ? <Check size={11} className="text-pine" /> : <Copy size={11} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
        </>
      )}
    </motion.div>
  )
}

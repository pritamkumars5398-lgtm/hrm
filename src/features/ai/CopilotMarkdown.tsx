import type { ReactNode } from 'react'

type CopilotMarkdownProps = {
  content: string
  isTyping?: boolean
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const tokens: ReactNode[] = []
  // Match **bold**, `code`, *italic*, or [label](https://...)
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let idx = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    const key = `${keyPrefix}-${idx++}`

    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key} className="font-semibold text-night-ink">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={key}
          className="rounded bg-night-raised px-1 py-0.5 font-mono text-[12px] text-gold"
        >
          {token.slice(1, -1)}
        </code>,
      )
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      )
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/)
      if (linkMatch) {
        tokens.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gold underline hover:text-night-ink"
          >
            {linkMatch[1]}
          </a>,
        )
      } else {
        tokens.push(token)
      }
    }

    lastIndex = pattern.lastIndex
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex))
  }

  return tokens
}

export default function CopilotMarkdown({ content, isTyping = false }: CopilotMarkdownProps) {
  const blocks: ReactNode[] = []
  const lines = content.replace(/\r\n/g, '\n').split('\n')

  let i = 0
  let blockIdx = 0

  while (i < lines.length) {
    const line = lines[i] ?? ''
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '')
        i++
      }
      if (i < lines.length) i++
      blocks.push(
        <pre
          key={`code-${blockIdx++}`}
          className="copilot-night-scroll my-2 overflow-x-auto rounded-lg bg-night-raised p-3 font-mono text-[12px] leading-relaxed text-night-ink"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }

    // Headings (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/)
    if (headingMatch) {
      const level = headingMatch[1]!.length
      const headingText = headingMatch[2]!
      const cls =
        level === 1
          ? 'text-[15px] font-semibold text-night-ink mt-3 first:mt-0'
          : level === 2
            ? 'text-[14px] font-semibold text-night-ink mt-3 first:mt-0'
            : 'text-[13.5px] font-semibold text-night-ink mt-2 first:mt-0'
      blocks.push(
        <div key={`h-${blockIdx++}`} className={cls}>
          {renderInline(headingText, `h-${blockIdx}`)}
        </div>,
      )
      i++
      continue
    }

    // Unordered list (* , - , • )
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*•]\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^[-*•]\s+/, ''))
        i++
      }
      blocks.push(
        <ul key={`ul-${blockIdx++}`} className="list-disc space-y-0.5 pl-4 marker:text-night-muted">
          {items.map((item, idx) => (
            <li key={idx} className="pl-0.5">
              {renderInline(item, `ul-${blockIdx}-${idx}`)}
            </li>
          ))}
        </ul>,
      )
      continue
    }

    // Ordered list (1. , 2. )
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      blocks.push(
        <ol key={`ol-${blockIdx++}`} className="list-decimal space-y-0.5 pl-4 marker:text-night-muted">
          {items.map((item, idx) => (
            <li key={idx} className="pl-0.5">
              {renderInline(item, `ol-${blockIdx}-${idx}`)}
            </li>
          ))}
        </ol>,
      )
      continue
    }

    // Regular paragraph (collect consecutive non-empty, non-list, non-heading lines)
    const paraLines: string[] = []
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() &&
      !(lines[i] ?? '').trim().startsWith('```') &&
      !/^#{1,3}\s+/.test((lines[i] ?? '').trim()) &&
      !/^[-*•]\s+/.test((lines[i] ?? '').trim()) &&
      !/^\d+\.\s+/.test((lines[i] ?? '').trim())
    ) {
      paraLines.push((lines[i] ?? '').trim())
      i++
    }
    blocks.push(
      <p key={`p-${blockIdx++}`}>
        {renderInline(paraLines.join(' '), `p-${blockIdx}`)}
      </p>,
    )
  }

  return (
    <div className="space-y-2 break-words text-[13.5px] leading-relaxed text-night-ink">
      {blocks}
      {isTyping && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-pine align-middle"
        />
      )}
    </div>
  )
}

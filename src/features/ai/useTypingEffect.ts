import { useEffect, useState } from 'react'

/**
 * Progressively reveals `fullText` like Claude/ChatGPT when `active` is true.
 * Returns the currently visible slice and whether typing is still in progress.
 */
export function useTypingEffect(
  fullText: string,
  active: boolean,
  onDone?: () => void,
): { visibleText: string; isTyping: boolean } {
  const [count, setCount] = useState(() => (active ? 0 : fullText.length))

  useEffect(() => {
    if (!active) {
      setCount(fullText.length)
      return
    }

    setCount(0)
    const total = fullText.length
    if (total === 0) {
      onDone?.()
      return
    }

    // Scale step size so short replies feel crisp and long replies finish in ~1.5-2.5s
    const charsPerTick = Math.max(3, Math.ceil(total / 110))
    const timer = window.setInterval(() => {
      setCount((prev) => {
        const next = Math.min(total, prev + charsPerTick)
        if (next >= total) {
          window.clearInterval(timer)
          onDone?.()
        }
        return next
      })
    }, 16)

    return () => window.clearInterval(timer)
  }, [fullText, active, onDone])

  return {
    visibleText: active ? fullText.slice(0, count) : fullText,
    isTyping: active && count < fullText.length,
  }
}

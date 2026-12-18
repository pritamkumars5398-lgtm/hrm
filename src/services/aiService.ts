import { hasBackend } from '@/config/env'
import { apiClient } from './apiClient'
import { archiveTranscript, memoryPreview, readPreviousConversation, readTranscript, saveTranscript } from './copilotMemory'
import { computeCopilotMetrics, routeCopilotQuery, shouldAnswerLocally } from './copilotEngine'

export type AiQuota = {
  used: number
  limit: number
  remaining: number
  plan: string
  status: string
  exhausted: boolean
}

export class AiTokenLimitError extends Error {
  quota: AiQuota
  constructor(message: string, quota: AiQuota) {
    super(message)
    this.name = 'AiTokenLimitError'
    this.quota = quota
  }
}

export type AiMetrics = {
  payrollAudit: {
    status: string
    scannedCount: number
    details: string
  }
  attritionRisk: {
    flaggedCount: number
    flaggedEmployees: string[]
    riskDepartment: string
    driver: string
  }
  resumeMatch: {
    ratePercent: number
    activeJobsCount: number
    details: string
  }
  activeWorkforceCount: number
  quota?: AiQuota
}

export type AiAttachment = {
  id: string
  name: string
  mimeType: string
  size: number
  previewUrl?: string
  dataBase64?: string
  textContent?: string
}

export type AiMessage = {
  id: string
  sender: 'user' | 'ai'
  text: string
  createdAt?: string
  attachments?: Array<Pick<AiAttachment, 'id' | 'name' | 'mimeType' | 'size' | 'previewUrl'>>
}

export const DEFAULT_COPILOT_WELCOME: AiMessage = {
  id: 'welcome-default',
  sender: 'ai',
  text: [
    "Hi! I'm your **HR Copilot**, connected to your workspace and powered by Gemini.",
    '',
    'I can help with:',
    '* **People:** active employees, departments and roles',
    '* **Payroll:** salary structures, payslips and monthly payouts',
    '* **Leave and attendance:** pending requests and patterns',
    '* **Files:** resumes, offer letters, CSVs or screenshots',
  ].join('\n'),
}

export const DEFAULT_STARTER_PROMPTS = [
  { label: 'Active workforce', prompt: 'Who are the active employees in my organization?' },
  { label: 'Payroll audit', prompt: 'Audit our current month payroll and check for missing salary structures.' },
  { label: 'Leave summary', prompt: 'Summarize pending and recent leave requests in our workspace.' },
  { label: 'Draft HR email', prompt: 'Draft a professional welcome email for a new software engineer joining our team.' },
] as const

function readLocalHistory(): AiMessage[] {
  return readTranscript() as AiMessage[]
}

function stripLargeAttachmentData(
  attachments?: AiAttachment[],
): AiMessage['attachments'] | undefined {
  if (!attachments || attachments.length === 0) return undefined
  return attachments.map((a) => ({
    id: a.id,
    name: a.name,
    mimeType: a.mimeType,
    size: a.size,
    // Keep small image thumbnails only (<120KB) so sessionStorage never overflows
    previewUrl: a.previewUrl && a.previewUrl.length < 160_000 ? a.previewUrl : undefined,
  }))
}

function writeLocalHistory(messages: AiMessage[]): void {
  saveTranscript(messages)
}

export const aiService = {
  getMetrics: async (): Promise<AiMetrics> => {
    if (hasBackend) {
      try {
        const res = await apiClient.get<AiMetrics>('/ai-copilot/metrics')
        return res.data
      } catch {
        // Fall back to live client-side aggregation when /ai-copilot is absent
      }
    }
    return computeCopilotMetrics()
  },

  getHistory: async (): Promise<AiMessage[]> => {
    return readLocalHistory()
  },

  ask: async (
    query: string,
    attachments: AiAttachment[] = [],
  ): Promise<{ id: string; response: string; category: string; quota?: AiQuota }> => {
    const history = readLocalHistory()
    const nowIso = new Date().toISOString()
    const cleanQuery = query.trim()
    const displayQuery =
      cleanQuery ||
      (attachments.length > 0
        ? `Analyze ${attachments.map((a) => a.name).join(', ')}`
        : '')
    const savedAttachments = stripLargeAttachmentData(attachments)

    // Adding someone and recalling the last chat stay local so the saved
    // details and both memories are actually used. Gemini only chats.
    const earlier = memoryPreview(readPreviousConversation(), 8)
    const memoryTurns =
      earlier.length > 0
        ? [
            {
              sender: 'user' as const,
              text: `Long-term memory from our last conversation:\n${earlier.join('\n')}`,
            },
            {
              sender: 'ai' as const,
              text: 'I have that last conversation in memory and will use it if you refer back to it.',
            },
          ]
        : []
    if (hasBackend && !shouldAnswerLocally(displayQuery, history)) {
      try {
        const res = await apiClient.post<{
          id: string
          response: string
          category: string
          quota?: AiQuota
        }>(
          '/ai-copilot/ask',
          {
            query: cleanQuery,
            history: [...memoryTurns, ...history.slice(-10)].map((m) => ({
              sender: m.sender,
              text: m.text,
            })),
            attachments: attachments.map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              dataBase64: a.dataBase64,
              textContent: a.textContent,
            })),
          },
        )
        writeLocalHistory([
          ...history,
          {
            id: `u-${Date.now()}`,
            sender: 'user',
            text: displayQuery,
            createdAt: nowIso,
            attachments: savedAttachments,
          },
          { id: res.data.id, sender: 'ai', text: res.data.response, createdAt: nowIso },
        ])
        return res.data
      } catch (err: unknown) {
        const maybeAxios = err as {
          response?: {
            status?: number
            data?: { code?: string; message?: string; quota?: AiQuota }
          }
        }
        if (
          maybeAxios?.response?.status === 402 ||
          maybeAxios?.response?.data?.code === 'AI_TOKEN_LIMIT_REACHED'
        ) {
          const fallbackQuota: AiQuota = maybeAxios.response?.data?.quota ?? {
            used: 10000,
            limit: 10000,
            remaining: 0,
            plan: 'silver',
            status: 'trial',
            exhausted: true,
          }
          throw new AiTokenLimitError(
            maybeAxios.response?.data?.message ||
              'You have used all your AI Copilot tokens. Please upgrade your subscription to continue.',
            fallbackQuota,
          )
        }
        // Fall back to site-grounded local Copilot engine for offline/network issues
      }
    }

    const result = await routeCopilotQuery(displayQuery)
    const aiId = `ai-${Date.now()}`

    writeLocalHistory([
      ...history,
      {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: displayQuery,
        createdAt: nowIso,
        attachments: savedAttachments,
      },
      { id: aiId, sender: 'ai', text: result.response, createdAt: nowIso },
    ])

    return {
      id: aiId,
      response: result.response,
      category: result.category,
    }
  },

  clearHistory: async (): Promise<void> => {
    archiveTranscript()
    if (hasBackend) {
      try {
        await apiClient.delete('/ai-copilot/history')
      } catch {
        // Ignore if backend endpoint is unavailable
      }
    }
  },
}

import type { LucideIcon } from 'lucide-react'
import { CalendarDays, Clock, Mail, TrendingDown, Trophy, Users, Wallet } from 'lucide-react'
import { DEFAULT_STARTER_PROMPTS } from '@/services/aiService'

/** "1 employee" / "2 employees". */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

export type CopilotPrompt = { label: string; prompt: string; icon?: LucideIcon }

/** Capability chips for the empty state and the Prompts popover. */
export const COPILOT_CAPABILITIES: CopilotPrompt[] = [
  { label: 'Workforce', prompt: DEFAULT_STARTER_PROMPTS[0].prompt, icon: Users },
  { label: 'Payroll audit', prompt: DEFAULT_STARTER_PROMPTS[1].prompt, icon: Wallet },
  { label: 'Leave summary', prompt: DEFAULT_STARTER_PROMPTS[2].prompt, icon: CalendarDays },
  { label: 'Attendance', prompt: 'Who has the best attendance this month?', icon: Clock },
  { label: 'Draft HR email', prompt: DEFAULT_STARTER_PROMPTS[3].prompt, icon: Mail },
  { label: 'Attrition risk', prompt: 'Who has the highest attrition risk in the company?', icon: TrendingDown },
  {
    label: 'Top performers',
    prompt: 'Who is the best employee of the year? Give their name so I can surprise them.',
    icon: Trophy,
  },
]

export type ComposerMode = 'ask' | 'analyze' | 'draft'

export const COMPOSER_MODES: Array<{ key: ComposerMode; label: string; prefix: string; placeholder: string }> = [
  { key: 'ask', label: 'Ask', prefix: '', placeholder: 'Ask about your team, payroll, leave…' },
  { key: 'analyze', label: 'Analyze', prefix: 'Analyze: ', placeholder: 'What should I analyze? Payroll, attendance, a file…' },
  { key: 'draft', label: 'Draft', prefix: 'Draft: ', placeholder: 'What should I draft? An HR email, a policy note…' },
]

export const UPGRADE_DISMISS_KEY = 'hrm.copilot.upgradeCardDismissed'

import { Check } from 'lucide-react'
import Badge, { type BadgeTone } from '@/shared/components/Badge'
import { EXIT_STEPS, EXIT_STATUS_LABEL, type ExitStatus } from './offboardingService'

const ORDER: ExitStatus[] = ['INITIATED', 'APPROVED', 'CLEARANCE', 'SETTLED', 'CLOSED']

export function ExitStatusBadge({ status }: { status: ExitStatus }) {
  const tone: BadgeTone =
    status === 'CLOSED' || status === 'SETTLED'
      ? 'success'
      : status === 'REJECTED' || status === 'WITHDRAWN'
        ? 'danger'
        : status === 'INITIATED'
          ? 'warning'
          : 'accent'
  return <Badge tone={tone}>{EXIT_STATUS_LABEL[status] ?? status}</Badge>
}

/** A small step bar: Started → Approved → Clearance → F&F settled → Closed. */
export default function ExitSteps({ status }: { status: ExitStatus }) {
  const current = ORDER.indexOf(status)
  if (current < 0) return <ExitStatusBadge status={status} />
  return (
    <ol className="flex items-center gap-1.5" aria-label="Exit progress">
      {EXIT_STEPS.map((step, i) => {
        const done = i < current || status === 'CLOSED'
        const active = i === current && status !== 'CLOSED'
        return (
          <li key={step.status} className="flex items-center gap-1.5">
            <span
              className={`flex size-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                done
                  ? 'bg-pine text-white'
                  : active
                    ? 'border-2 border-pine text-pine'
                    : 'border border-hairline-strong text-muted'
              }`}
              title={step.label}
            >
              {done ? <Check size={11} /> : i + 1}
            </span>
            <span className={`hidden text-[11px] xl:inline ${active ? 'font-medium text-ink' : 'text-muted'}`}>
              {step.label}
            </span>
            {i < EXIT_STEPS.length - 1 && <span className="h-px w-3 bg-hairline-strong" />}
          </li>
        )
      })}
    </ol>
  )
}

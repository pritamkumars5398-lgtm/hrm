import BrandLogo, { type Brand } from './BrandLogo'
import { Link } from 'react-router-dom'
import Button from '@/shared/components/Button'

type Integration = { name: string; brand: Brand; blurb: string }

const INTEGRATIONS: Integration[] = [
  { name: 'Slack', brand: 'slack', blurb: 'Leave and approval alerts in your channels.' },
  { name: 'Microsoft Teams', brand: 'microsoft', blurb: 'Approve requests and get alerts in Teams.' },
  { name: 'Google Workspace', brand: 'google', blurb: 'Sign in with Google and sync people and calendars.' },
  { name: 'Microsoft 365 / Outlook', brand: 'microsoft', blurb: 'Put approved leave and holidays on Outlook calendars.' },
  { name: 'Zoho Books', brand: 'zoho', blurb: 'Send payroll and expense entries to your books.' },
  { name: 'Tally', brand: 'tally', blurb: 'Export payroll vouchers straight into Tally.' },
  { name: 'QuickBooks', brand: 'quickbooks', blurb: 'Post payroll journals and expense claims.' },
  { name: 'Razorpay Payroll', brand: 'razorpay', blurb: 'Pay salaries from your approved payroll runs.' },
  { name: 'WhatsApp Business', brand: 'whatsapp', blurb: 'Payslips, reminders and alerts on WhatsApp.' },
  { name: 'Zapier', brand: 'zapier', blurb: 'Connect Keystone to thousands of other apps.' },
  { name: 'Biometric devices (ZKTeco/eSSL)', brand: 'biometric', blurb: 'Pull check-ins from office attendance devices.' },
  { name: 'Jira', brand: 'jira', blurb: 'Link timesheets and projects to Jira work.' },
]

export default function IntegrationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink">Integrations</h1>
        <p className="mt-1 max-w-xl text-[13px] text-muted">
          Connect Keystone to the tools your company already uses. These are on the way. Until then, you can build
          your own with an API key or the MCP server.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {INTEGRATIONS.map(({ name, brand, blurb }) => (
          <div key={name} className="flex flex-col rounded-xl bg-surface p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-9 items-center justify-center">
                <BrandLogo brand={brand} size={36} />
              </span>
              <span className="inline-flex items-center rounded-full bg-gold-tint px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-gold-deep">
                Coming soon
              </span>
            </div>
            <p className="mt-4 text-[14px] font-medium text-ink">{name}</p>
            <p className="mt-1 flex-1 text-[13px] text-muted">{blurb}</p>
            <span className="mt-4 inline-flex self-start" title="Coming soon">
              <Button type="button" variant="secondary" size="sm" disabled aria-label={`Notify me about ${name} (coming soon)`}>
                Notify me
              </Button>
            </span>
          </div>
        ))}
      </div>

      <p className="text-[12px] text-muted">
        Need one sooner? Use <Link to="/dashboard/developers/api-keys" className="text-pine hover:text-pine-deep">API keys</Link> or
        the <Link to="/dashboard/developers/mcp" className="text-pine hover:text-pine-deep">MCP server</Link>.
      </p>
    </div>
  )
}

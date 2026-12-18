import { useState } from 'react'
import { Check, Copy, KeyRound, Server, Terminal, Monitor, Code2 } from 'lucide-react'
import Badge from '@/shared/components/Badge'
import Button from '@/shared/components/Button'
import { Tabs, TabPanel, type TabItem } from '@/shared/components/Tabs'
import { env, hasBackend } from '@/config/env'

/** Mirrors hrm-backend/src/mcp/mcp.tools.ts. All tools are read-only. */
const TOOLS: Array<{ name: string; does: string; needs: string }> = [
  { name: 'search_employees', does: 'Find people by name, code, job title or department.', needs: 'employees.view' },
  { name: 'get_employee', does: 'One person’s work profile. Never pay or bank details.', needs: 'employees.view' },
  { name: 'attendance_summary', does: 'Present, late, on leave and absent for a day.', needs: 'attendance.view or attendance.manage' },
  { name: 'list_leave_requests', does: 'Leave requests by status and dates.', needs: 'leave.view, leave.approve or leave.manage' },
  { name: 'leave_balances', does: 'Leave left this year for one person.', needs: 'leave.view or employees.view' },
  { name: 'list_holidays', does: 'The company holiday calendar.', needs: 'Any key' },
  { name: 'list_pending_approvals', does: 'Requests waiting for a decision the key may make.', needs: 'Any approval right' },
  { name: 'headcount_report', does: 'Headcount by department, type and location.', needs: 'reports.view or employees.view' },
  { name: 'company_info', does: 'Name, time zone, working days and employee count.', needs: 'Any key' },
]

type SetupTab = 'claude-code' | 'desktop' | 'curl'

const SETUP_TABS: TabItem<SetupTab>[] = [
  { key: 'claude-code', label: 'Claude Code', icon: Terminal },
  { key: 'desktop', label: 'Claude Desktop & others', icon: Monitor },
  { key: 'curl', label: 'Test with cURL', icon: Code2 },
]

function serverUrl(): string {
  const base = env.apiBaseUrl ?? (typeof window !== 'undefined' ? window.location.origin : '')
  return `${base.replace(/\/+$/, '')}/mcp`
}

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }
  return (
    <Button type="button" variant="secondary" size="sm" onClick={() => void copy()}>
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? 'Copied' : label}
    </Button>
  )
}

function CodeBlock({ code }: { code: string }) {
  return (
    <div className="space-y-2">
      <pre className="overflow-x-auto rounded-ctl bg-wash px-3 py-3 font-mono text-[12px] leading-relaxed text-ink whitespace-pre">
        {code}
      </pre>
      <div className="flex justify-end">
        <CopyButton text={code} />
      </div>
    </div>
  )
}

export default function McpPage() {
  const [tab, setTab] = useState<SetupTab>('claude-code')
  const url = serverUrl()

  const claudeCode = `claude mcp add --transport http keystone ${url} \\\n  --header "Authorization: Bearer <your API key>"`

  const desktopConfig = JSON.stringify(
    {
      mcpServers: {
        keystone: {
          type: 'http',
          url,
          headers: { Authorization: 'Bearer <your API key>' },
        },
      },
    },
    null,
    2,
  )

  const curl = `curl -X POST ${url} \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -H "Authorization: Bearer <your API key>" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'`

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-ink">MCP server</h1>
          <p className="mt-1 max-w-xl text-[13px] text-muted">
            MCP lets AI assistants like Claude read your company data safely, using an API key you control.
          </p>
        </div>
        <Button size="sm" to="/dashboard/developers/api-keys">
          <KeyRound size={14} /> Create an API key
        </Button>
      </div>

      {!hasBackend && (
        <div className="rounded-xl bg-gold-tint p-4 text-[13px] text-gold-deep">
          The MCP server runs on the backend. Connect the app to the API to use it.
        </div>
      )}

      <div className="rounded-xl bg-surface p-5">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-pine-tint text-pine-deep">
            <Server size={16} />
          </span>
          <p className="text-[14px] font-medium text-ink">Server URL</p>
          <Badge tone="accent">Read-only</Badge>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <code className="min-w-0 flex-1 break-all rounded-ctl border border-hairline bg-wash px-3 py-2 font-mono text-[12px] text-ink">
            {url}
          </code>
          <CopyButton text={url} />
        </div>
        <p className="mt-2 text-[12px] text-muted">
          Send your key as <span className="font-mono">Authorization: Bearer ks_live_…</span>. Each tool only sees
          your company, and only what the key’s permissions allow.
        </p>
      </div>

      <div className="rounded-xl bg-surface p-5">
        <p className="text-[14px] font-medium text-ink">Set it up</p>
        <Tabs tabs={SETUP_TABS} value={tab} onChange={setTab} className="mt-3" aria-label="Setup guides" />
        <TabPanel tabKey={tab} className="pt-4">
          {tab === 'claude-code' && (
            <div className="space-y-3">
              <p className="text-[13px] text-ink">Run this in your terminal, with your API key in place of the placeholder.</p>
              <CodeBlock code={claudeCode} />
            </div>
          )}
          {tab === 'desktop' && (
            <div className="space-y-3">
              <p className="text-[13px] text-ink">
                Add this to your client’s MCP config file (for Claude Desktop, Settings → Developer → Edit config).
                Clients that support remote HTTP servers take the same URL and header.
              </p>
              <CodeBlock code={desktopConfig} />
            </div>
          )}
          {tab === 'curl' && (
            <div className="space-y-3">
              <p className="text-[13px] text-ink">
                A quick check that your key works. You should get back the server name <span className="font-mono">keystone-hrm</span>.
              </p>
              <CodeBlock code={curl} />
            </div>
          )}
        </TabPanel>
      </div>

      <div className="rounded-xl bg-surface p-5">
        <p className="text-[14px] font-medium text-ink">Tools</p>
        <p className="mt-1 text-[13px] text-muted">What an assistant can ask for. None of them change data.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-hairline text-[12px] text-muted">
                <th className="py-2 pr-4 font-medium">Tool</th>
                <th className="py-2 pr-4 font-medium">What it does</th>
                <th className="py-2 font-medium">Key needs</th>
              </tr>
            </thead>
            <tbody>
              {TOOLS.map((t) => (
                <tr key={t.name} className="border-b border-hairline last:border-0 align-top">
                  <td className="py-3 pr-4 font-mono text-[12px] text-ink whitespace-nowrap">{t.name}</td>
                  <td className="py-3 pr-4 text-ink">{t.does}</td>
                  <td className="py-3">
                    <Badge>{t.needs}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

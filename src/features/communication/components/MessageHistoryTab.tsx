import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Bell, Mail, RefreshCw, Smartphone } from 'lucide-react'
import Card from '@/shared/components/Card'
import Badge from '@/shared/components/Badge'
import Drawer from '@/shared/components/Drawer'
import { communicationService, type SentMessage } from '@/services/communicationService'

function errorText(err: unknown, fallback: string) {
  return err instanceof Error && err.message ? err.message : fallback
}

function audienceText(m: SentMessage) {
  if (m.audienceType === 'ALL') return 'Everyone'
  if (m.audienceType === 'DEPARTMENT') return m.departments.join(', ')
  return `${m.employeeCount} selected ${m.employeeCount === 1 ? 'person' : 'people'}`
}

const CHANNEL_ICON = { IN_APP: Bell, EMAIL: Mail, WHATSAPP: Smartphone } as const

/** Everything this company has sent from Compose, newest first. */
export default function MessageHistoryTab({ refreshKey }: { refreshKey: number }) {
  const [items, setItems] = useState<SentMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<SentMessage | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await communicationService.history())
    } catch (err) {
      setError(errorText(err, 'Could not load sent messages.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  const openDetail = async (m: SentMessage) => {
    setOpen(m)
    try {
      setOpen(await communicationService.getOne(m.id))
    } catch {
      // The list row already has everything except selected names.
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button
          onClick={() => void load()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-ctl border border-hairline bg-surface hover:bg-wash text-xs font-medium text-ink cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-ctl text-xs flex items-center gap-2">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <Card flush>
        {loading ? (
          <div className="p-10 text-center text-xs text-muted">Loading...</div>
        ) : items.length === 0 && !error ? (
          <div className="p-10 text-center text-xs text-muted">Nothing sent yet.</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-wash/50 text-muted text-left">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Subject</th>
                <th className="px-4 py-2.5 font-semibold">To</th>
                <th className="px-4 py-2.5 font-semibold">Channels</th>
                <th className="px-4 py-2.5 font-semibold">Sent by</th>
                <th className="px-4 py-2.5 font-semibold">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {items.map((m) => (
                <tr key={m.id} onClick={() => void openDetail(m)} className="hover:bg-wash/40 cursor-pointer">
                  <td className="px-4 py-2.5 font-semibold text-ink max-w-[260px] truncate">{m.subject}</td>
                  <td className="px-4 py-2.5 text-ink">
                    {audienceText(m)} <span className="text-muted">({m.recipientCount})</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-1.5 text-muted">
                      {m.channels.map((c) => {
                        const Icon = CHANNEL_ICON[c]
                        return <Icon key={c} size={13} aria-label={c} />
                      })}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-ink">{m.sentByName}</td>
                  <td className="px-4 py-2.5 text-muted">{new Date(m.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Drawer open={open !== null} onClose={() => setOpen(null)} title={open?.subject ?? ''}>
        {open && (
          <div className="space-y-4 text-xs">
            <p className="text-muted">
              Sent by {open.sentByName} on {new Date(open.createdAt).toLocaleString()}
            </p>
            <p className="text-ink whitespace-pre-line leading-relaxed">{open.body}</p>
            <div className="space-y-1.5 pt-3 border-t border-hairline">
              <p>
                <span className="text-muted">To:</span> <span className="text-ink">{audienceText(open)}</span> ({open.recipientCount})
              </p>
              {open.recipientNames && open.recipientNames.length > 0 && (
                <p className="text-ink">{open.recipientNames.join(', ')}</p>
              )}
              <div className="flex flex-wrap gap-1.5">
                {open.channels.includes('IN_APP') && <Badge tone="success">In-app: {open.recipientCount}</Badge>}
                {open.channels.includes('EMAIL') && (
                  <Badge tone={open.emailFailed > 0 ? 'warning' : 'success'}>
                    Email: {open.emailSent} sent{open.emailFailed > 0 ? `, ${open.emailFailed} failed` : ''}
                  </Badge>
                )}
                {open.channels.includes('WHATSAPP') && (
                  <Badge tone={open.whatsappFailed > 0 ? 'warning' : 'success'}>
                    WhatsApp: {open.whatsappSent} sent{open.whatsappFailed > 0 ? `, ${open.whatsappFailed} not sent` : ''}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Bell, Mail, Send, Smartphone } from 'lucide-react'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import {
  communicationService,
  type Audience,
  type AudienceOptions,
  type Channel,
  type ChannelStatus,
  type SentMessage,
} from '@/services/communicationService'

type Props = {
  onSent: (message: SentMessage) => void
}

function errorText(err: unknown, fallback: string) {
  return err instanceof Error && err.message ? err.message : fallback
}

/** Write a message and send it in-app, by email or WhatsApp. */
export default function MessageComposeTab({ onSent }: Props) {
  const [status, setStatus] = useState<ChannelStatus | null>(null)
  const [audience, setAudience] = useState<AudienceOptions | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [channels, setChannels] = useState<Channel[]>(['IN_APP'])
  const [audienceType, setAudienceType] = useState<Audience>('ALL')
  const [departments, setDepartments] = useState<string[]>([])
  const [employeeIds, setEmployeeIds] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    Promise.all([communicationService.channels(), communicationService.audience()])
      .then(([s, a]) => {
        if (!alive) return
        setStatus(s)
        setAudience(a)
      })
      .catch((err) => alive && setLoadError(errorText(err, 'Could not load the compose form.')))
    return () => {
      alive = false
    }
  }, [])

  const recipientCount = useMemo(() => {
    if (!audience) return 0
    if (audienceType === 'ALL') return audience.employees.length
    if (audienceType === 'DEPARTMENT') return audience.employees.filter((e) => departments.includes(e.department)).length
    return employeeIds.length
  }, [audience, audienceType, departments, employeeIds])

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = audience?.employees ?? []
    return q ? list.filter((e) => `${e.name} ${e.department}`.toLowerCase().includes(q)) : list
  }, [audience, search])

  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!subject.trim() || !body.trim()) return setError('Add a subject and a message.')
    if (channels.length === 0) return setError('Pick at least one channel.')
    if (audienceType === 'DEPARTMENT' && departments.length === 0) return setError('Pick at least one department.')
    if (audienceType === 'SELECTED' && employeeIds.length === 0) return setError('Pick at least one person.')
    if (!confirm(`Send "${subject.trim()}" to ${recipientCount} ${recipientCount === 1 ? 'person' : 'people'}?`)) return

    setSending(true)
    try {
      const sent = await communicationService.send({
        subject: subject.trim(),
        body: body.trim(),
        channels,
        audienceType,
        ...(audienceType === 'DEPARTMENT' ? { departments } : {}),
        ...(audienceType === 'SELECTED' ? { employeeIds } : {}),
      })
      setSubject('')
      setBody('')
      setDepartments([])
      setEmployeeIds([])
      onSent(sent)
    } catch (err) {
      setError(errorText(err, 'Could not send the message.'))
    } finally {
      setSending(false)
    }
  }

  if (loadError) {
    return (
      <Card className="p-6 text-xs text-rose-700 flex items-center gap-2">
        <AlertCircle size={15} /> {loadError}
      </Card>
    )
  }
  if (!status || !audience) {
    return <div className="py-16 text-center text-xs text-muted">Loading...</div>
  }

  const channelRows: { key: Channel; label: string; icon: typeof Bell; available: boolean; reason?: string | null }[] = [
    { key: 'IN_APP', label: 'In-app', icon: Bell, available: true },
    { key: 'EMAIL', label: 'Email', icon: Mail, available: status.email.available, reason: status.email.reason },
    { key: 'WHATSAPP', label: 'WhatsApp', icon: Smartphone, available: status.whatsapp.available, reason: status.whatsapp.reason },
  ]

  return (
    <form onSubmit={handleSend} className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
      <Card className="lg:col-span-2 p-5 space-y-4">
        <div>
          <label className="block text-ink font-semibold mb-1" htmlFor="msg-subject">
            Subject
          </label>
          <input
            id="msg-subject"
            value={subject}
            maxLength={150}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Office closed on Friday"
            className="w-full px-3 py-2 rounded-ctl border border-hairline focus:border-pine focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-ink font-semibold mb-1" htmlFor="msg-body">
            Message
          </label>
          <textarea
            id="msg-body"
            rows={8}
            value={body}
            maxLength={5000}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your message..."
            className="w-full px-3 py-2 rounded-ctl border border-hairline focus:border-pine focus:outline-none resize-y"
          />
        </div>

        <div>
          <span className="block text-ink font-semibold mb-1.5">Send by</span>
          <div className="flex flex-wrap gap-2">
            {channelRows.map((c) => {
              const on = channels.includes(c.key)
              return (
                <button
                  key={c.key}
                  type="button"
                  disabled={!c.available}
                  onClick={() => setChannels((prev) => toggle(prev, c.key))}
                  aria-pressed={on}
                  title={c.available ? undefined : c.reason ?? 'Not set up'}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-ctl border transition ${
                    !c.available
                      ? 'border-hairline text-muted opacity-60 cursor-not-allowed'
                      : on
                        ? 'border-pine bg-pine-tint text-pine-deep font-semibold cursor-pointer'
                        : 'border-hairline text-ink hover:bg-wash cursor-pointer'
                  }`}
                >
                  <c.icon size={14} />
                  {c.label}
                  {!c.available && <span className="text-[10px]">· {c.reason ?? 'Not set up'}</span>}
                </button>
              )
            })}
          </div>
          {channels.includes('WHATSAPP') && (
            <p className="text-[11px] text-muted mt-1.5">WhatsApp goes only to people with a phone number on file.</p>
          )}
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div>
          <span className="block text-ink font-semibold mb-1.5">To</span>
          <div className="flex gap-1.5">
            {(
              [
                ['ALL', 'Everyone'],
                ['DEPARTMENT', 'Departments'],
                ['SELECTED', 'People'],
              ] as [Audience, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAudienceType(key)}
                className={`flex-1 px-2 py-1.5 rounded-ctl border transition cursor-pointer ${
                  audienceType === key ? 'border-pine bg-pine-tint text-pine-deep font-semibold' : 'border-hairline hover:bg-wash'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {audienceType === 'DEPARTMENT' && (
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {audience.departments.length === 0 && <p className="text-muted">No departments yet.</p>}
            {audience.departments.map((d) => (
              <label key={d} className="flex items-center gap-2 py-1 cursor-pointer">
                <input type="checkbox" checked={departments.includes(d)} onChange={() => setDepartments((p) => toggle(p, d))} />
                <span className="text-ink">{d}</span>
              </label>
            ))}
          </div>
        )}

        {audienceType === 'SELECTED' && (
          <div className="space-y-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search people"
              className="w-full px-3 py-1.5 rounded-ctl border border-hairline focus:border-pine focus:outline-none"
            />
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {filteredPeople.map((p) => (
                <label key={p.id} className="flex items-center gap-2 py-1 cursor-pointer">
                  <input type="checkbox" checked={employeeIds.includes(p.id)} onChange={() => setEmployeeIds((prev) => toggle(prev, p.id))} />
                  <span className="text-ink">{p.name}</span>
                  <span className="text-muted text-[10px]">{p.department}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-hairline space-y-3">
          <p className="text-muted">
            Goes to <strong className="text-ink">{recipientCount}</strong> {recipientCount === 1 ? 'person' : 'people'}.
          </p>
          {error && (
            <p className="text-rose-700 flex items-center gap-1.5">
              <AlertCircle size={13} /> {error}
            </p>
          )}
          <Button type="submit" size="sm" disabled={sending || recipientCount === 0} className="w-full">
            <Send size={14} /> {sending ? 'Sending...' : 'Send message'}
          </Button>
        </div>
      </Card>
    </form>
  )
}

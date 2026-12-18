import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AlertCircle, Check, Copy, KeyRound, Plus, RefreshCw } from 'lucide-react'
import Badge, { type BadgeTone } from '@/shared/components/Badge'
import Button from '@/shared/components/Button'
import Input from '@/shared/components/Input'
import Modal from '@/shared/components/Modal'
import { hasBackend } from '@/config/env'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission, PERMISSION_KEY_GROUPS } from '@/shared/config/navigation'
import {
  apiKeysService,
  type ApiKey,
  type ApiKeyStatus,
  type CreateApiKeyInput,
} from '@/services/apiKeysService'

const EXPIRY_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: '365', label: '1 year' },
  { value: 'never', label: 'Never' },
]

const STATUS_TONE: Record<ApiKeyStatus, BadgeTone> = {
  active: 'success',
  expired: 'neutral',
  revoked: 'neutral',
}

const STATUS_LABEL: Record<ApiKeyStatus, string> = {
  active: 'Active',
  expired: 'Expired',
  revoked: 'Revoked',
}

/** Keys can't manage keys, so the Developers group is never offered as a scope. */
const SCOPE_GROUPS = PERMISSION_KEY_GROUPS.filter((g) => g.label !== 'Developers')

function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function scopeLabel(scope: string): string {
  return scope === '*' ? 'Full access' : scope
}

export default function ApiKeysPage() {
  const permissions = useAuthStore((s) => s.user?.permissions ?? [])
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [revealed, setRevealed] = useState<{ name: string; key: string } | null>(null)
  const [toRevoke, setToRevoke] = useState<ApiKey | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setKeys(await apiKeysService.list())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load API keys.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const activeCount = keys.filter((k) => k.status === 'active').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-ink">API keys</h1>
          <p className="mt-1 max-w-xl text-[13px] text-muted">
            Let your own tools read or change company data. A key acts as the person who made it, only
            within the permissions you pick.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <RefreshCw size={14} /> Refresh
          </Button>
          <Button size="sm" onClick={() => setCreating(true)} disabled={!hasBackend || activeCount >= 20}>
            <Plus size={14} /> Create key
          </Button>
        </div>
      </div>

      {!hasBackend && (
        <div className="rounded-xl bg-gold-tint p-4 text-[13px] text-gold-deep">
          API keys need the backend. Connect the app to the API to create one.
        </div>
      )}

      <div className="rounded-xl bg-surface p-4">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-muted">
            <RefreshCw size={16} className="animate-spin" /> Loading keys…
          </div>
        ) : error ? (
          <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-ink">
            <AlertCircle size={16} className="text-gold-deep" /> {error}
            <button type="button" onClick={() => void load()} className="ml-2 text-[12px] text-pine underline">
              Try again
            </button>
          </div>
        ) : keys.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-pine-tint text-pine-deep">
              <KeyRound size={20} />
            </span>
            <p className="text-[14px] font-medium text-ink">No API keys yet</p>
            <p className="max-w-sm text-[13px] text-muted">Create a key to connect a script, a sheet or another app.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-hairline text-[12px] text-muted">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Key</th>
                  <th className="py-2 pr-4 font-medium">Permissions</th>
                  <th className="py-2 pr-4 font-medium">Created</th>
                  <th className="py-2 pr-4 font-medium">Last used</th>
                  <th className="py-2 pr-4 font-medium">Expires</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id} className="border-b border-hairline last:border-0 align-top">
                    <td className="py-3 pr-4 font-medium text-ink">{k.name}</td>
                    <td className="py-3 pr-4 font-mono text-[12px] text-ink whitespace-nowrap">
                      {k.prefix}…{k.last4}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex max-w-xs flex-wrap gap-1">
                        {k.scopes.slice(0, 4).map((s) => (
                          <Badge key={s} tone={s === '*' ? 'accent' : 'neutral'}>
                            {scopeLabel(s)}
                          </Badge>
                        ))}
                        {k.scopes.length > 4 && <Badge>+{k.scopes.length - 4} more</Badge>}
                      </div>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-ink">
                      {formatDate(k.createdAt)}
                      {k.createdByName && <div className="text-[12px] text-muted">by {k.createdByName}</div>}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-ink">
                      {k.lastUsedAt ? formatDate(k.lastUsedAt) : 'Never'}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-ink">
                      {k.expiresAt ? formatDate(k.expiresAt) : 'Never'}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={STATUS_TONE[k.status]}>{STATUS_LABEL[k.status]}</Badge>
                    </td>
                    <td className="py-3 text-right">
                      {k.status !== 'revoked' && (
                        <Button variant="ghost" size="sm" onClick={() => setToRevoke(k)}>
                          Revoke
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-[12px] text-muted">
        Send the key as <span className="font-mono">Authorization: Bearer ks_live_…</span>. Up to 20 active keys per
        company.
      </p>

      <CreateKeyModal
        open={creating}
        permissions={permissions}
        onClose={() => setCreating(false)}
        onCreated={(name, key) => {
          setCreating(false)
          setRevealed({ name, key })
          void load()
        }}
      />

      <RevealKeyModal revealed={revealed} onClose={() => setRevealed(null)} />

      <RevokeKeyModal
        apiKey={toRevoke}
        onClose={() => setToRevoke(null)}
        onRevoked={() => {
          setToRevoke(null)
          void load()
        }}
      />
    </div>
  )
}

function CreateKeyModal({
  open,
  permissions,
  onClose,
  onCreated,
}: {
  open: boolean
  permissions: string[]
  onClose: () => void
  onCreated: (name: string, key: string) => void
}) {
  const [name, setName] = useState('')
  const [expiry, setExpiry] = useState('90')
  const [scopes, setScopes] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isOwner = permissions.includes('*')

  // Only scopes this person holds can go on a key.
  const groups = useMemo(
    () =>
      SCOPE_GROUPS.map((g) => ({ ...g, keys: g.keys.filter((k) => hasPermission(permissions, k.key)) })).filter(
        (g) => g.keys.length > 0,
      ),
    [permissions],
  )
  const readOnlyKeys = useMemo(
    () => groups.flatMap((g) => g.keys.map((k) => k.key)).filter((k) => k.endsWith('.view')),
    [groups],
  )

  useEffect(() => {
    if (open) {
      setName('')
      setExpiry('90')
      setScopes([])
      setError(null)
    }
  }, [open])

  const fullAccess = scopes.includes('*')
  const toggle = (key: string) =>
    setScopes((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev.filter((k) => k !== '*'), key]))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Give the key a name.')
    if (scopes.length === 0) return setError('Pick at least one permission.')
    setSaving(true)
    setError(null)
    try {
      const input: CreateApiKeyInput = {
        name: name.trim(),
        scopes,
        expiresInDays: expiry === 'never' ? null : (Number(expiry) as 30 | 90 | 365),
      }
      const created = await apiKeysService.create(input)
      onCreated(created.apiKey.name, created.key)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the key.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create API key" description="Pick only what the tool needs.">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Name" placeholder="e.g. Payroll sheet sync" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />

        <div>
          <label htmlFor="api-key-expiry" className="block text-[13px] font-medium">
            Expires after
          </label>
          <select
            id="api-key-expiry"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-ctl border border-hairline bg-surface px-3 text-[14px] focus:border-pine focus:outline-none"
          >
            {EXPIRY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium">Permissions</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setScopes(readOnlyKeys)}
                disabled={readOnlyKeys.length === 0}
                className="rounded-full bg-pine-tint px-2.5 py-1 text-[12px] text-pine-deep disabled:opacity-50"
              >
                Read only
              </button>
              <button
                type="button"
                onClick={() => setScopes([])}
                className="rounded-full bg-wash px-2.5 py-1 text-[12px] text-muted"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="mt-2 max-h-64 space-y-3 overflow-y-auto rounded-ctl border border-hairline p-3">
            {isOwner && (
              <label className="flex items-start gap-2 text-[13px]">
                <input type="checkbox" checked={fullAccess} onChange={() => setScopes(fullAccess ? [] : ['*'])} className="mt-0.5 accent-pine" />
                <span>
                  <span className="font-medium text-ink">Full access</span>
                  <span className="block text-[12px] text-muted">Everything you can do. Use with care.</span>
                </span>
              </label>
            )}
            {groups.map((g) => (
              <div key={g.label}>
                <p className="text-[12px] text-muted">{g.label}</p>
                <div className="mt-1 space-y-1">
                  {g.keys.map((k) => (
                    <label key={k.key} className={`flex items-center gap-2 text-[13px] ${fullAccess ? 'opacity-50' : ''}`}>
                      <input
                        type="checkbox"
                        disabled={fullAccess}
                        checked={fullAccess || scopes.includes(k.key)}
                        onChange={() => toggle(k.key)}
                        className="accent-pine"
                      />
                      <span className="text-ink">{k.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-[12px] text-muted">
            {fullAccess ? 'Full access' : `${scopes.length} selected`}
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-ctl bg-gold-tint px-3 py-2 text-[13px] text-gold-deep">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? 'Creating…' : 'Create key'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function RevealKeyModal({ revealed, onClose }: { revealed: { name: string; key: string } | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (revealed) setCopied(false)
  }, [revealed])

  const copy = async () => {
    if (!revealed) return
    try {
      await navigator.clipboard.writeText(revealed.key)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Modal open={revealed !== null} onClose={onClose} title="Copy your new key" description={revealed?.name}>
      <div className="space-y-4">
        <div className="rounded-ctl bg-gold-tint px-3 py-2 text-[13px] text-gold-deep">
          You won't see this key again. Copy it now and keep it somewhere safe.
        </div>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 break-all rounded-ctl border border-hairline bg-wash px-3 py-2 font-mono text-[12px] text-ink">
            {revealed?.key}
          </code>
          <Button type="button" variant="secondary" size="sm" onClick={() => void copy()}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <div className="flex justify-end">
          <Button type="button" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function RevokeKeyModal({
  apiKey,
  onClose,
  onRevoked,
}: {
  apiKey: ApiKey | null
  onClose: () => void
  onRevoked: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (apiKey) setError(null)
  }, [apiKey])

  const revoke = async () => {
    if (!apiKey) return
    setBusy(true)
    setError(null)
    try {
      await apiKeysService.revoke(apiKey.id)
      onRevoked()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not revoke the key.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={apiKey !== null}
      onClose={onClose}
      title="Revoke this key?"
      description={apiKey ? `${apiKey.name} (${apiKey.prefix}…${apiKey.last4}) stops working at once. This can't be undone.` : undefined}
    >
      <div className="space-y-4">
        {error && (
          <p role="alert" className="rounded-ctl bg-gold-tint px-3 py-2 text-[13px] text-gold-deep">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="danger" size="sm" onClick={() => void revoke()} disabled={busy}>
            {busy ? 'Revoking…' : 'Revoke key'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

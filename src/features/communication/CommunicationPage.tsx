import { useState } from 'react'
import { CheckCircle2, History, MessageSquare, Send, Sliders } from 'lucide-react'
import Card from '@/shared/components/Card'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import MessageComposeTab from './components/MessageComposeTab'
import MessageHistoryTab from './components/MessageHistoryTab'
import AutoNotificationsTab from './components/AutoNotificationsTab'

type Tab = 'COMPOSE' | 'HISTORY' | 'AUTO'

/** Keys the backend accepts for saving automatic notification settings. */
const SETTINGS_KEYS = [
  'employees.manage',
  'announcements.manage',
  'notifications.manage',
  'communication.manage',
  'settings.manage',
]

export default function CommunicationPage() {
  const user = useAuthStore((s) => s.user)
  const perms = user?.permissions ?? []
  const canSend = hasPermission(perms, 'communication.manage')
  const canAuto = SETTINGS_KEYS.some((k) => hasPermission(perms, k))

  const tabs: { key: Tab; label: string; icon: typeof Send }[] = [
    ...(canSend
      ? [
          { key: 'COMPOSE' as Tab, label: 'Compose', icon: Send },
          { key: 'HISTORY' as Tab, label: 'Sent', icon: History },
        ]
      : []),
    ...(canAuto ? [{ key: 'AUTO' as Tab, label: 'Automatic notifications', icon: Sliders }] : []),
  ]

  const [active, setActive] = useState<Tab>(tabs[0]?.key ?? 'COMPOSE')
  const [toast, setToast] = useState<string | null>(null)
  const [historyKey, setHistoryKey] = useState(0)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 4000)
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white text-xs font-semibold rounded-2xl shadow-xl border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-6 rounded-2xl border border-teal-500/20 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <MessageSquare size={14} /> Company messages
          </div>
          <h1 className="text-2xl font-bold font-display">Communication</h1>
          <p className="text-slate-300 text-sm mt-1">Send a message to everyone, a department or chosen people.</p>
        </div>
      </div>

      {tabs.length === 0 ? (
        <Card className="p-10 text-center text-xs text-muted">
          <p className="font-semibold text-ink text-sm">You don't send company messages</p>
          <p className="mt-1">Messages sent to you appear under Notifications.</p>
        </Card>
      ) : (
        <>
          <div className="flex items-center gap-2 bg-white p-2 rounded-xl w-fit">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setActive(t.key)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                  active === t.key ? 'bg-slate-900 text-white' : 'text-muted hover:bg-wash'
                }`}
              >
                <t.icon size={14} />
                {t.label}
              </button>
            ))}
          </div>

          {active === 'COMPOSE' && canSend && (
            <MessageComposeTab
              onSent={(m) => {
                showToast(`Sent to ${m.recipientCount} ${m.recipientCount === 1 ? 'person' : 'people'}.`)
                setHistoryKey((k) => k + 1)
              }}
            />
          )}
          {active === 'HISTORY' && canSend && <MessageHistoryTab refreshKey={historyKey} />}
          {active === 'AUTO' && canAuto && <AutoNotificationsTab onSuccess={showToast} />}
        </>
      )}
    </div>
  )
}

import React, { useState } from 'react'
import {
  Megaphone,
  History,
  Sliders,
  CheckCircle2,
  Sparkles,
  Send,
  Plus,
} from 'lucide-react'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import { Tabs, TabPanel } from '@/shared/components/Tabs'
import ComposeTab from './components/ComposeTab'
import HistoryTab from './components/HistoryTab'
import AutoNotificationsTab from './components/AutoNotificationsTab'
import type { CreateBroadcastPayload } from '@/services/notificationsService'

type TabType = 'COMPOSE' | 'HISTORY' | 'AUTO'

export default function AnnouncementsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('COMPOSE')
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [draftToCompose, setDraftToCompose] = useState<Partial<CreateBroadcastPayload> | undefined>(undefined)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 4000)
  }

  const handleDuplicateToCompose = (payload: Partial<CreateBroadcastPayload>) => {
    setDraftToCompose(payload)
    setActiveTab('COMPOSE')
    showToast('Announcement duplicated to Compose form!')
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white text-xs font-semibold rounded-2xl shadow-xl border border-white/10 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-100">
              <Megaphone className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold font-serif tracking-tight text-ink">
                Announcements & Alerts
              </h1>
              <p className="text-xs text-ink-muted mt-0.5">
                Send festive holidays, corporate news, and policy updates to employee mobile apps and web notification bell.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Action in Header */}
        <div className="flex items-center gap-2">
          {activeTab !== 'COMPOSE' && (
            <Button
              size="sm"
              onClick={() => setActiveTab('COMPOSE')}
              className="bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>New Announcement</span>
            </Button>
          )}
        </div>
      </div>

      {/* Top 3 Navigation Tabs */}
      <Tabs<TabType>
        aria-label="Announcements sections"
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { key: 'COMPOSE', label: 'Compose Alert', icon: Send },
          { key: 'HISTORY', label: 'Broadcast History & Audit', icon: History },
          { key: 'AUTO', label: 'Auto Notifications', icon: Sliders },
        ]}
      />

      {/* TAB CONTENT */}
      <TabPanel tabKey={activeTab}>
        {activeTab === 'COMPOSE' && (
          <ComposeTab
            onSuccess={showToast}
            initialDraft={draftToCompose}
          />
        )}

        {activeTab === 'HISTORY' && (
          <HistoryTab
            onDuplicate={handleDuplicateToCompose}
            onSuccess={showToast}
          />
        )}

        {activeTab === 'AUTO' && (
          <AutoNotificationsTab onSuccess={showToast} />
        )}
      </TabPanel>
    </div>
  )
}

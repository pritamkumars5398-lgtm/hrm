import React, { useState, useEffect } from 'react'
import {
  Bell,
  CheckCircle2,
  Clock,
  LogOut,
  Calendar,
  CreditCard,
  Cake,
  AlertTriangle,
  Save,
  Send,
  Sparkles,
} from 'lucide-react'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import {
  notificationsService,
  type NotificationSettings,
} from '@/services/notificationsService'

type AutoNotificationsTabProps = {
  onSuccess: (msg: string) => void
}

interface EventConfig {
  key: keyof NotificationSettings
  title: string
  description: string
  icon: typeof Bell
  color: string
  defaultTemplate: string
  availableVars: string[]
}

const EVENTS: EventConfig[] = [
  {
    key: 'clockInSuccess',
    title: 'Clock-In Confirmation',
    description: 'Instant notification dispatched when an employee punches in successfully.',
    icon: CheckCircle2,
    color: 'text-emerald-600 bg-emerald-50',
    defaultTemplate: 'You clocked in at {time}. Have a productive day at {company_name}!',
    availableVars: ['{employee_name}', '{time}', '{date}', '{company_name}'],
  },
  {
    key: 'clockOutSuccess',
    title: 'Clock-Out Confirmation',
    description: 'Dispatched when an employee punches out for the day.',
    icon: LogOut,
    color: 'text-blue-600 bg-blue-50',
    defaultTemplate: 'You clocked out at {time}. Total workday logged. See you tomorrow!',
    availableVars: ['{employee_name}', '{time}', '{date}', '{company_name}'],
  },
  {
    key: 'lateArrivalAlert',
    title: 'Late Arrival Notice',
    description: 'Alert sent when punch-in occurs after the company 09:30 AM cutoff threshold.',
    icon: Clock,
    color: 'text-amber-600 bg-amber-50',
    defaultTemplate: 'You checked in late at {time}. Please ensure future arrivals align with policy.',
    availableVars: ['{employee_name}', '{time}', '{date}'],
  },
  {
    key: 'missedClockInReminder',
    title: 'Missed Clock-In Morning Reminder',
    description: 'Dispatched at 10:00 AM to scheduled employees with no attendance record.',
    icon: AlertTriangle,
    color: 'text-orange-600 bg-orange-50',
    defaultTemplate: 'Friendly reminder: You have not punched in today as of {time}. Please check in.',
    availableVars: ['{employee_name}', '{time}', '{date}'],
  },
  {
    key: 'leaveStatusAlert',
    title: 'Leave Request Approved / Rejected',
    description: 'Notifies employee as soon as manager or HR renders a decision on leave.',
    icon: Calendar,
    color: 'text-purple-600 bg-purple-50',
    defaultTemplate: 'Your {leave_type} leave request from {from} to {to} has been decided.',
    availableVars: ['{employee_name}', '{leave_type}', '{from}', '{to}'],
  },
  {
    key: 'payslipGeneratedAlert',
    title: 'Payslip Finalized & Ready',
    description: 'Sent when monthly payroll run is finalized by Finance/HR.',
    icon: CreditCard,
    color: 'text-teal-600 bg-teal-50',
    defaultTemplate: 'Your payslip for {date} has been finalized. Net disbursement ready.',
    availableVars: ['{employee_name}', '{date}', '{net_salary}'],
  },
  {
    key: 'timesheetReminder',
    title: 'Friday Timesheet Submission Reminder',
    description: 'Automated weekly alert on Friday at 4:00 PM reminding team to log tasks.',
    icon: Clock,
    color: 'text-indigo-600 bg-indigo-50',
    defaultTemplate: 'Please submit your weekly task log and timesheet before 5:00 PM today.',
    availableVars: ['{employee_name}', '{date}'],
  },
  {
    key: 'birthdayAnniversaryAlert',
    title: 'Birthday & Work Anniversary Greetings',
    description: 'Automated celebratory greeting dispatched on employee milestone dates.',
    icon: Cake,
    color: 'text-pink-600 bg-pink-50',
    defaultTemplate: 'Happy Birthday, {employee_name}! Wishing you a wonderful year ahead from all of us 🎂',
    availableVars: ['{employee_name}', '{company_name}'],
  },
]

export default function AutoNotificationsTab({ onSuccess }: AutoNotificationsTabProps) {
  const [settings, setSettings] = useState<NotificationSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [templates, setTemplates] = useState<Record<string, string>>({})
  const [testingKey, setTestingKey] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const data = await notificationsService.getSettings()
        setSettings(data)
        const initialTmpls: Record<string, string> = {}
        for (const ev of EVENTS) {
          initialTmpls[ev.key] =
            data.templates?.[ev.key] || ev.defaultTemplate
        }
        setTemplates(initialTmpls)
      } catch (err) {
        setLoadError(err instanceof Error && err.message ? err.message : 'Could not load notification settings.')
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  const handleToggle = (key: keyof NotificationSettings) => {
    if (!settings) return
    setSettings({
      ...settings,
      [key]: !settings[key],
    })
  }

  const handleTemplateChange = (key: string, val: string) => {
    setTemplates((prev) => ({ ...prev, [key]: val }))
  }

  const handleSendTest = async (ev: EventConfig) => {
    setTestingKey(ev.key)
    try {
      await notificationsService.sendTestPush()
      onSuccess(`Test notification for "${ev.title}" sent to your device!`)
    } catch {
      alert('Could not dispatch test push.')
    } finally {
      setTestingKey(null)
    }
  }

  const handleSave = async () => {
    if (!settings) return
    setSaving(true)
    try {
      await notificationsService.updateSettings({
        ...settings,
        templates,
      })
      onSuccess('Automatic notification settings and templates successfully saved!')
    } catch (err) {
      alert(err instanceof Error && err.message ? err.message : 'Failed to save settings.')
    } finally {
      setSaving(false)
    }
  }

  if (loadError) {
    return (
      <div className="py-16 text-center text-xs text-rose-700" role="alert">
        {loadError}
      </div>
    )
  }

  if (loading || !settings) {
    return <div className="py-16 text-center text-xs text-ink-muted">Loading automation configurations...</div>
  }

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header Info Banner */}
      <Card className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-700" />
            <span>Server-Driven System Notification Automation</span>
          </h3>
          <p className="text-xs text-emerald-900/80 mt-1 leading-relaxed">
            These automated alerts fire directly from the server when employees clock in, request leave, or when payroll is run. Customize templates with dynamic placeholders and toggle individual event channels.
          </p>
        </div>

        <Button
          size="sm"
          disabled={saving}
          onClick={handleSave}
          className="bg-emerald-700 hover:bg-emerald-800 text-white shrink-0 flex items-center gap-1.5 font-bold"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </Button>
      </Card>

      {/* Events List */}
      <div className="space-y-4">
        {EVENTS.map((ev) => {
          const isEnabled = Boolean(settings[ev.key])
          const Icon = ev.icon
          const currentTemplate = templates[ev.key] || ev.defaultTemplate

          return (
            <Card
              key={ev.key}
              className={`p-4 bg-white border transition rounded-2xl ${
                isEnabled ? 'border-black/5 hover:border-black/10' : 'border-black/5 opacity-70 bg-slate-50/50'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                  <div className={`p-2.5 rounded-xl ${ev.color} shrink-0 mt-0.5`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-ink">{ev.title}</h4>
                      {/* Toggle Switch */}
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isEnabled}
                          onChange={() => handleToggle(ev.key)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                      </label>
                    </div>

                    <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                      {ev.description}
                    </p>

                    {/* Editable Template Field (only when enabled) */}
                    {isEnabled && (
                      <div className="mt-3 p-3 bg-slate-50/80 rounded-xl border border-black/5 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
                            Message Template
                          </label>
                          <div className="flex items-center gap-1 text-[10px] text-ink-muted">
                            <span>Available:</span>
                            {ev.availableVars.map((v) => (
                              <button
                                key={v}
                                type="button"
                                onClick={() =>
                                  handleTemplateChange(
                                    ev.key,
                                    `${currentTemplate} ${v}`,
                                  )
                                }
                                title="Click to insert variable"
                                className="px-1.5 py-0.5 bg-white border border-black/10 rounded font-mono text-[9px] hover:border-emerald-500 hover:text-emerald-700"
                              >
                                {v}
                              </button>
                            ))}
                          </div>
                        </div>

                        <input
                          type="text"
                          value={currentTemplate}
                          onChange={(e) => handleTemplateChange(ev.key, e.target.value)}
                          className="w-full text-xs px-3 py-2 border border-black/10 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                        />

                        <div className="flex items-center justify-end pt-1">
                          <button
                            type="button"
                            disabled={testingKey === ev.key}
                            onClick={() => handleSendTest(ev)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-950 transition"
                          >
                            <Send className="w-3 h-3 text-emerald-600" />
                            <span>{testingKey === ev.key ? 'Testing...' : 'Send Test Notification'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Save Button Bar */}
      <div className="flex items-center justify-end pt-2">
        <Button
          size="md"
          disabled={saving}
          onClick={handleSave}
          className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-6"
        >
          <Save className="w-4 h-4 mr-1.5" />
          <span>{saving ? 'Saving Changes...' : 'Save Notification Automation'}</span>
        </Button>
      </div>
    </div>
  )
}


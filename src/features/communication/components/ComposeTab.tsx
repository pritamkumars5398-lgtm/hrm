import React, { useState, useEffect } from 'react'
import {
  Megaphone,
  Calendar,
  AlertTriangle,
  FileText,
  PartyPopper,
  Clock,
  Cake,
  Pin,
  ShieldAlert,
  Paperclip,
  Send,
  Save,
  CheckCircle2,
  Users,
  Smartphone,
  Eye,
  Bell,
  Sparkles,
  X,
  Upload,
} from 'lucide-react'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import Modal from '@/shared/components/Modal'
import {
  notificationsService,
  type CreateBroadcastPayload,
} from '@/services/notificationsService'

type ComposeTabProps = {
  onSuccess: (msg: string) => void
  initialDraft?: Partial<CreateBroadcastPayload>
}

type NotificationType =
  | 'HOLIDAY'
  | 'ANNOUNCEMENT'
  | 'URGENT'
  | 'POLICY'
  | 'EVENT'
  | 'REMINDER'
  | 'CELEBRATION'

const TYPE_CONFIGS: Record<
  NotificationType,
  { label: string; emoji: string; color: string; defaultPriority: 'NORMAL' | 'HIGH' | 'URGENT' }
> = {
  HOLIDAY: { label: 'Holiday', emoji: '🪔', color: 'border-amber-400 bg-amber-50 text-amber-900', defaultPriority: 'HIGH' },
  ANNOUNCEMENT: { label: 'Announcement', emoji: '📢', color: 'border-emerald-400 bg-emerald-50 text-emerald-900', defaultPriority: 'NORMAL' },
  URGENT: { label: 'Urgent Alert', emoji: '🚨', color: 'border-red-400 bg-red-50 text-red-900', defaultPriority: 'URGENT' },
  POLICY: { label: 'Policy Update', emoji: '📄', color: 'border-blue-400 bg-blue-50 text-blue-900', defaultPriority: 'HIGH' },
  EVENT: { label: 'Event', emoji: '🎉', color: 'border-purple-400 bg-purple-50 text-purple-900', defaultPriority: 'NORMAL' },
  REMINDER: { label: 'Reminder', emoji: '⏰', color: 'border-orange-400 bg-orange-50 text-orange-900', defaultPriority: 'NORMAL' },
  CELEBRATION: { label: 'Celebration', emoji: '🎂', color: 'border-pink-400 bg-pink-50 text-pink-900', defaultPriority: 'NORMAL' },
}

interface TemplatePreset {
  id: string
  name: string
  type: NotificationType
  title: string
  message: string
  holidayName?: string
  holidayFrom?: string
  holidayTo?: string
  reopenDate?: string
  priority: 'NORMAL' | 'HIGH' | 'URGENT'
  requiresAck?: boolean
  pinned?: boolean
}

const TEMPLATES: TemplatePreset[] = [
  {
    id: 'diwali',
    name: 'Diwali',
    type: 'HOLIDAY',
    title: '🪔 Happy Diwali Holidays & Office Closure',
    message:
      'Our office will remain closed from 01 Nov to 04 Nov on account of Diwali. Wishing you and your family a bright, prosperous, and joyful Diwali! 🪔',
    holidayName: 'Diwali Festival Break',
    holidayFrom: '2026-11-01',
    holidayTo: '2026-11-04',
    reopenDate: '2026-11-05',
    priority: 'HIGH',
    pinned: true,
  },
  {
    id: 'holi',
    name: 'Holi',
    type: 'HOLIDAY',
    title: '🎨 Happy Holi & Festive Holiday',
    message:
      'Wishing everyone vibrant colors of happiness, good health, and success! Office will remain closed on 25 March for Holi festivities.',
    holidayName: 'Holi Festival',
    holidayFrom: '2026-03-25',
    holidayTo: '2026-03-25',
    reopenDate: '2026-03-26',
    priority: 'HIGH',
    pinned: true,
  },
  {
    id: 'independence_day',
    name: 'Independence Day',
    type: 'HOLIDAY',
    title: '🇮🇳 Independence Day National Holiday',
    message:
      'In observance of Independence Day, Alderway Labs offices will remain closed on 15 August. Happy Independence Day to all team members!',
    holidayName: 'Independence Day',
    holidayFrom: '2026-08-15',
    holidayTo: '2026-08-15',
    reopenDate: '2026-08-16',
    priority: 'HIGH',
    pinned: true,
  },
  {
    id: 'republic_day',
    name: 'Republic Day',
    type: 'HOLIDAY',
    title: '🇮🇳 Republic Day National Holiday',
    message:
      'Offices will be closed on 26 January in observance of Republic Day. Wishing everyone a proud Republic Day!',
    holidayName: 'Republic Day',
    holidayFrom: '2026-01-26',
    holidayTo: '2026-01-26',
    reopenDate: '2026-01-27',
    priority: 'HIGH',
    pinned: true,
  },
  {
    id: 'eid',
    name: 'Eid',
    type: 'HOLIDAY',
    title: '🌙 Eid Mubarak & Holiday Notice',
    message:
      'Eid Mubarak to all colleagues and their loved ones! May this special celebration bring peace, prosperity, and joy.',
    holidayName: 'Eid-ul-Fitr',
    holidayFrom: '2026-03-31',
    holidayTo: '2026-03-31',
    reopenDate: '2026-04-01',
    priority: 'HIGH',
    pinned: true,
  },
  {
    id: 'christmas',
    name: 'Christmas',
    type: 'HOLIDAY',
    title: '🎄 Merry Christmas & Year-End Holidays',
    message:
      'Season’s greetings! Our offices will observe Christmas and Year-End breaks. Wishing all staff a joyful festive holiday.',
    holidayName: 'Christmas Day',
    holidayFrom: '2026-12-25',
    holidayTo: '2026-12-25',
    reopenDate: '2026-12-26',
    priority: 'HIGH',
    pinned: true,
  },
  {
    id: 'office_closed',
    name: 'Office Closed',
    type: 'URGENT',
    title: '⚠️ Emergency Office Closure Notice',
    message:
      'Due to extreme weather / municipal advisory, all staff are requested to work from home today. Office premises will remain closed.',
    priority: 'URGENT',
    requiresAck: true,
    pinned: true,
  },
  {
    id: 'server_maintenance',
    name: 'Server Maintenance',
    type: 'REMINDER',
    title: '⚙️ Scheduled System Maintenance at 10 PM',
    message:
      'Our internal ERP and databases will undergo scheduled maintenance tonight between 10:00 PM and 11:30 PM. Please save all progress.',
    priority: 'NORMAL',
    pinned: false,
  },
  {
    id: 'policy_update',
    name: 'Policy Update',
    type: 'POLICY',
    title: '📄 Updated Hybrid Work & Leave Policy 2026',
    message:
      'Please review our updated corporate travel, expense reimbursement, and remote attendance guidelines. Acknowledgment is mandatory.',
    priority: 'HIGH',
    requiresAck: true,
    pinned: true,
  },
  {
    id: 'payroll_processed',
    name: 'Payroll Processed',
    type: 'ANNOUNCEMENT',
    title: '💳 Monthly Payroll & Payslips Released',
    message:
      'Salary disbursements for the current cycle have been processed. You can view and download your verified payslip from the Pay tab.',
    priority: 'NORMAL',
    pinned: false,
  },
]

export default function ComposeTab({ onSuccess, initialDraft }: ComposeTabProps) {
  // Form fields
  const [title, setTitle] = useState(initialDraft?.title ?? '')
  const [body, setBody] = useState(initialDraft?.body ?? '')
  const [type, setType] = useState<NotificationType>(
    (initialDraft?.type as NotificationType) ?? 'ANNOUNCEMENT',
  )
  const [priority, setPriority] = useState<'NORMAL' | 'HIGH' | 'URGENT'>(
    (initialDraft?.priority as any) ?? 'NORMAL',
  )
  const [holidayName, setHolidayName] = useState('')
  const [holidayFrom, setHolidayFrom] = useState(initialDraft?.holidayFrom ?? '')
  const [holidayTo, setHolidayTo] = useState(initialDraft?.holidayTo ?? '')
  const [reopenDate, setReopenDate] = useState(initialDraft?.reopenDate ?? '')

  // Audience targeting
  const [audienceType, setAudienceType] = useState<'ALL' | 'DEPARTMENT' | 'LOCATION' | 'SPECIFIC'>(
    'ALL',
  )
  const [department, setDepartment] = useState('Engineering')
  const [location, setLocation] = useState('Mumbai HQ')
  const [specificEmployeeInput, setSpecificEmployeeInput] = useState('')
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([])
  const [audienceCount, setAudienceCount] = useState<number | null>(null)

  // Options & delivery
  const [deliveryMode, setDeliveryMode] = useState<'NOW' | 'SCHEDULE'>('NOW')
  const [scheduleDateTime, setScheduleDateTime] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [pinned, setPinned] = useState(initialDraft?.pinned ?? false)
  const [requiresAck, setRequiresAck] = useState(initialDraft?.requiresAck ?? false)
  const [attachmentName, setAttachmentName] = useState<string | null>(null)
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null)

  // Status & modal states
  const [loadingCount, setLoadingCount] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [previewTab, setPreviewTab] = useState<'PUSH' | 'IN_APP'>('PUSH')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Recalculate audience count dynamically
  useEffect(() => {
    let active = true
    const fetchCount = async () => {
      setLoadingCount(true)
      try {
        const count = await notificationsService.getAudienceCount({
          department: audienceType === 'DEPARTMENT' ? department : undefined,
          location: audienceType === 'LOCATION' ? location : undefined,
        })
        if (active) {
          if (audienceType === 'SPECIFIC') {
            setAudienceCount(selectedEmployees.length)
          } else {
            setAudienceCount(count)
          }
        }
      } catch {
        if (active) setAudienceCount(0)
      } finally {
        if (active) setLoadingCount(false)
      }
    }

    void fetchCount()
    return () => {
      active = false
    }
  }, [audienceType, department, location, selectedEmployees])

  // Template auto-fill
  const selectTemplate = (template: TemplatePreset) => {
    setTitle(template.title.slice(0, 60))
    setBody(template.message.slice(0, 500))
    setType(template.type)
    setPriority(template.priority)
    setPinned(Boolean(template.pinned))
    setRequiresAck(Boolean(template.requiresAck))
    if (template.type === 'HOLIDAY') {
      setHolidayName(template.holidayName ?? '')
      setHolidayFrom(template.holidayFrom ?? '')
      setHolidayTo(template.holidayTo ?? '')
      setReopenDate(template.reopenDate ?? '')
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      alert('File exceeds maximum limit of 5 MB.')
      return
    }

    setAttachmentName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      setAttachmentUrl(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleSendTest = async () => {
    try {
      const res = await notificationsService.sendTestPush()
      if (res.sent) {
        onSuccess(`Test notification delivered to ${res.tokenCount} device token(s)!`)
      } else {
        alert('No registered mobile device found for your account. Sign into the Keystone app to receive push notifications.')
      }
    } catch {
      alert('Failed to send test push notification.')
    }
  }

  const handleSaveDraft = async () => {
    if (!title.trim() || !body.trim()) {
      setErrorMessage('Please enter both Title and Message before saving draft.')
      return
    }
    setSubmitting(true)
    try {
      await notificationsService.createBroadcast({
        title: title.trim(),
        body: body.trim(),
        type,
        priority,
        icon: TYPE_CONFIGS[type].emoji,
        holidayFrom: type === 'HOLIDAY' ? holidayFrom : undefined,
        holidayTo: type === 'HOLIDAY' ? holidayTo : undefined,
        reopenDate: type === 'HOLIDAY' ? reopenDate : undefined,
        requiresAck,
        pinned,
        audienceFilter: {
          all: audienceType === 'ALL',
          department: audienceType === 'DEPARTMENT' ? department : undefined,
          location: audienceType === 'LOCATION' ? location : undefined,
          employeeIds: audienceType === 'SPECIFIC' ? selectedEmployees : undefined,
        },
      })
      onSuccess('Announcement saved as draft!')
      resetForm()
    } catch {
      setErrorMessage('Could not save draft.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmSubmit = async () => {
    setShowConfirmModal(false)
    setSubmitting(true)
    setErrorMessage(null)

    try {
      await notificationsService.createBroadcast({
        title: title.trim(),
        body: body.trim(),
        type,
        priority,
        icon: TYPE_CONFIGS[type].emoji,
        holidayFrom: type === 'HOLIDAY' ? holidayFrom : undefined,
        holidayTo: type === 'HOLIDAY' ? holidayTo : undefined,
        reopenDate: type === 'HOLIDAY' ? reopenDate : undefined,
        requiresAck,
        pinned,
        audienceFilter: {
          all: audienceType === 'ALL',
          department: audienceType === 'DEPARTMENT' ? department : undefined,
          location: audienceType === 'LOCATION' ? location : undefined,
          employeeIds: audienceType === 'SPECIFIC' ? selectedEmployees : undefined,
        },
        scheduledAt: deliveryMode === 'SCHEDULE' && scheduleDateTime ? scheduleDateTime : undefined,
      })

      onSuccess(
        deliveryMode === 'SCHEDULE'
          ? `Announcement successfully scheduled for ${new Date(scheduleDateTime).toLocaleString()}!`
          : `Alert dispatched to ${audienceCount ?? 0} employees! Push notifications delivered.`,
      )
      resetForm()
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to dispatch announcement.')
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setTitle('')
    setBody('')
    setType('ANNOUNCEMENT')
    setPriority('NORMAL')
    setHolidayName('')
    setHolidayFrom('')
    setHolidayTo('')
    setReopenDate('')
    setPinned(false)
    setRequiresAck(false)
    setAttachmentName(null)
    setAttachmentUrl(null)
    setScheduleDateTime('')
    setDeliveryMode('NOW')
  }

  const isFormValid = title.trim().length > 0 && body.trim().length > 0

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: COMPOSE FORM (7 Cols) */}
      <div className="lg:col-span-7 space-y-5">
        {/* Quick Templates Shelf */}
        <Card className="p-4 bg-white/90 border border-black/5 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>1-Click Quick Templates</span>
            </div>
            <span className="text-[11px] text-ink-muted">Auto-fills title, copy & dates</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
            {TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => selectTemplate(tmpl)}
                className="shrink-0 px-3 py-1.5 rounded-xl border border-black/5 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-xs font-semibold text-ink transition flex items-center gap-1.5 shadow-2xs hover:shadow-xs active:scale-95"
              >
                <span>{TYPE_CONFIGS[tmpl.type].emoji}</span>
                <span>{tmpl.name}</span>
              </button>
            ))}
          </div>
        </Card>

        {/* Main Compose Card */}
        <Card className="p-5 bg-white border border-black/5 shadow-xs space-y-4">
          {/* Notification Type Selector Chips */}
          <div>
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted block mb-2">
              Announcement Type
            </label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TYPE_CONFIGS) as NotificationType[]).map((tKey) => {
                const conf = TYPE_CONFIGS[tKey]
                const isSelected = type === tKey
                return (
                  <button
                    key={tKey}
                    type="button"
                    onClick={() => {
                      setType(tKey)
                      setPriority(conf.defaultPriority)
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                      isSelected
                        ? `${conf.color} ring-2 ring-emerald-600/20 shadow-xs font-bold scale-[1.02]`
                        : 'border-black/5 bg-white text-ink-muted hover:text-ink hover:bg-slate-50'
                    }`}
                  >
                    <span>{conf.emoji}</span>
                    <span>{conf.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Title Field with Live Counter */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-ink">
                Announcement Title <span className="text-red-500">*</span>
              </label>
              <span
                className={`text-[11px] font-mono ${
                  title.length >= 55 ? 'text-amber-600 font-bold' : 'text-muted'
                }`}
              >
                {title.length}/60
              </span>
            </div>
            <input
              type="text"
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 🪔 Happy Diwali Holidays & Office Closure"
              className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-black/10 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
            />
          </div>

          {/* Message Field with Live Counter */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-ink">
                Message Content <span className="text-red-500">*</span>
              </label>
              <span
                className={`text-[11px] font-mono ${
                  body.length >= 480 ? 'text-amber-600 font-bold' : 'text-muted'
                }`}
              >
                {body.length}/500
              </span>
            </div>
            <textarea
              maxLength={500}
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Type your message sent instantly to mobile push and in-app notification center..."
              className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-black/10 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition resize-none leading-relaxed"
            />
          </div>

          {/* Holiday Specific Fields (only shown when type === 'HOLIDAY') */}
          {type === 'HOLIDAY' && (
            <div className="p-4 bg-amber-50/60 border border-amber-200/80 rounded-2xl space-y-3 animate-fade-in">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>Holiday Schedule & Office Closure</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-semibold text-amber-800 uppercase block mb-1">
                    Closed From
                  </label>
                  <input
                    type="date"
                    value={holidayFrom}
                    onChange={(e) => setHolidayFrom(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-amber-300 bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-amber-800 uppercase block mb-1">
                    Closed Until
                  </label>
                  <input
                    type="date"
                    value={holidayTo}
                    onChange={(e) => setHolidayTo(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-amber-300 bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-amber-800 uppercase block mb-1">
                    Office Reopens On
                  </label>
                  <input
                    type="date"
                    value={reopenDate}
                    onChange={(e) => setReopenDate(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-amber-300 bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Priority & Audience Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Priority */}
            <div>
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted block mb-1.5">
                Priority Level
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['NORMAL', 'HIGH', 'URGENT'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      priority === p
                        ? p === 'URGENT'
                          ? 'bg-red-500 text-white border-red-500 shadow-2xs'
                          : p === 'HIGH'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-2xs'
                          : 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                        : 'border-black/5 bg-slate-50 text-ink hover:bg-slate-100'
                    }`}
                  >
                    {p === 'URGENT' ? 'Critical' : p === 'HIGH' ? 'High' : 'Normal'}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Audience Scope */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
                  Audience Scope
                </label>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {loadingCount ? '...' : `${audienceCount ?? 0} employees`}
                </span>
              </div>
              <select
                value={audienceType}
                onChange={(e) => setAudienceType(e.target.value as any)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-black/10 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">Entire Company (All Employees)</option>
                <option value="DEPARTMENT">Specific Department</option>
                <option value="LOCATION">Specific Work Location</option>
                <option value="SPECIFIC">Pick Specific Employees</option>
              </select>
            </div>
          </div>

          {/* Sub-selectors for Department / Location / Specific */}
          {audienceType === 'DEPARTMENT' && (
            <div className="p-3 bg-slate-50 rounded-xl border border-black/5 animate-fade-in">
              <label className="text-[11px] font-bold text-ink block mb-1">Select Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-black/10 bg-white"
              >
                <option value="Engineering">Engineering</option>
                <option value="Design">Design & Creative</option>
                <option value="Operations">Operations & Logistics</option>
                <option value="Human Resources">Human Resources</option>
                <option value="Sales & Marketing">Sales & Marketing</option>
                <option value="Finance">Finance & Legal</option>
              </select>
            </div>
          )}

          {audienceType === 'LOCATION' && (
            <div className="p-3 bg-slate-50 rounded-xl border border-black/5 animate-fade-in">
              <label className="text-[11px] font-bold text-ink block mb-1">Select Location</label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-black/10 bg-white"
              >
                <option value="Mumbai HQ">Alderway HQ · Andheri East, Mumbai</option>
                <option value="Remote">Remote & Field Workers</option>
                <option value="Delhi">Delhi Regional Hub</option>
                <option value="Lucknow">Lucknow Technical Branch</option>
              </select>
            </div>
          )}

          {audienceType === 'SPECIFIC' && (
            <div className="p-3 bg-slate-50 rounded-xl border border-black/5 space-y-2 animate-fade-in">
              <label className="text-[11px] font-bold text-ink block">
                Target Specific Employees
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Enter employee name or ID (e.g. Aakash Kumar)..."
                  value={specificEmployeeInput}
                  onChange={(e) => setSpecificEmployeeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && specificEmployeeInput.trim()) {
                      e.preventDefault()
                      if (!selectedEmployees.includes(specificEmployeeInput.trim())) {
                        setSelectedEmployees([...selectedEmployees, specificEmployeeInput.trim()])
                      }
                      setSpecificEmployeeInput('')
                    }
                  }}
                  className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-black/10 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (specificEmployeeInput.trim()) {
                      if (!selectedEmployees.includes(specificEmployeeInput.trim())) {
                        setSelectedEmployees([...selectedEmployees, specificEmployeeInput.trim()])
                      }
                      setSpecificEmployeeInput('')
                    }
                  }}
                >
                  Add
                </Button>
              </div>

              {selectedEmployees.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedEmployees.map((emp) => (
                    <span
                      key={emp}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold"
                    >
                      <span>{emp}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedEmployees(selectedEmployees.filter((e) => e !== emp))}
                        className="text-emerald-700 hover:text-red-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Delivery Timing Mode */}
          <div className="p-3.5 bg-slate-50/70 border border-black/5 rounded-2xl space-y-2.5">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted block">
              Delivery Timing
            </label>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-ink">
                <input
                  type="radio"
                  name="deliveryMode"
                  checked={deliveryMode === 'NOW'}
                  onChange={() => setDeliveryMode('NOW')}
                  className="text-emerald-600 focus:ring-emerald-500"
                />
                <span>Send Instantly</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-ink">
                <input
                  type="radio"
                  name="deliveryMode"
                  checked={deliveryMode === 'SCHEDULE'}
                  onChange={() => setDeliveryMode('SCHEDULE')}
                  className="text-emerald-600 focus:ring-emerald-500"
                />
                <span>Schedule Send</span>
              </label>
            </div>

            {deliveryMode === 'SCHEDULE' && (
              <div className="pt-1 flex items-center gap-3">
                <input
                  type="datetime-local"
                  value={scheduleDateTime}
                  onChange={(e) => setScheduleDateTime(e.target.value)}
                  className="text-xs px-3 py-2 rounded-xl border border-black/10 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="text-[11px] text-muted">(UTC stored, IST displayed)</span>
              </div>
            )}
          </div>

          {/* Options & Attachments */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-6 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="flex items-center gap-1">
                  <Pin className="w-3 h-3 text-emerald-700" /> Pin to top of feed
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={requiresAck}
                  onChange={(e) => setRequiresAck(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3 text-purple-700" /> Require Employee Acknowledgment
                </span>
              </label>
            </div>

            {/* File Attachment */}
            <div className="pt-1">
              <div className="flex items-center gap-3">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/10 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-ink transition">
                  <Paperclip className="w-3.5 h-3.5 text-muted" />
                  <span>Attach Image or PDF (Max 5 MB)</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                {attachmentName && (
                  <div className="flex items-center gap-1.5 text-xs text-ink font-medium bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                    <span className="truncate max-w-[200px]">{attachmentName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachmentName(null)
                        setAttachmentUrl(null)
                      }}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Action Buttons Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-black/5 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleSendTest}
                className="flex items-center gap-1.5"
              >
                <Smartphone className="w-3.5 h-3.5 text-amber-500" />
                <span>Send Test to Me</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSaveDraft}
                disabled={submitting || !title.trim()}
                className="flex items-center gap-1.5 text-ink-muted hover:text-ink"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </Button>
            </div>

            <Button
              type="button"
              size="sm"
              disabled={!isFormValid || submitting}
              onClick={() => setShowConfirmModal(true)}
              className="bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-2 font-bold px-5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{deliveryMode === 'SCHEDULE' ? 'Schedule Announcement' : 'Send Alert Now'}</span>
            </Button>
          </div>
        </Card>
      </div>

      {/* RIGHT COLUMN: LIVE INTERACTIVE PREVIEW PANEL (5 Cols) */}
      <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4">
        <Card className="p-4 bg-slate-900 text-white border-0 shadow-md rounded-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-white/90">
                Live Employee Preview
              </span>
            </div>

            {/* Toggle Preview View */}
            <div className="flex items-center bg-white/10 p-0.5 rounded-lg text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setPreviewTab('PUSH')}
                className={`px-2.5 py-1 rounded-md transition ${
                  previewTab === 'PUSH' ? 'bg-emerald-600 text-white shadow-xs' : 'text-white/60 hover:text-white'
                }`}
              >
                Mobile Push
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('IN_APP')}
                className={`px-2.5 py-1 rounded-md transition ${
                  previewTab === 'IN_APP' ? 'bg-emerald-600 text-white shadow-xs' : 'text-white/60 hover:text-white'
                }`}
              >
                In-App Card
              </button>
            </div>
          </div>

          {/* PREVIEW CONTAINER */}
          {previewTab === 'PUSH' ? (
            /* PHONE LOCKSCREEN / BANNER SIMULATION */
            <div className="bg-black/60 p-4 rounded-xl border border-white/10 space-y-3">
              <div className="flex items-center justify-between text-[10px] text-white/50 pb-1">
                <span>SIMULATED PHONE PUSH NOTIFICATION</span>
                <span>Just now</span>
              </div>

              {/* iOS / Android Notification Card */}
              <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 text-white space-y-1 shadow-lg">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="size-4 rounded-md bg-emerald-600 flex items-center justify-center text-[10px] font-bold">
                      K
                    </span>
                    <span className="font-bold text-[11px] tracking-tight">KEYSTONE HRM</span>
                  </div>
                  <span className="text-[10px] text-white/60">Now</span>
                </div>

                <div className="pt-1">
                  <p className="text-xs font-bold text-white flex items-center gap-1">
                    <span>{TYPE_CONFIGS[type].emoji}</span>
                    <span>{title || 'Announcement Title Preview'}</span>
                  </p>
                  <p className="text-[11px] text-white/80 line-clamp-3 leading-relaxed mt-0.5">
                    {body || 'Your message preview will appear here in real-time as you type...'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* FLUTTER IN-APP NOTIFICATION CARD SIMULATION */
            <div className="bg-slate-800 p-4 rounded-xl border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[10px] text-white/50 pb-1">
                <span>IN-APP NOTIFICATION CENTER (BELL ICON)</span>
                <span>Today</span>
              </div>

              <div
                className={`p-3.5 rounded-2xl text-ink space-y-2 shadow-md transition ${
                  type === 'HOLIDAY'
                    ? 'bg-[#FDF8EC] border border-amber-300'
                    : 'bg-white border border-black/10'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="size-8 rounded-xl bg-emerald-100 flex items-center justify-center text-base shrink-0">
                    {TYPE_CONFIGS[type].emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {pinned && (
                        <span className="text-[9px] font-extrabold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                          PINNED
                        </span>
                      )}
                      {priority === 'URGENT' && (
                        <span className="text-[9px] font-extrabold text-red-800 bg-red-100 px-1.5 py-0.5 rounded">
                          URGENT
                        </span>
                      )}
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {title || 'Title Preview'}
                      </p>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">Today at 05:30 PM</p>
                    <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                      {body || 'Message body text...'}
                    </p>
                  </div>
                </div>

                {type === 'HOLIDAY' && (holidayFrom || reopenDate) && (
                  <div className="ml-11 p-2 rounded-lg bg-amber-100/70 border border-amber-300 text-[10px] font-bold text-amber-900">
                    Closed: {holidayFrom || 'TBD'} to {holidayTo || 'TBD'} • Reopens: {reopenDate || 'TBD'}
                  </div>
                )}

                {requiresAck && (
                  <div className="ml-11 pt-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-700 text-white rounded-lg text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" /> Acknowledge & Confirm
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="pt-2 text-[11px] text-white/50 text-center">
            Targeting: <strong className="text-white">{audienceCount ?? 0} employees</strong> • Instant Push Enabled
          </div>
        </Card>
      </div>

      {/* CONFIRMATION MODAL */}
      {showConfirmModal && (
        <Modal
          open={showConfirmModal}
          onClose={() => setShowConfirmModal(false)}
          title="Confirm Announcement Dispatch"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <Users className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-amber-900">
                  Send to {audienceCount ?? 0} employee{audienceCount === 1 ? '' : 's'}?
                </p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  {deliveryMode === 'SCHEDULE'
                    ? `This announcement will be scheduled for release on ${new Date(scheduleDateTime).toLocaleString()}.`
                    : 'This alert will be delivered immediately to their registered mobile apps and in-app bell.'}
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-1 text-xs">
              <p>
                <strong>Title:</strong> {title}
              </p>
              <p>
                <strong>Type:</strong> {TYPE_CONFIGS[type].label} {TYPE_CONFIGS[type].emoji}
              </p>
              <p>
                <strong>Priority:</strong> {priority}
              </p>
              {requiresAck && (
                <p className="text-purple-700 font-semibold">
                  ✓ Employees will be required to acknowledge receipt
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-black/5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowConfirmModal(false)}
              >
                Back to Edit
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
              >
                {submitting ? 'Sending...' : 'Yes, Dispatch Now'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}


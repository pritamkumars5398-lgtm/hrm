import { useEffect, useState } from 'react'
import { User, Mail, Phone, Briefcase, Pencil, Check, X, Loader2, AlertCircle } from 'lucide-react'
import { useAuthStore } from '@/features/auth/store/authStore'
import { employeeService, EmployeeError, type Employee } from '@/services/employeeService'
import Button from '@/shared/components/Button'

type Profile = Employee & { dob?: string | null; gender?: string | null }

const EMPLOYMENT_LABEL: Record<string, string> = {
  FULL_TIME: 'Full time',
  PART_TIME: 'Part time',
  CONTRACT: 'Contract',
}

function formatDate(value?: string | null): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
}

function Row({ label, value, last }: { label: string; value?: string | null; last?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 py-1.5 ${last ? '' : 'border-b border-hairline'}`}>
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value || '—'}</span>
    </div>
  )
}

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user)
  const isOwner = Boolean(user?.permissions?.includes('*'))

  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [form, setForm] = useState({ contactNumber: '', homeAddress: '' })

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError(null)

    employeeService
      .getMe()
      .then((data) => {
        if (cancelled) return
        setProfile(data as Profile)
      })
      .catch((err) => {
        if (cancelled) return
        setProfile(null)
        // The owner is an account first; they may have no staff record yet.
        if (!isOwner) {
          setLoadError(err instanceof EmployeeError ? err.message : 'Could not load your profile.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [isOwner, user?.id, user?.activeOrganizationId])

  const startEdit = () => {
    setForm({ contactNumber: profile?.phone ?? '', homeAddress: profile?.homeAddress ?? '' })
    setSaveError(null)
    setIsEditing(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    try {
      const updated = await employeeService.updateMe({
        contactNumber: form.contactNumber.trim(),
        homeAddress: form.homeAddress.trim(),
      })
      setProfile((prev) => ({ ...(prev ?? {}), ...updated }) as Profile)
      setIsEditing(false)
      setSavedSuccess(true)
      setTimeout(() => setSavedSuccess(false), 3000)
    } catch (err) {
      setSaveError(err instanceof EmployeeError ? err.message : 'We could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-emerald-600" size={28} />
      </div>
    )
  }

  const name = profile?.name || user?.name || ''
  const inputClass =
    'w-full rounded-lg border border-hairline px-3 py-2 text-ink outline-none focus:border-emerald-500'

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {loadError && (
        <div role="alert" className="flex gap-2.5 rounded-ctl border border-clay/30 bg-clay/5 p-3">
          <AlertCircle size={15} className="mt-px shrink-0 text-clay" />
          <p className="text-[13px] leading-relaxed text-clay">{loadError}</p>
        </div>
      )}

      <div className="bg-white p-6 rounded-2xl flex flex-col sm:flex-row items-center gap-6">
        <div className="size-20 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-semibold text-2xl flex items-center justify-center">
          {user?.avatarInitials || name.slice(0, 2).toUpperCase() || '?'}
        </div>
        <div className="space-y-1 text-center sm:text-left flex-1 min-w-0">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <h1 className="text-xl font-semibold font-display text-ink">{name}</h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {profile?.designation || user?.jobTitle || user?.role}
            </span>
          </div>
          {profile && (
            <p className="text-xs text-muted">
              Employee code: {profile.employeeId || '—'} | Department: {profile.department || '—'}
            </p>
          )}
          <p className="text-xs text-muted flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
            <span className="flex items-center gap-1">
              <Mail size={13} /> {profile?.email || user?.email}
            </span>
            <span className="flex items-center gap-1">
              <Phone size={13} /> {profile?.phone || 'Not added'}
            </span>
          </p>
        </div>

        {profile && (
          <div className="sm:ml-auto shrink-0 flex items-center gap-2">
            {savedSuccess && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <Check size={12} /> Saved
              </span>
            )}
            <Button
              size="sm"
              variant={isEditing ? 'secondary' : 'primary'}
              onClick={() => (isEditing ? setIsEditing(false) : startEdit())}
            >
              {isEditing ? <X size={13} /> : <Pencil size={13} />}
              {isEditing ? 'Cancel' : 'Edit contact details'}
            </Button>
          </div>
        )}
      </div>

      {isEditing && profile && (
        <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl border border-emerald-500/40 space-y-4">
          <div>
            <h3 className="font-semibold text-sm text-ink flex items-center gap-2">
              <Pencil size={15} className="text-emerald-600" /> Edit contact details
            </h3>
            <p className="text-[12px] text-muted mt-0.5">
              You can change your phone and home address. Ask HR to change anything else.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="profile-phone" className="font-medium text-ink block mb-1">Phone number</label>
              <input
                id="profile-phone"
                type="tel"
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                className={inputClass}
                maxLength={20}
              />
            </div>
            <div>
              <label htmlFor="profile-address" className="font-medium text-ink block mb-1">Home address</label>
              <input
                id="profile-address"
                type="text"
                value={form.homeAddress}
                onChange={(e) => setForm({ ...form, homeAddress: e.target.value })}
                className={inputClass}
                maxLength={300}
              />
            </div>
          </div>

          {saveError && (
            <p role="alert" className="text-[13px] text-clay">{saveError}</p>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
            <Button type="button" size="sm" variant="secondary" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      )}

      {profile ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-2xl space-y-4">
            <h3 className="font-semibold text-sm text-ink flex items-center gap-2">
              <User size={16} className="text-emerald-600" /> Personal and contact
            </h3>
            <div className="text-xs">
              <Row label="Date of birth" value={formatDate(profile.dob)} />
              <Row label="Gender" value={profile.gender} />
              <Row label="Phone" value={profile.phone} />
              <Row label="Home address" value={profile.homeAddress} last />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl space-y-4">
            <h3 className="font-semibold text-sm text-ink flex items-center gap-2">
              <Briefcase size={16} className="text-indigo-600" /> Work
            </h3>
            <div className="text-xs">
              <Row label="Job title" value={profile.designation} />
              <Row label="Department" value={profile.department} />
              <Row label="Work location" value={profile.location} />
              <Row label="Manager" value={profile.managerName} />
              <Row label="Employment type" value={EMPLOYMENT_LABEL[profile.employmentType] ?? profile.employmentType} />
              <Row label="Joined" value={formatDate(profile.joinedAt)} last />
            </div>
          </div>
        </div>
      ) : (
        !loadError && (
          <div className="bg-white p-5 rounded-2xl text-[13px] text-muted">
            Your login is not linked to an employee record in this company, so there are no staff details to show.
          </div>
        )
      )}
    </div>
  )
}

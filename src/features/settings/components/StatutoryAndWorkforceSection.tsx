import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import Input from '@/shared/components/Input'
import { organizationService, type Organization } from '@/services/organizationService'
import { ChipInput } from '@/components/auth/FormFields'
import {
  DEPARTMENT_SUGGESTIONS,
  DESIGNATION_SUGGESTIONS,
} from '@/features/auth/validation/registerSchema'

export default function StatutoryAndWorkforceSection({
  organization,
  onUpdated,
}: {
  organization: Organization
  onUpdated: (org: Organization) => void
}) {
  const [legalName, setLegalName] = useState(organization.legalName ?? organization.name)
  const [companyType, setCompanyType] = useState(organization.companyType ?? '')
  const [size, setSize] = useState(organization.size ?? '')
  const [website, setWebsite] = useState(organization.website ?? '')
  const [companyEmail, setCompanyEmail] = useState(organization.companyEmail ?? '')
  const [companyPhone, setCompanyPhone] = useState(organization.companyPhone ?? '')
  const [panNumber, setPanNumber] = useState(organization.panNumber ?? '')
  const [gstNumber, setGstNumber] = useState(organization.gstNumber ?? '')
  const [cinNumber, setCinNumber] = useState(organization.cinNumber ?? '')
  const [tanNumber, setTanNumber] = useState(organization.tanNumber ?? '')
  const [pfNumber, setPfNumber] = useState(organization.pfNumber ?? '')
  const [esiNumber, setEsiNumber] = useState(organization.esiNumber ?? '')
  const [ptNumber, setPtNumber] = useState(organization.ptNumber ?? '')
  const [departments, setDepartments] = useState<string[]>(organization.departments ?? [])
  const [designations, setDesignations] = useState<string[]>(organization.designations ?? [])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      const updated = await organizationService.update({
        legalName,
        companyType,
        size,
        website,
        companyEmail,
        companyPhone,
        panNumber: panNumber.toUpperCase(),
        gstNumber: gstNumber.toUpperCase(),
        cinNumber: cinNumber.toUpperCase(),
        tanNumber: tanNumber.toUpperCase(),
        pfNumber,
        esiNumber,
        ptNumber,
        departments,
        designations,
      })
      onUpdated(updated)
      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save statutory & workforce settings.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="p-5 space-y-5">
      <div>
        <h3 className="text-[14.5px] font-semibold text-ink">
          Statutory, Legal &amp; Workforce Setup
        </h3>
        <p className="mt-1 text-[12.5px] text-muted">
          Manage your legal entity details, tax registrations, departments, and designations.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-ctl border border-clay/30 bg-clay/5 p-3 text-[13px] text-clay">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Legal name" value={legalName} onChange={(e) => setLegalName(e.target.value)} />
        <Input label="Company type" value={companyType} onChange={(e) => setCompanyType(e.target.value)} />
        <Input label="Company size" value={size} onChange={(e) => setSize(e.target.value)} />
        <Input label="Website" value={website} onChange={(e) => setWebsite(e.target.value)} />
        <Input label="Company email" value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} />
        <Input label="Company phone" value={companyPhone} onChange={(e) => setCompanyPhone(e.target.value)} />
      </div>

      <div className="border-t border-hairline pt-4">
        <h4 className="mb-3 text-[13px] font-semibold text-ink">Statutory Identifiers</h4>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="PAN"
            value={panNumber}
            maxLength={10}
            onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
          />
          <Input
            label="GSTIN"
            value={gstNumber}
            maxLength={15}
            onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
          />
          <Input
            label="CIN / LLPIN"
            value={cinNumber}
            maxLength={21}
            onChange={(e) => setCinNumber(e.target.value.toUpperCase())}
          />
          <Input
            label="TAN"
            value={tanNumber}
            maxLength={10}
            onChange={(e) => setTanNumber(e.target.value.toUpperCase())}
          />
          <Input label="PF Number" value={pfNumber} onChange={(e) => setPfNumber(e.target.value)} />
          <Input label="ESI Number" value={esiNumber} onChange={(e) => setEsiNumber(e.target.value)} />
          <Input label="PT Number" value={ptNumber} onChange={(e) => setPtNumber(e.target.value)} />
        </div>
      </div>

      <div className="grid gap-4 border-t border-hairline pt-4 sm:grid-cols-2">
        <ChipInput
          id="settings-depts"
          label="Departments"
          values={departments}
          onChange={setDepartments}
          suggestions={DEPARTMENT_SUGGESTIONS}
        />
        <ChipInput
          id="settings-desigs"
          label="Designations"
          values={designations}
          onChange={setDesignations}
          suggestions={DESIGNATION_SUGGESTIONS}
        />
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-hairline pt-4">
        {saved && (
          <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-pine">
            <Check size={14} /> Saved
          </span>
        )}
        <Button type="button" onClick={handleSave} disabled={saving}>
          {saving ? (
            <>
              <Loader2 size={14} className="animate-spin" /> Saving…
            </>
          ) : (
            'Save statutory & workforce'
          )}
        </Button>
      </div>
    </Card>
  )
}


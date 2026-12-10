import { Plus, Trash2 } from 'lucide-react'
import {
  ATTENDANCE_METHODS,
  DEPARTMENT_SUGGESTIONS,
  DESIGNATION_SUGGESTIONS,
  EMPLOYMENT_TYPES,
  INDIAN_STATES_UTS,
  WEEK_DAYS,
  type RegisterFormState,
  type WorkLocationForm,
} from '@/features/auth/validation/registerSchema'
import {
  ChipInput,
  FieldError,
  FieldLabel,
  SelectField,
  TextField,
} from '@/components/auth/FormFields'

type StepProps = {
  data: RegisterFormState
  errors: Record<string, string>
  onChange: <K extends keyof RegisterFormState>(key: K, value: RegisterFormState[K]) => void
}

function toggleItem(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

export function Step3AddressAndStatutory({ data, errors, onChange }: StepProps) {
  const addBranch = () => {
    const next: WorkLocationForm = {
      name: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      pinCode: '',
      country: 'India',
    }
    onChange('workLocations', [...data.workLocations, next])
  }

  const updateBranch = (idx: number, patch: Partial<WorkLocationForm>) => {
    onChange(
      'workLocations',
      data.workLocations.map((loc, i) => (i === idx ? { ...loc, ...patch } : loc)),
    )
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3.5">
        <h3 className="text-[13px] font-bold uppercase tracking-wider text-muted">
          Registered Address
        </h3>
        <TextField
          id="reg-addr1"
          label="Address line 1"
          required
          placeholder="Building, street, area"
          value={data.addressLine1}
          onChange={(e) => onChange('addressLine1', e.target.value)}
          error={errors.addressLine1}
        />
        <TextField
          id="reg-addr2"
          label="Address line 2"
          hint="Optional"
          placeholder="Landmark, floor, suite"
          value={data.addressLine2}
          onChange={(e) => onChange('addressLine2', e.target.value)}
        />
        <div className="grid gap-3.5 sm:grid-cols-2">
          <TextField
            id="reg-city"
            label="City"
            required
            placeholder="e.g. Bengaluru"
            value={data.city}
            onChange={(e) => onChange('city', e.target.value)}
            error={errors.city}
          />
          <SelectField
            id="reg-state"
            label="State / UT"
            required
            options={INDIAN_STATES_UTS}
            value={data.state}
            onChange={(e) => onChange('state', e.target.value)}
            error={errors.state}
          />
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <TextField
            id="reg-pin"
            label="PIN code"
            required
            maxLength={6}
            inputMode="numeric"
            placeholder="560001"
            value={data.pinCode}
            onChange={(e) => onChange('pinCode', e.target.value.replace(/\D/g, '').slice(0, 6))}
            error={errors.pinCode}
          />
          <TextField
            id="reg-country"
            label="Country"
            value={data.country}
            onChange={(e) => onChange('country', e.target.value)}
          />
        </div>
      </div>

      {/* Office / Work Locations */}
      <div className="rounded-xl border border-hairline bg-paper p-4 space-y-3">
        <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] font-medium text-ink">
          <input
            type="checkbox"
            checked={data.workLocationSameAsRegistered}
            onChange={(e) => onChange('workLocationSameAsRegistered', e.target.checked)}
            className="size-4 rounded border-hairline-strong accent-pine"
          />
          Office / work location same as registered address
        </label>

        {!data.workLocationSameAsRegistered && (
          <div className="space-y-3 pt-2">
            {data.workLocations.map((loc, idx) => (
              <div key={idx} className="rounded-xl border border-hairline bg-white p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-ink">
                    Branch / Location #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange(
                        'workLocations',
                        data.workLocations.filter((_, i) => i !== idx),
                      )
                    }
                    className="inline-flex items-center gap-1 text-[12px] text-clay hover:underline"
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    id={`loc-name-${idx}`}
                    label="Location name"
                    placeholder="e.g. Mumbai Office"
                    value={loc.name}
                    onChange={(e) => updateBranch(idx, { name: e.target.value })}
                  />
                  <TextField
                    id={`loc-addr-${idx}`}
                    label="Address line 1"
                    required
                    value={loc.addressLine1}
                    onChange={(e) => updateBranch(idx, { addressLine1: e.target.value })}
                  />
                  <TextField
                    id={`loc-city-${idx}`}
                    label="City"
                    required
                    value={loc.city}
                    onChange={(e) => updateBranch(idx, { city: e.target.value })}
                  />
                  <SelectField
                    id={`loc-state-${idx}`}
                    label="State / UT"
                    required
                    options={INDIAN_STATES_UTS}
                    value={loc.state}
                    onChange={(e) => updateBranch(idx, { state: e.target.value })}
                  />
                  <TextField
                    id={`loc-pin-${idx}`}
                    label="PIN code"
                    required
                    maxLength={6}
                    value={loc.pinCode}
                    onChange={(e) =>
                      updateBranch(idx, { pinCode: e.target.value.replace(/\D/g, '').slice(0, 6) })
                    }
                  />
                </div>
                <FieldError message={errors[`workLocation_${idx}`]} />
              </div>
            ))}
            <button
              type="button"
              onClick={addBranch}
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline-strong bg-white px-3.5 py-2 text-[13px] font-semibold text-pine hover:bg-pine-tint"
            >
              <Plus size={14} /> Add more locations / branches
            </button>
          </div>
        )}
      </div>

      {/* Statutory Details */}
      <div className="space-y-3.5 border-t border-hairline pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[13px] font-bold uppercase tracking-wider text-muted">
            Statutory Details (Optional)
          </h3>
          <span className="text-[12px] text-pine font-medium">
            You can complete this later in Statutory Compliance
          </span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <TextField
            id="reg-pan"
            label="PAN"
            placeholder="ABCDE1234F"
            maxLength={10}
            value={data.panNumber}
            onChange={(e) => onChange('panNumber', e.target.value.toUpperCase())}
            error={errors.panNumber}
          />
          <TextField
            id="reg-gstin"
            label="GSTIN"
            placeholder="22ABCDE1234F1Z5"
            maxLength={15}
            value={data.gstNumber}
            onChange={(e) => onChange('gstNumber', e.target.value.toUpperCase())}
            error={errors.gstNumber}
          />
          <TextField
            id="reg-cin"
            label="CIN / LLPIN"
            placeholder="U12345KA2020PTC123456"
            maxLength={21}
            value={data.cinNumber}
            onChange={(e) => onChange('cinNumber', e.target.value.toUpperCase())}
            error={errors.cinNumber}
          />
          <TextField
            id="reg-tan"
            label="TAN"
            placeholder="BLRA12345B"
            maxLength={10}
            value={data.tanNumber}
            onChange={(e) => onChange('tanNumber', e.target.value.toUpperCase())}
          />
          <TextField
            id="reg-pf"
            label="PF registration number"
            value={data.pfNumber}
            onChange={(e) => onChange('pfNumber', e.target.value)}
          />
          <TextField
            id="reg-esi"
            label="ESI registration number"
            value={data.esiNumber}
            onChange={(e) => onChange('esiNumber', e.target.value)}
          />
          <TextField
            id="reg-pt"
            label="Professional Tax registration no."
            value={data.ptNumber}
            onChange={(e) => onChange('ptNumber', e.target.value)}
          />
        </div>
      </div>
    </div>
  )
}

export function Step4WorkforceSetup({ data, errors, onChange }: StepProps) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3.5 sm:grid-cols-3">
        <TextField
          id="reg-curEmp"
          type="number"
          min={0}
          label="Current employees"
          required
          value={data.currentEmployees}
          onChange={(e) => onChange('currentEmployees', e.target.value)}
          error={errors.currentEmployees}
        />
        <TextField
          id="reg-expEmp"
          type="number"
          min={0}
          label="Expected in 12 months"
          value={data.expectedEmployees12m}
          onChange={(e) => onChange('expectedEmployees12m', e.target.value)}
        />
        <TextField
          id="reg-deptCount"
          type="number"
          min={0}
          label="No. of departments"
          value={data.departmentCount}
          onChange={(e) => onChange('departmentCount', e.target.value)}
        />
      </div>

      {/* Employment types */}
      <div>
        <FieldLabel label="Employment types used" />
        <div className="flex flex-wrap gap-2">
          {EMPLOYMENT_TYPES.map((type) => {
            const active = data.employmentTypes.includes(type)
            return (
              <button
                key={type}
                type="button"
                onClick={() => onChange('employmentTypes', toggleItem(data.employmentTypes, type))}
                className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                  active
                    ? 'border-pine bg-pine text-white'
                    : 'border-hairline-strong bg-white text-ink hover:bg-wash'
                }`}
              >
                {type}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ChipInput
          id="reg-depts"
          label="Departments"
          values={data.departments}
          onChange={(v) => onChange('departments', v)}
          suggestions={DEPARTMENT_SUGGESTIONS}
          placeholder="Add department"
        />
        <ChipInput
          id="reg-desigs"
          label="Designations"
          values={data.designations}
          onChange={(v) => onChange('designations', v)}
          suggestions={DESIGNATION_SUGGESTIONS}
          placeholder="Add designation"
        />
      </div>

      {/* Work week */}
      <div className="space-y-3 rounded-xl border border-hairline bg-paper p-4">
        <FieldLabel label="Working days" required />
        <div className="flex flex-wrap gap-1.5">
          {WEEK_DAYS.map((day) => {
            const active = data.workingDays.includes(day)
            return (
              <button
                key={day}
                type="button"
                onClick={() => onChange('workingDays', toggleItem(data.workingDays, day))}
                className={`rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                  active
                    ? 'border-pine bg-pine text-white'
                    : 'border-hairline-strong bg-white text-muted hover:text-ink'
                }`}
              >
                {day}
              </button>
            )
          })}
        </div>
        <FieldError message={errors.workingDays} />

        <div className="grid gap-3 pt-2 sm:grid-cols-4">
          <TextField
            id="reg-hours"
            type="number"
            min={1}
            max={24}
            label="Daily hours"
            value={data.standardDailyHours}
            onChange={(e) => onChange('standardDailyHours', e.target.value)}
          />
          <TextField
            id="reg-tz"
            label="Time zone"
            value={data.timeZone}
            onChange={(e) => onChange('timeZone', e.target.value)}
          />
          <SelectField
            id="reg-fy"
            label="FY start"
            options={['January', 'April', 'July', 'October']}
            value={data.financialYearStart}
            onChange={(e) => onChange('financialYearStart', e.target.value)}
          />
          <SelectField
            id="reg-curr"
            label="Currency"
            options={['₹ INR', '$ USD', '£ GBP', '€ EUR']}
            value={data.currency}
            onChange={(e) => onChange('currency', e.target.value)}
          />
        </div>
      </div>

      {/* Attendance methods */}
      <div>
        <FieldLabel label="Attendance methods" />
        <div className="flex flex-wrap gap-2">
          {ATTENDANCE_METHODS.map((m) => {
            const active = data.attendanceMethods.includes(m)
            return (
              <button
                key={m}
                type="button"
                onClick={() =>
                  onChange('attendanceMethods', toggleItem(data.attendanceMethods, m))
                }
                className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                  active
                    ? 'border-pine bg-pine text-white'
                    : 'border-hairline-strong bg-white text-ink hover:bg-wash'
                }`}
              >
                {m}
              </button>
            )
          })}
        </div>
      </div>

      {/* Leave policy */}
      <div className="rounded-xl border border-hairline bg-paper p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-[13px] font-bold text-ink">Leave Policy (days / year)</h4>
          <span className="text-[11.5px] text-muted">
            Note: Unpaid leave is always unlimited.
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <TextField
            id="reg-leaveAnnual"
            type="number"
            min={0}
            label="Annual"
            value={data.leaveAnnualDays}
            onChange={(e) => onChange('leaveAnnualDays', e.target.value)}
          />
          <TextField
            id="reg-leaveSick"
            type="number"
            min={0}
            label="Sick"
            value={data.leaveSickDays}
            onChange={(e) => onChange('leaveSickDays', e.target.value)}
          />
          <TextField
            id="reg-leavePersonal"
            type="number"
            min={0}
            label="Personal"
            value={data.leavePersonalDays}
            onChange={(e) => onChange('leavePersonalDays', e.target.value)}
          />
        </div>
      </div>

      {/* Payroll */}
      <div className="rounded-xl border border-hairline bg-paper p-4 space-y-3">
        <h4 className="text-[13px] font-bold text-ink">Payroll Defaults</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            id="reg-payCycle"
            label="Pay cycle"
            options={['Monthly (Fixed day)', 'Monthly (Range)']}
            value={data.payCycleType === 'RANGE' ? 'Monthly (Range)' : 'Monthly (Fixed day)'}
            onChange={(e) =>
              onChange('payCycleType', e.target.value.includes('Range') ? 'RANGE' : 'FIXED')
            }
          />
          <TextField
            id="reg-payoutDay"
            type="number"
            min={1}
            max={31}
            label="Salary payout day of month"
            value={data.payCycleFixedDay}
            onChange={(e) => onChange('payCycleFixedDay', e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
          {(
            [
              ['pfApplicable', 'PF applicable'],
              ['esiApplicable', 'ESI applicable'],
              ['ptApplicable', 'Prof. Tax (PT)'],
              ['tdsApplicable', 'TDS applicable'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-hairline bg-white px-3 py-2 text-[12.5px] font-medium text-ink"
            >
              <input
                type="checkbox"
                checked={data[key]}
                onChange={(e) => onChange(key, e.target.checked)}
                className="size-4 accent-pine"
              />
              {label}
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}


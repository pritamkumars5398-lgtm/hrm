import { useState, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react'
import { Eye, EyeOff, Plus, X } from 'lucide-react'

export const fieldBaseClass =
  'w-full rounded-xl border bg-white px-3.5 py-2.5 text-[14px] text-ink placeholder:text-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-pine/20 focus:border-pine'

export function FieldLabel({
  htmlFor,
  label,
  required,
  hint,
}: {
  htmlFor?: string
  label: string
  required?: boolean
  hint?: string
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="block text-[12.5px] font-semibold text-ink">
        {label}
        {required && <span className="ml-0.5 text-clay">*</span>}
      </label>
      {hint && <span className="text-[11px] text-muted">{hint}</span>}
    </div>
  )
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="mt-1 text-[12px] font-medium text-clay">
      {message}
    </p>
  )
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  prefixText?: string
}

export function TextField({
  id,
  label,
  required,
  hint,
  error,
  prefixText,
  className = '',
  ...props
}: TextFieldProps) {
  return (
    <div>
      <FieldLabel htmlFor={id} label={label} required={required} hint={hint} />
      <div className="relative flex items-center">
        {prefixText && (
          <span className="inline-flex h-[42px] items-center rounded-l-xl border border-r-0 border-hairline-strong bg-wash px-3 text-[13px] font-medium text-muted">
            {prefixText}
          </span>
        )}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          className={`${fieldBaseClass} ${
            prefixText ? 'rounded-l-none' : ''
          } ${error ? 'border-clay focus:border-clay focus:ring-clay/20' : 'border-hairline-strong'} ${className}`}
          {...props}
        />
      </div>
      <FieldError message={error} />
    </div>
  )
}

type PasswordFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
}

export function PasswordField({
  id,
  label,
  required,
  hint,
  error,
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <FieldLabel htmlFor={id} label={label} required={required} hint={hint} />
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          className={`${fieldBaseClass} pr-10 ${
            error ? 'border-clay focus:border-clay focus:ring-clay/20' : 'border-hairline-strong'
          }`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-muted hover:text-ink"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <FieldError message={error} />
    </div>
  )
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  id: string
  label: string
  required?: boolean
  options: readonly string[]
  placeholder?: string
  error?: string
}

export function SelectField({
  id,
  label,
  required,
  options,
  placeholder = 'Select an option',
  error,
  ...props
}: SelectFieldProps) {
  return (
    <div>
      <FieldLabel htmlFor={id} label={label} required={required} />
      <select
        id={id}
        aria-invalid={Boolean(error)}
        className={`${fieldBaseClass} ${
          error ? 'border-clay focus:border-clay focus:ring-clay/20' : 'border-hairline-strong'
        }`}
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </div>
  )
}

export function ChipInput({
  id,
  label,
  values,
  onChange,
  suggestions,
  placeholder = 'Type and press Enter',
}: {
  id: string
  label: string
  values: string[]
  onChange: (next: string[]) => void
  suggestions: readonly string[]
  placeholder?: string
}) {
  const [draft, setDraft] = useState('')

  const addValue = (raw: string) => {
    const clean = raw.trim()
    if (!clean) return
    if (!values.some((v) => v.toLowerCase() === clean.toLowerCase())) {
      onChange([...values, clean])
    }
    setDraft('')
  }

  return (
    <div>
      <FieldLabel htmlFor={id} label={label} />
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              addValue(draft)
            }
          }}
          placeholder={placeholder}
          className={`${fieldBaseClass} border-hairline-strong`}
        />
        <button
          type="button"
          onClick={() => addValue(draft)}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-hairline-strong bg-wash px-3.5 text-[13px] font-semibold text-ink hover:bg-hairline"
        >
          <Plus size={14} /> Add
        </button>
      </div>

      {values.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {values.map((val) => (
            <span
              key={val}
              className="inline-flex items-center gap-1 rounded-full bg-pine-tint px-2.5 py-1 text-[12px] font-medium text-pine-deep"
            >
              {val}
              <button
                type="button"
                aria-label={`Remove ${val}`}
                onClick={() => onChange(values.filter((v) => v !== val))}
                className="rounded-full p-0.5 hover:bg-pine/10"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-1.5">
        {suggestions
          .filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()))
          .map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addValue(s)}
              className="rounded-full border border-hairline px-2.5 py-0.5 text-[11.5px] text-muted hover:border-pine/40 hover:text-pine"
            >
              + {s}
            </button>
          ))}
      </div>
    </div>
  )
}


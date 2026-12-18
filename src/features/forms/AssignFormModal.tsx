import { useEffect, useState } from 'react'
import { X, Send } from 'lucide-react'
import { formsService } from '@/services/formsService'
import { employeeService, type Employee } from '@/services/employeeService'
import { apiErrorMessage } from '@/services/apiClient'

type AssignFormModalProps = {
  formId: string
  formTitle: string
  isOpen: boolean
  onClose: () => void
  onAssigned?: (employeeName: string) => void
}

/** Sends one employee a notification asking them to fill the form. */
export function AssignFormModal({ formId, formTitle, isOpen, onClose, onAssigned }: AssignFormModalProps) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [employeeId, setEmployeeId] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    setEmployeeId('')
    setError(null)
    employeeService
      .getAll({ pageSize: 1000 }, 'ACTIVE')
      .then((page) => setEmployees(page.rows))
      .catch((err) => setError(apiErrorMessage(err, 'Could not load employees.')))
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!employeeId) return
    setIsSubmitting(true)
    setError(null)
    try {
      await formsService.assignForm(formId, employeeId)
      onAssigned?.(employees.find((p) => p.id === employeeId)?.name ?? 'the employee')
      onClose()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not send the form.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-bold text-base text-ink">Send form</h3>
            <p className="text-xs text-muted truncate max-w-xs">{formTitle}</p>
          </div>
          <button onClick={onClose} className="p-1 text-muted hover:text-ink cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {error && (
            <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
              {error}
            </div>
          )}
          <label className="block font-semibold text-muted">Employee</label>
          <select
            required
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Choose an employee</option>
            {employees.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.department ? ` · ${p.department}` : ''}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-muted">They get a notification with a link to the form.</p>
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-hairline text-muted hover:bg-wash font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !employeeId}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold disabled:opacity-50"
            >
              <Send size={13} /> {isSubmitting ? 'Sending…' : 'Send'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

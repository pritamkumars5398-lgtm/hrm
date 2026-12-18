import { create } from 'zustand'
import { formsService } from '@/services/formsService'

export type FormFieldType =
  | 'TEXT'
  | 'TEXTAREA'
  | 'RATING'
  | 'SELECT'
  | 'FILE'
  | 'DATE'
  | 'TOGGLE'

export type FormField = {
  id: string
  label: string
  type: FormFieldType
  required: boolean
  options?: string[]
}

export type FormResponse = {
  id: string
  formId: string
  respondentName: string
  submittedAt: string
  answers: Record<string, string | number>
}

export type FormDefinition = {
  id: string
  title: string
  description: string
  category: 'Appraisal' | 'Survey' | 'Feedback' | 'Onboarding'
  fields: FormField[]
  /** Responses the caller may see: all for form managers, only their own otherwise. */
  responses: FormResponse[]
  /** Set by the server: has the signed-in person already answered? */
  alreadySubmitted?: boolean
  createdAt: string
}

type FormStore = {
  forms: FormDefinition[]
  loading: boolean
  error: string | null
  fetchForms: () => Promise<void>
  addForm: (form: Omit<FormDefinition, 'id' | 'responses' | 'createdAt'>) => Promise<FormDefinition>
  deleteForm: (id: string) => Promise<void>
  submitResponse: (formId: string, respondentName: string, answers: Record<string, string | number>) => Promise<void>
  hasUserSubmitted: (formId: string, respondentName: string) => FormResponse | undefined
}


export const useFormStore = create<FormStore>((set, get) => ({
  forms: [],
  loading: false,
  error: null,

  fetchForms: async () => {
    set({ loading: true, error: null })
    try {
      set({ forms: await formsService.listForms() })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Could not load forms.' })
    } finally {
      set({ loading: false })
    }
  },

  addForm: async (data) => {
    const saved = await formsService.createForm(data)
    set({ forms: [saved, ...get().forms.filter((f) => f.id !== saved.id)] })
    return saved
  },

  deleteForm: async (id: string) => {
    await formsService.deleteForm(id)
    set({ forms: get().forms.filter((f) => f.id !== id) })
  },

  hasUserSubmitted: (formId, respondentName) => {
    const form = get().forms.find((f) => f.id === formId)
    if (!form) return undefined
    const responses = form.responses ?? []
    const byName = responses.find(
      (r) => r.respondentName.trim().toLowerCase() === respondentName.trim().toLowerCase()
    )
    if (byName || !form.alreadySubmitted) return byName
    // Non-managers only get their own responses back, so the first is theirs.
    return (
      responses[0] ?? { id: '', formId, respondentName, submittedAt: '', answers: {} }
    )
  },

  submitResponse: async (formId, respondentName, answers) => {
    const newResp = await formsService.submitResponse(formId, respondentName, answers)
    set({
      forms: get().forms.map((f) =>
        f.id === formId
          ? { ...f, alreadySubmitted: true, responses: [newResp, ...(f.responses ?? [])] }
          : f
      ),
    })
  },
}))

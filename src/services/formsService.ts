import { hasBackend } from '@/config/env';
import { apiClient, apiErrorMessage } from './apiClient';
import type { FormDefinition, FormResponse } from '@/features/forms/store/formStore';

export class FormsError extends Error {}

export type CreateFormPayload = Pick<FormDefinition, 'title' | 'description' | 'category' | 'fields'>;

/**
 * Forms API. Mock answers are only used in local demo mode (no backend URL).
 * With a backend, every failure is thrown so the page can show it.
 */
export const formsService = {
  async listForms(): Promise<FormDefinition[]> {
    if (!hasBackend) return [];
    try {
      const { data } = await apiClient.get<FormDefinition[]>('/forms');
      return (data ?? []).map((f) => ({ ...f, responses: f.responses ?? [] }));
    } catch (error) {
      throw new FormsError(apiErrorMessage(error, 'Could not load forms.'));
    }
  },

  async createForm(payload: CreateFormPayload): Promise<FormDefinition> {
    if (!hasBackend) {
      return {
        ...payload,
        id: `form-${Date.now()}`,
        responses: [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
    }
    try {
      // CreateFormDto only accepts these four fields.
      const { data } = await apiClient.post<FormDefinition>('/forms', {
        title: payload.title,
        description: payload.description,
        category: payload.category,
        fields: payload.fields,
      });
      return { ...data, responses: data.responses ?? [] };
    } catch (error) {
      throw new FormsError(apiErrorMessage(error, 'Could not create the form.'));
    }
  },

  async deleteForm(id: string): Promise<void> {
    if (!hasBackend) return;
    try {
      await apiClient.delete(`/forms/${id}`);
    } catch (error) {
      throw new FormsError(apiErrorMessage(error, 'Could not delete the form.'));
    }
  },

  async submitResponse(
    formId: string,
    respondentName: string,
    answers: Record<string, string | number>,
  ): Promise<FormResponse> {
    if (!hasBackend) {
      return {
        id: `resp-${Date.now()}`,
        formId,
        respondentName,
        submittedAt: new Date().toLocaleString(),
        answers,
      };
    }
    try {
      const { data } = await apiClient.post<FormResponse>(`/forms/${formId}/responses`, {
        respondentName,
        answers,
      });
      return data;
    } catch (error) {
      throw new FormsError(apiErrorMessage(error, 'Could not submit your answers.'));
    }
  },

  /** All responses to one form. Needs forms.manage. */
  async listResponses(formId: string): Promise<FormResponse[]> {
    if (!hasBackend) return [];
    try {
      const { data } = await apiClient.get<FormResponse[]>(`/forms/${formId}/responses`);
      return data ?? [];
    } catch (error) {
      throw new FormsError(apiErrorMessage(error, 'Could not load the responses.'));
    }
  },

  /** Sends the employee a notification asking them to fill the form. */
  async assignForm(formId: string, employeeId: string): Promise<void> {
    if (!hasBackend) return;
    try {
      await apiClient.post(`/forms/${formId}/assign`, { employeeId });
    } catch (error) {
      throw new FormsError(apiErrorMessage(error, 'Could not send the form.'));
    }
  },
};

import { hasBackend } from '@/config/env'
import { apiClient, apiErrorMessage } from './apiClient'

export type ApiKeyStatus = 'active' | 'expired' | 'revoked'

/** A company API key as the server lists it. Never the secret itself. */
export type ApiKey = {
  id: string
  name: string
  prefix: string
  last4: string
  scopes: string[]
  createdByUserId: string
  createdByName: string | null
  createdAt: string
  lastUsedAt: string | null
  expiresAt: string | null
  revokedAt: string | null
  status: ApiKeyStatus
}

export type CreateApiKeyInput = {
  name: string
  scopes: string[]
  /** 30, 90 or 365. Null means the key never expires. */
  expiresInDays: 30 | 90 | 365 | null
}

/** The raw key comes back once, on create. It can't be fetched again. */
export type CreatedApiKey = { key: string; apiKey: ApiKey }

export class ApiKeysError extends Error {}

export const apiKeysService = {
  async list(): Promise<ApiKey[]> {
    if (!hasBackend) return []
    try {
      const { data } = await apiClient.get<ApiKey[]>('/api-keys')
      return data
    } catch (error) {
      throw new ApiKeysError(apiErrorMessage(error, 'Could not load API keys.'))
    }
  },

  async create(input: CreateApiKeyInput): Promise<CreatedApiKey> {
    if (!hasBackend) throw new ApiKeysError('API keys need the backend to be running.')
    try {
      const { data } = await apiClient.post<CreatedApiKey>('/api-keys', input)
      return data
    } catch (error) {
      throw new ApiKeysError(apiErrorMessage(error, 'Could not create the key.'))
    }
  },

  async revoke(id: string): Promise<ApiKey> {
    if (!hasBackend) throw new ApiKeysError('API keys need the backend to be running.')
    try {
      const { data } = await apiClient.post<ApiKey>(`/api-keys/${encodeURIComponent(id)}/revoke`)
      return data
    } catch (error) {
      throw new ApiKeysError(apiErrorMessage(error, 'Could not revoke the key.'))
    }
  },
}

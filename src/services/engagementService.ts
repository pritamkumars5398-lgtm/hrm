import { apiClient, apiErrorMessage } from './apiClient'
import { hasBackend } from '@/config/env'

/**
 * Company feed, kudos, comments and pulse surveys (backend: /engagement).
 * Errors are thrown with a readable message. The small demo data below is
 * used only when there is no backend at all (local demo mode).
 */

export type PostType = 'KUDOS' | 'GENERAL' | 'ANNOUNCEMENT'

export type EngagementPost = {
  id: string
  type: PostType
  author: string
  authorUserId?: string
  role: string
  content: string
  targetUser?: string | null
  targetEmployeeId?: string | null
  badge?: string | null
  likes: number
  likedByMe?: boolean
  commentsCount?: number
  createdAt: string
  canDelete?: boolean
}

export type Celebration = {
  id: string
  name: string
  type: 'BIRTHDAY' | 'ANNIVERSARY'
  subtitle: string
  date: string
}

export type PulseSurvey = {
  id: string
  question: string
  options: string[]
  createdByName: string
  createdAt: string
  closesAt: string | null
  isOpen: boolean
  myVote: number | null
  totalVotes: number
  /** Vote count per option. Only managers get this; null for everyone else. */
  results: number[] | null
}

export type EngagementResponse = {
  feed: EngagementPost[]
  celebrations: Celebration[]
  surveys?: PulseSurvey[]
  canModerate?: boolean
}

export type Colleague = {
  id: string
  name: string
  department: string
  jobTitle: string
  isMe: boolean
}

export type FeedComment = {
  id: string
  postId: string
  author: string
  authorUserId: string
  content: string
  createdAt: string
  canDelete: boolean
}

export type CreatePostPayload = {
  type: PostType
  content: string
  targetEmployeeId?: string
  badge?: string
}

export type CreateSurveyPayload = {
  question: string
  options: string[]
  closesAt?: string
}

export class EngagementError extends Error {}

async function call<T>(fn: () => Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    const res = await fn()
    return res.data
  } catch (error) {
    throw new EngagementError(apiErrorMessage(error, fallback))
  }
}

// ── Local demo mode only (no backend configured) ──
let demoFeed: EngagementPost[] = [
  {
    id: 'demo-1',
    type: 'KUDOS',
    author: 'Demo User',
    role: 'Team Lead',
    content: 'Thanks for shipping the release on time!',
    targetUser: 'A Colleague',
    badge: 'Team Player',
    likes: 2,
    likedByMe: false,
    commentsCount: 0,
    createdAt: new Date().toISOString(),
    canDelete: true,
  },
]

export const engagementService = {
  getAll: async (): Promise<EngagementResponse> => {
    if (!hasBackend) return { feed: demoFeed, celebrations: [], surveys: [], canModerate: true }
    return call(() => apiClient.get<EngagementResponse>('/engagement'), 'Could not load the feed.')
  },

  people: async (): Promise<Colleague[]> => {
    if (!hasBackend) return []
    return call(() => apiClient.get<Colleague[]>('/engagement/people'), 'Could not load colleagues.')
  },

  create: async (payload: CreatePostPayload): Promise<EngagementPost> => {
    if (!hasBackend) {
      const post: EngagementPost = {
        id: `demo-${Date.now()}`,
        type: payload.type,
        author: 'You',
        role: '',
        content: payload.content,
        targetUser: payload.targetEmployeeId ? 'A Colleague' : null,
        badge: payload.badge ?? null,
        likes: 0,
        likedByMe: false,
        commentsCount: 0,
        createdAt: new Date().toISOString(),
        canDelete: true,
      }
      demoFeed = [post, ...demoFeed]
      return post
    }
    return call(() => apiClient.post<EngagementPost>('/engagement', payload), 'Could not post.')
  },

  like: async (id: string): Promise<EngagementPost> => {
    if (!hasBackend) {
      demoFeed = demoFeed.map((p) =>
        p.id === id
          ? { ...p, likedByMe: !p.likedByMe, likes: p.likes + (p.likedByMe ? -1 : 1) }
          : p,
      )
      return demoFeed.find((p) => p.id === id)!
    }
    return call(() => apiClient.post<EngagementPost>(`/engagement/${id}/like`), 'Could not save your like.')
  },

  delete: async (id: string): Promise<void> => {
    if (!hasBackend) {
      demoFeed = demoFeed.filter((p) => p.id !== id)
      return
    }
    await call(() => apiClient.delete(`/engagement/${id}`), 'Could not delete the post.')
  },

  comments: async (postId: string): Promise<FeedComment[]> => {
    if (!hasBackend) return []
    return call(
      () => apiClient.get<FeedComment[]>(`/engagement/${postId}/comments`),
      'Could not load comments.',
    )
  },

  addComment: async (postId: string, content: string): Promise<FeedComment> => {
    if (!hasBackend) throw new EngagementError('Comments need the backend.')
    return call(
      () => apiClient.post<FeedComment>(`/engagement/${postId}/comments`, { content }),
      'Could not add the comment.',
    )
  },

  deleteComment: async (postId: string, commentId: string): Promise<void> => {
    if (!hasBackend) return
    await call(
      () => apiClient.delete(`/engagement/${postId}/comments/${commentId}`),
      'Could not delete the comment.',
    )
  },

  createSurvey: async (payload: CreateSurveyPayload): Promise<PulseSurvey> => {
    if (!hasBackend) throw new EngagementError('Surveys need the backend.')
    return call(() => apiClient.post<PulseSurvey>('/engagement/surveys', payload), 'Could not start the survey.')
  },

  vote: async (surveyId: string, optionIndex: number): Promise<PulseSurvey> => {
    if (!hasBackend) throw new EngagementError('Surveys need the backend.')
    return call(
      () => apiClient.post<PulseSurvey>(`/engagement/surveys/${surveyId}/vote`, { optionIndex }),
      'Could not save your vote.',
    )
  },

  closeSurvey: async (surveyId: string): Promise<PulseSurvey> => {
    if (!hasBackend) throw new EngagementError('Surveys need the backend.')
    return call(
      () => apiClient.post<PulseSurvey>(`/engagement/surveys/${surveyId}/close`),
      'Could not close the survey.',
    )
  },

  deleteSurvey: async (surveyId: string): Promise<void> => {
    if (!hasBackend) return
    await call(() => apiClient.delete(`/engagement/surveys/${surveyId}`), 'Could not delete the survey.')
  },
}

import { useState, useEffect, useCallback } from 'react'
import {
  HeartHandshake,
  ThumbsUp,
  MessageSquare,
  Award,
  Send,
  Sparkles,
  Cake,
  PartyPopper,
  Trash2,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  Megaphone,
  BarChart3,
  Plus,
  X,
  Lock,
} from 'lucide-react'
import {
  engagementService,
  type EngagementPost,
  type Celebration,
  type Colleague,
  type FeedComment,
  type PostType,
  type PulseSurvey,
} from '../../services/engagementService'
import Modal from '@/shared/components/Modal'
import Button from '@/shared/components/Button'

const BADGES = [
  { value: 'Team Player', label: '🏆 Team Player' },
  { value: 'Star Performer', label: '🌟 Star Performer' },
  { value: 'Problem Solver', label: '💡 Problem Solver' },
  { value: 'Culture Champion', label: '🚀 Culture Champion' },
  { value: 'Customer Hero', label: '❤️ Customer Hero' },
]

function errorText(err: unknown, fallback: string) {
  return err instanceof Error && err.message ? err.message : fallback
}

function timeAgo(iso?: string) {
  if (!iso) return 'Just now'
  const diffMs = Date.now() - new Date(iso).getTime()
  if (Number.isNaN(diffMs)) return ''
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  const days = Math.floor(hrs / 24)
  return `${days} day${days > 1 ? 's' : ''} ago`
}

export default function EngagementPage() {
  const [feed, setFeed] = useState<EngagementPost[]>([])
  const [celebrations, setCelebrations] = useState<Celebration[]>([])
  const [surveys, setSurveys] = useState<PulseSurvey[]>([])
  const [canModerate, setCanModerate] = useState(false)
  const [people, setPeople] = useState<Colleague[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Composer
  const [mode, setMode] = useState<PostType>('KUDOS')
  const [postText, setPostText] = useState('')
  const [kudosTarget, setKudosTarget] = useState('')
  const [badge, setBadge] = useState(BADGES[0]!.value)
  const [submitting, setSubmitting] = useState(false)

  // Comments, per open post
  const [openComments, setOpenComments] = useState<Record<string, FeedComment[] | 'loading'>>({})
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({})

  // Survey modal
  const [surveyOpen, setSurveyOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState<string[]>(['', ''])
  const [surveySaving, setSurveySaving] = useState(false)
  const [surveyError, setSurveyError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [data, colleagues] = await Promise.all([engagementService.getAll(), engagementService.people()])
      setFeed(data.feed)
      setCelebrations(data.celebrations)
      setSurveys(data.surveys ?? [])
      setCanModerate(Boolean(data.canModerate))
      setPeople(colleagues.filter((c) => !c.isMe))
    } catch (err) {
      setError(errorText(err, 'Could not load the feed.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!postText.trim()) return
    if (mode === 'KUDOS' && !kudosTarget) {
      setActionError('Pick the colleague you want to thank.')
      return
    }
    setSubmitting(true)
    setActionError(null)
    try {
      const post = await engagementService.create({
        type: mode,
        content: postText.trim(),
        ...(mode === 'KUDOS' ? { targetEmployeeId: kudosTarget, badge } : {}),
      })
      setFeed((prev) => [post, ...prev])
      setPostText('')
    } catch (err) {
      setActionError(errorText(err, 'Could not post.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleLike = async (id: string) => {
    try {
      const updated = await engagementService.like(id)
      setFeed((prev) => prev.map((p) => (p.id === id ? updated : p)))
    } catch (err) {
      setActionError(errorText(err, 'Could not save your like.'))
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this post?')) return
    try {
      await engagementService.delete(id)
      setFeed((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setActionError(errorText(err, 'Could not delete the post.'))
    }
  }

  const toggleComments = async (postId: string) => {
    if (openComments[postId]) {
      setOpenComments(({ [postId]: _closed, ...rest }) => rest)
      return
    }
    setOpenComments((prev) => ({ ...prev, [postId]: 'loading' }))
    try {
      const list = await engagementService.comments(postId)
      setOpenComments((prev) => ({ ...prev, [postId]: list }))
    } catch (err) {
      setOpenComments(({ [postId]: _failed, ...rest }) => rest)
      setActionError(errorText(err, 'Could not load comments.'))
    }
  }

  const addComment = async (postId: string) => {
    const text = (commentDraft[postId] ?? '').trim()
    if (!text) return
    try {
      const c = await engagementService.addComment(postId, text)
      setOpenComments((prev) => {
        const list = prev[postId]
        return { ...prev, [postId]: Array.isArray(list) ? [...list, c] : [c] }
      })
      setCommentDraft((prev) => ({ ...prev, [postId]: '' }))
      setFeed((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, commentsCount: (p.commentsCount ?? 0) + 1 } : p)),
      )
    } catch (err) {
      setActionError(errorText(err, 'Could not add the comment.'))
    }
  }

  const deleteComment = async (postId: string, commentId: string) => {
    try {
      await engagementService.deleteComment(postId, commentId)
      setOpenComments((prev) => {
        const list = prev[postId]
        return Array.isArray(list) ? { ...prev, [postId]: list.filter((c) => c.id !== commentId) } : prev
      })
      setFeed((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, commentsCount: Math.max(0, (p.commentsCount ?? 1) - 1) } : p,
        ),
      )
    } catch (err) {
      setActionError(errorText(err, 'Could not delete the comment.'))
    }
  }

  const replaceSurvey = (s: PulseSurvey | null, id: string) => {
    setSurveys((prev) => (s ? prev.map((x) => (x.id === id ? s : x)) : prev.filter((x) => x.id !== id)))
  }

  const handleVote = async (surveyId: string, optionIndex: number) => {
    try {
      replaceSurvey(await engagementService.vote(surveyId, optionIndex), surveyId)
    } catch (err) {
      setActionError(errorText(err, 'Could not save your vote.'))
    }
  }

  const handleCloseSurvey = async (surveyId: string) => {
    if (!confirm('Close this survey? Nobody can vote after this.')) return
    try {
      replaceSurvey(await engagementService.closeSurvey(surveyId), surveyId)
    } catch (err) {
      setActionError(errorText(err, 'Could not close the survey.'))
    }
  }

  const handleDeleteSurvey = async (surveyId: string) => {
    if (!confirm('Delete this survey and its votes?')) return
    try {
      await engagementService.deleteSurvey(surveyId)
      replaceSurvey(null, surveyId)
    } catch (err) {
      setActionError(errorText(err, 'Could not delete the survey.'))
    }
  }

  const handleCreateSurvey = async (e: React.FormEvent) => {
    e.preventDefault()
    setSurveyError(null)
    const cleaned = options.map((o) => o.trim()).filter(Boolean)
    if (!question.trim() || cleaned.length < 2) {
      setSurveyError('Add a question and at least 2 options.')
      return
    }
    setSurveySaving(true)
    try {
      const s = await engagementService.createSurvey({ question: question.trim(), options: cleaned })
      setSurveys((prev) => [s, ...prev])
      setSurveyOpen(false)
      setQuestion('')
      setOptions(['', ''])
    } catch (err) {
      setSurveyError(errorText(err, 'Could not start the survey.'))
    } finally {
      setSurveySaving(false)
    }
  }

  const totalLikes = feed.reduce((acc, p) => acc + (p.likes || 0), 0)
  const kudosCount = feed.filter((p) => p.type === 'KUDOS').length
  const openSurveys = surveys.filter((s) => s.isOpen)
  const closedSurveys = surveys.filter((s) => !s.isOpen)

  const modes: { key: PostType; label: string; icon: typeof Award }[] = [
    { key: 'KUDOS', label: 'Kudos', icon: Award },
    { key: 'GENERAL', label: 'Post', icon: MessageSquare },
    ...(canModerate ? [{ key: 'ANNOUNCEMENT' as PostType, label: 'Announcement', icon: Megaphone }] : []),
  ]

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-pink-950 to-purple-950 text-white p-6 rounded-2xl border border-pink-500/20 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-pink-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <HeartHandshake size={14} /> Culture & recognition
          </div>
          <h1 className="text-2xl font-bold font-display">Company feed</h1>
          <p className="text-slate-300 text-sm mt-1">Thank a colleague, share news and answer quick surveys.</p>
        </div>
        <button
          onClick={() => void load()}
          className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-medium px-3.5 py-2 rounded-xl transition text-xs border border-white/10 w-fit cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button onClick={() => void load()} className="font-bold underline cursor-pointer">
            Try again
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="cursor-pointer" aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Feed column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Composer */}
          <div className="bg-white p-5 rounded-2xl">
            <div className="flex items-center gap-1.5 mb-3">
              {modes.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMode(m.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    mode === m.key ? 'bg-pink-600 text-white' : 'text-muted hover:bg-wash'
                  }`}
                >
                  <m.icon size={13} /> {m.label}
                </button>
              ))}
            </div>
            <form onSubmit={handlePost} className="space-y-3">
              <textarea
                rows={3}
                required
                maxLength={2000}
                placeholder={
                  mode === 'KUDOS'
                    ? 'Say what they did and why it mattered...'
                    : mode === 'ANNOUNCEMENT'
                      ? 'Share news with the whole company...'
                      : 'Share something with your colleagues...'
                }
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                className="w-full p-3 rounded-xl border border-hairline focus:border-pink-500 focus:outline-none text-xs resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                {mode === 'KUDOS' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={kudosTarget}
                      onChange={(e) => setKudosTarget(e.target.value)}
                      aria-label="Colleague"
                      className="px-3 py-1.5 rounded-lg border border-hairline font-semibold text-ink bg-wash cursor-pointer max-w-[260px] truncate"
                    >
                      <option value="">{people.length === 0 ? 'No colleagues yet' : 'Pick a colleague'}</option>
                      {people.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.department})
                        </option>
                      ))}
                    </select>
                    <select
                      value={badge}
                      onChange={(e) => setBadge(e.target.value)}
                      aria-label="Badge"
                      className="px-3 py-1.5 rounded-lg border border-hairline font-semibold text-ink bg-wash cursor-pointer"
                    >
                      {BADGES.map((b) => (
                        <option key={b.value} value={b.value}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="text-muted text-[11px]">
                    {mode === 'ANNOUNCEMENT' ? 'Shown to everyone with an announcement tag.' : 'Visible to everyone in the company.'}
                  </span>
                )}

                <button
                  type="submit"
                  disabled={submitting || !postText.trim()}
                  className="flex items-center gap-1.5 bg-pink-600 hover:bg-pink-500 text-white font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
                >
                  <Send size={14} /> {submitting ? 'Posting...' : mode === 'KUDOS' ? 'Send kudos' : 'Post'}
                </button>
              </div>
            </form>
          </div>

          {/* Feed */}
          <div className="space-y-4">
            {loading ? (
              <div className="p-12 text-center text-xs text-muted bg-white rounded-2xl">
                <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-pink-600" />
                Loading the feed...
              </div>
            ) : feed.length === 0 && !error ? (
              <div className="p-12 text-center text-xs text-muted bg-white rounded-2xl space-y-2">
                <Sparkles size={32} className="mx-auto text-pink-400" />
                <p className="font-semibold text-ink">No posts yet</p>
                <p className="text-[11px]">Be the first to thank a colleague.</p>
              </div>
            ) : (
              feed.map((item) => {
                const comments = openComments[item.id]
                return (
                  <div key={item.id} className="bg-white p-5 rounded-2xl space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-10 shrink-0 rounded-full bg-pink-100 text-pink-700 font-bold flex items-center justify-center text-xs">
                          {item.author.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-bold text-xs text-ink">{item.author}</h4>
                            {item.targetUser && (
                              <span className="text-[10px] text-pink-600 font-semibold bg-pink-50 px-2 py-0.5 rounded-full border border-pink-100">
                                ➔ {item.targetUser}
                              </span>
                            )}
                            {item.type === 'ANNOUNCEMENT' && (
                              <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                Announcement
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-muted">
                            {item.role ? `${item.role} • ` : ''}
                            {timeAgo(item.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.badge && (
                          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                            <Award size={13} /> {item.badge}
                          </span>
                        )}
                        {item.canDelete && (
                          <button
                            onClick={() => void handleDelete(item.id)}
                            className="p-1 text-slate-300 hover:text-rose-500 rounded transition cursor-pointer"
                            title="Delete post"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-ink leading-relaxed whitespace-pre-line">{item.content}</p>

                    <div className="pt-2 border-t border-hairline flex items-center justify-between text-xs text-muted">
                      <button
                        onClick={() => void handleLike(item.id)}
                        className={`flex items-center gap-1.5 font-bold cursor-pointer transition active:scale-95 ${
                          item.likedByMe ? 'text-pink-600' : 'text-slate-600 hover:text-pink-600'
                        }`}
                        aria-pressed={item.likedByMe}
                      >
                        <ThumbsUp size={14} className="text-pink-600" fill={item.likedByMe ? 'currentColor' : 'none'} />
                        <span>
                          {item.likes} {item.likes === 1 ? 'like' : 'likes'}
                        </span>
                      </button>
                      <button
                        onClick={() => void toggleComments(item.id)}
                        className="flex items-center gap-1 text-[11px] hover:text-ink cursor-pointer"
                      >
                        <MessageSquare size={13} /> {item.commentsCount || 0} comments
                      </button>
                    </div>

                    {comments && (
                      <div className="pt-2 space-y-2">
                        {comments === 'loading' ? (
                          <p className="text-[11px] text-muted">Loading comments...</p>
                        ) : (
                          comments.map((c) => (
                            <div key={c.id} className="group flex items-start gap-2 bg-wash/50 rounded-xl p-2.5">
                              <div className="flex-1 min-w-0">
                                <p className="text-[11px]">
                                  <span className="font-bold text-ink">{c.author}</span>{' '}
                                  <span className="text-muted">{timeAgo(c.createdAt)}</span>
                                </p>
                                <p className="text-xs text-ink whitespace-pre-line">{c.content}</p>
                              </div>
                              {c.canDelete && (
                                <button
                                  onClick={() => void deleteComment(item.id, c.id)}
                                  className="text-slate-300 hover:text-rose-500 cursor-pointer"
                                  title="Delete comment"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          ))
                        )}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            void addComment(item.id)
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            value={commentDraft[item.id] ?? ''}
                            onChange={(e) => setCommentDraft((prev) => ({ ...prev, [item.id]: e.target.value }))}
                            maxLength={1000}
                            placeholder="Write a comment..."
                            className="flex-1 px-3 py-2 rounded-xl border border-hairline text-xs focus:outline-none focus:border-pink-500"
                          />
                          <button
                            type="submit"
                            disabled={!(commentDraft[item.id] ?? '').trim()}
                            className="px-3 py-2 rounded-xl bg-pink-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                          >
                            Reply
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl space-y-3">
            <h3 className="text-xs font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp size={14} className="text-pink-600" /> This feed
            </h3>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="bg-wash/60 p-3 rounded-xl text-center">
                <span className="text-[10px] text-muted block">Posts</span>
                <span className="text-xl font-bold text-ink">{feed.length}</span>
              </div>
              <div className="bg-wash/60 p-3 rounded-xl text-center">
                <span className="text-[10px] text-muted block">Kudos</span>
                <span className="text-xl font-bold text-ink">{kudosCount}</span>
              </div>
              <div className="bg-wash/60 p-3 rounded-xl text-center">
                <span className="text-[10px] text-muted block">Likes</span>
                <span className="text-xl font-bold text-pink-600">{totalLikes}</span>
              </div>
            </div>
          </div>

          {/* Pulse surveys */}
          <div className="bg-white p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <BarChart3 size={16} className="text-indigo-500" /> Pulse surveys
              </h3>
              {canModerate && (
                <button
                  onClick={() => {
                    setSurveyError(null)
                    setSurveyOpen(true)
                  }}
                  className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  <Plus size={13} /> New
                </button>
              )}
            </div>
            {openSurveys.length === 0 && closedSurveys.length === 0 && (
              <p className="text-[11px] text-muted">No surveys right now.</p>
            )}
            {[...openSurveys, ...closedSurveys].map((s) => (
              <SurveyCard
                key={s.id}
                survey={s}
                canModerate={canModerate}
                onVote={(i) => void handleVote(s.id, i)}
                onClose={() => void handleCloseSurvey(s.id)}
                onDelete={() => void handleDeleteSurvey(s.id)}
              />
            ))}
          </div>

          {/* Celebrations */}
          <div className="bg-white p-5 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2">
              <PartyPopper size={16} className="text-amber-500" /> Coming up this week
            </h3>
            <div className="space-y-3 text-xs">
              {celebrations.length === 0 && <p className="text-[11px] text-muted">No birthdays or work anniversaries in the next 7 days.</p>}
              {celebrations.map((cel) => (
                <div
                  key={cel.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border ${
                    cel.type === 'BIRTHDAY' ? 'bg-amber-50/70 border-amber-200' : 'bg-purple-50/70 border-purple-200'
                  }`}
                >
                  {cel.type === 'BIRTHDAY' ? (
                    <Cake size={20} className="text-amber-600 shrink-0" />
                  ) : (
                    <Award size={20} className="text-purple-600 shrink-0" />
                  )}
                  <div className="flex-1">
                    <h4 className="font-bold text-ink">{cel.name}</h4>
                    <p className="text-[10px] text-muted">{cel.subtitle}</p>
                  </div>
                  <span className="text-[10px] font-semibold text-muted">{cel.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Modal open={surveyOpen} onClose={() => setSurveyOpen(false)} title="New pulse survey" description="One question, a few options. Each person votes once. Only managers see the results.">
        <form onSubmit={handleCreateSurvey} className="space-y-4 text-xs">
          <div>
            <label className="block text-ink font-semibold mb-1" htmlFor="pulse-question">
              Question
            </label>
            <input
              id="pulse-question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={300}
              placeholder="e.g. How was your week?"
              className="w-full px-3 py-2 rounded-ctl border border-hairline focus:border-pine focus:outline-none"
            />
          </div>
          <div className="space-y-2">
            <span className="block text-ink font-semibold">Options</span>
            {options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  value={o}
                  onChange={(e) => setOptions((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
                  maxLength={100}
                  placeholder={`Option ${i + 1}`}
                  className="flex-1 px-3 py-2 rounded-ctl border border-hairline focus:border-pine focus:outline-none"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => prev.filter((_x, j) => j !== i))}
                    className="text-muted hover:text-rose-600 cursor-pointer"
                    aria-label={`Remove option ${i + 1}`}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
            {options.length < 6 && (
              <button
                type="button"
                onClick={() => setOptions((prev) => [...prev, ''])}
                className="text-[11px] font-semibold text-pine cursor-pointer"
              >
                + Add option
              </button>
            )}
          </div>
          {surveyError && <p className="text-rose-700">{surveyError}</p>}
          <div className="flex justify-end gap-2 pt-2 border-t border-hairline">
            <Button type="button" variant="secondary" size="sm" onClick={() => setSurveyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={surveySaving}>
              {surveySaving ? 'Starting...' : 'Start survey'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function SurveyCard({
  survey,
  canModerate,
  onVote,
  onClose,
  onDelete,
}: {
  survey: PulseSurvey
  canModerate: boolean
  onVote: (i: number) => void
  onClose: () => void
  onDelete: () => void
}) {
  const voted = survey.myVote !== null
  const total = survey.results ? survey.results.reduce((a, b) => a + b, 0) : survey.totalVotes
  return (
    <div className="p-3 rounded-xl space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-bold text-ink">{survey.question}</p>
        {!survey.isOpen && (
          <span className="flex items-center gap-1 text-[10px] text-muted shrink-0">
            <Lock size={11} /> Closed
          </span>
        )}
      </div>
      <div className="space-y-1.5">
        {survey.options.map((opt, i) => {
          const count = survey.results?.[i] ?? 0
          const pct = total > 0 ? Math.round((count / total) * 100) : 0
          const mine = survey.myVote === i
          if (survey.results) {
            return (
              <div key={i} className="text-[11px]">
                <div className="flex items-center justify-between">
                  <span className={mine ? 'font-bold text-indigo-700' : 'text-ink'}>
                    {opt}
                    {mine ? ' (your vote)' : ''}
                  </span>
                  <span className="text-muted">
                    {count} · {pct}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-wash overflow-hidden">
                  <div className="h-full bg-indigo-500" style={{ width: `${pct}%` }} />
                </div>
                {survey.isOpen && !voted && (
                  <button onClick={() => onVote(i)} className="text-[10px] text-indigo-600 font-semibold cursor-pointer">
                    Vote
                  </button>
                )}
              </div>
            )
          }
          return (
            <button
              key={i}
              disabled={voted || !survey.isOpen}
              onClick={() => onVote(i)}
              className={`w-full text-left px-3 py-1.5 rounded-lg border text-[11px] transition ${
                mine
                  ? 'border-indigo-400 bg-indigo-50 font-bold text-indigo-700'
                  : 'border-hairline hover:bg-wash disabled:hover:bg-transparent cursor-pointer disabled:cursor-default'
              }`}
            >
              {opt}
              {mine ? ' ✓' : ''}
            </button>
          )
        })}
      </div>
      <div className="flex items-center justify-between text-[10px] text-muted">
        <span>
          {voted ? 'Thanks for voting.' : survey.isOpen ? 'One vote per person.' : ''} {total} vote{total === 1 ? '' : 's'}
        </span>
        {canModerate && (
          <span className="flex items-center gap-2">
            {survey.isOpen && (
              <button onClick={onClose} className="font-semibold hover:text-ink cursor-pointer">
                Close
              </button>
            )}
            <button onClick={onDelete} className="font-semibold hover:text-rose-600 cursor-pointer">
              Delete
            </button>
          </span>
        )}
      </div>
    </div>
  )
}

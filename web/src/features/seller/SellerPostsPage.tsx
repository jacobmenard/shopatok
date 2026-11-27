import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { Button, Card, EmptyState, ErrorState, PageLoader, Photo } from '../../components/ui'
import { api, ApiError, toFormData } from '../../lib/api'
import { formatCount, formatDateTime } from '../../lib/format'
import type { Comment, Paginated, Post, PostQuota, Product } from '../../types/api'

type PostsResponse = Paginated<Post> & { meta: { quota: PostQuota } }

export function SellerPostsPage() {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const posts = useQuery({ queryKey: ['seller', 'posts'], queryFn: () => api<PostsResponse>('/seller/posts') })

  if (posts.isPending) return <PageLoader />
  if (posts.isError) return <ErrorState message={posts.error.message} onRetry={() => posts.refetch()} />

  const quota = posts.data.meta.quota
  const list = posts.data.data
  const selected = list.find((p) => p.id === selectedId) ?? list[0]

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold">Posts</h1>
      <Composer quota={quota} />

      {list.length === 0 ? (
        <EmptyState title="No posts yet">Your first post appears in the feed and on your shop page.</EmptyState>
      ) : (
        <div className="flex flex-wrap items-start gap-4">
          <Card className="min-w-0 flex-[999_1_460px] overflow-hidden">
            {list.map((post) => (
              <button
                key={post.id}
                onClick={() => setSelectedId(post.id)}
                aria-pressed={post.id === selected?.id}
                className={`flex w-full items-center gap-3.5 border-b border-line px-4 py-3.5 text-left last:border-b-0 ${post.id === selected?.id ? 'bg-brand-tint shadow-[inset_4px_0_0_var(--color-brand)]' : 'hover:bg-surface'}`}
              >
                <Photo url={post.media?.[0]?.url} alt="" className="size-16 shrink-0 rounded-lg" />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="line-clamp-2 text-sm font-semibold">{post.caption}</span>
                  <span className="flex flex-wrap gap-3.5 text-xs text-muted">
                    <span>{formatDateTime(post.published_at)}</span>
                    <span><strong className="text-ink">{formatCount(post.view_count)}</strong> views</span>
                    <span><strong className="text-ink">{post.likes_count}</strong> likes</span>
                    <span><strong className="text-ink">{post.comments_count}</strong> comments</span>
                  </span>
                </span>
                {!!post.unanswered_comments_count && (
                  <span className="shrink-0 rounded-full bg-brand-soft px-2 py-1 text-[11px] font-extrabold text-brand-dark">{post.unanswered_comments_count} to answer</span>
                )}
              </button>
            ))}
          </Card>
          {selected && <CommentsPanel key={selected.id} post={selected} />}
        </div>
      )}
    </div>
  )
}

function Composer({ quota }: { quota: PostQuota }) {
  const queryClient = useQueryClient()
  const [caption, setCaption] = useState('')
  const [media, setMedia] = useState<File[]>([])
  const [tagged, setTagged] = useState<number[]>([])

  const products = useQuery({
    queryKey: ['seller', 'products', 'active', '', 1],
    queryFn: () => api<Paginated<Product>>('/seller/products', { query: { filter: 'active' } }),
  })

  const publish = useMutation({
    mutationFn: () => api('/seller/posts', { method: 'POST', body: toFormData({ caption, media, product_ids: tagged }) }),
    onSuccess: () => {
      setCaption('')
      setMedia([])
      setTagged([])
      queryClient.invalidateQueries({ queryKey: ['seller'] })
      queryClient.invalidateQueries({ queryKey: ['posts'] })
    },
  })

  const none = quota.remaining_today === 0
  const err = publish.error instanceof ApiError ? publish.error : null

  const submit = (event: FormEvent) => {
    event.preventDefault()
    publish.mutate()
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-extrabold">New post</h2>
        <div className={`flex items-center gap-2.5 rounded-full px-3.5 py-2 ${none ? 'bg-danger-soft' : 'bg-brand-soft'}`}>
          <span aria-hidden="true" className="flex gap-0.5">
            {Array.from({ length: quota.limit }, (_, i) => (
              <span key={i} className={`h-5 w-1.5 rounded ${i < quota.limit - quota.remaining_today ? 'bg-stone-300' : 'bg-brand'}`} />
            ))}
          </span>
          <span className="text-[13px] font-extrabold">{none ? 'No posts left today' : `${quota.remaining_today} of ${quota.limit} posts left today`}</span>
          <span className="text-xs text-muted">· resets 12:00 midnight</span>
        </div>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">Caption</span>
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={3} maxLength={500} placeholder="What's new in your shop?"
            className="rounded-xl border-[1.5px] border-stone-300 p-3 text-[15px] outline-none focus:border-brand" />
          <span className="flex justify-between text-xs">
            <span className="font-semibold text-danger">{err?.field('caption')}</span>
            <span className="text-muted">{caption.length} / 500</span>
          </span>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">Photos or video</span>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4" onChange={(e) => setMedia(Array.from(e.target.files ?? []).slice(0, 10))} className="text-sm" />
          <span className="text-xs text-muted">{media.length ? `${media.length} file(s) selected` : 'JPG, PNG or MP4, up to 10 files'}</span>
          {(err?.field('media') ?? err?.field('media.0')) && <span className="text-xs font-semibold text-danger">{err?.field('media') ?? err?.field('media.0')}</span>}
        </label>

        {!!products.data?.data.length && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-bold">Tag products</legend>
            <div className="flex flex-wrap gap-2">
              {products.data.data.map((p) => {
                const on = tagged.includes(p.id)
                return (
                  <button key={p.id} type="button" aria-pressed={on} onClick={() => setTagged((t) => (on ? t.filter((x) => x !== p.id) : [...t, p.id].slice(0, 10)))}
                    className={`h-9 rounded-full border-[1.5px] px-3.5 text-[13px] font-bold ${on ? 'border-brand bg-brand-tint text-brand-dark' : 'border-line'}`}>
                    {p.name}
                  </button>
                )
              })}
            </div>
            {err?.field('product_ids') && <span className="text-xs font-semibold text-danger">{err.field('product_ids')}</span>}
          </fieldset>
        )}

        {err?.field('quota') && <p role="alert" className="text-sm font-semibold text-danger">{err.field('quota')}</p>}
        {err && err.status === 403 && <p role="alert" className="text-sm font-semibold text-danger">{err.message}</p>}
        <Button type="submit" className="self-start" disabled={none || !caption.trim() || media.length === 0} loading={publish.isPending}>Publish to feed</Button>
      </form>
    </Card>
  )
}

function CommentsPanel({ post }: { post: Post }) {
  const queryClient = useQueryClient()
  const [replyingTo, setReplyingTo] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const key = ['seller', 'post-comments', post.id]

  const comments = useQuery({ queryKey: key, queryFn: () => api<Paginated<Comment>>(`/seller/posts/${post.id}/comments`) })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['seller'] })

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'visible' | 'hidden' }) => api(`/seller/comments/${id}`, { method: 'PATCH', body: { status } }),
    onSuccess: refresh,
  })
  const reply = useMutation({
    mutationFn: ({ id, body }: { id: number; body: string }) => api(`/seller/comments/${id}/reply`, { method: 'POST', body: { body } }),
    onSuccess: () => { setReplyingTo(null); setDraft(''); refresh() },
  })
  const remove = useMutation({
    mutationFn: (id: number) => api(`/seller/comments/${id}`, { method: 'DELETE' }),
    onSuccess: refresh,
  })
  const removePost = useMutation({
    mutationFn: () => api(`/seller/posts/${post.id}`, { method: 'DELETE' }),
    onSuccess: refresh,
  })

  return (
    <Card className="flex w-full max-w-md flex-1 basis-80 flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold">Comments</h2>
          <p className="line-clamp-1 text-sm text-muted">On “{post.caption}”</p>
        </div>
        <button onClick={() => window.confirm('Delete this post? It still counts toward today’s limit.') && removePost.mutate()}
          className="text-xs font-bold text-danger">Delete post</button>
      </div>

      {comments.isPending && <PageLoader />}
      {comments.data?.data.length === 0 && <p className="text-sm text-muted">No comments yet.</p>}

      {comments.data?.data.map((c) => (
        <div key={c.id} className={`flex flex-col gap-1.5 border-b border-surface pb-3 ${c.status === 'hidden' ? 'opacity-60' : ''}`}>
          <p className="text-sm"><strong>{c.author?.name}</strong> {c.body}</p>
          {c.status === 'hidden' && <span className="text-xs font-bold text-muted">Hidden from customers</span>}
          {c.replies?.map((r) => (
            <p key={r.id} className="ml-4 rounded-lg bg-brand-tint px-3 py-2 text-[13px]"><strong className="text-brand-dark">{r.author?.name}</strong> {r.body}</p>
          ))}
          {replyingTo === c.id && (
            <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) reply.mutate({ id: c.id, body: draft.trim() }) }} className="ml-4 flex gap-1.5">
              <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} aria-label={`Reply to ${c.author?.name}`}
                placeholder="Reply as your shop" className="h-9 min-w-0 flex-1 rounded-full border border-stone-300 px-3 text-[13px]" />
              <Button size="sm" type="submit" loading={reply.isPending}>Reply</Button>
            </form>
          )}
          <div className="flex gap-1">
            <button onClick={() => { setReplyingTo(c.id); setDraft('') }} className="px-2 py-1 text-xs font-bold text-brand">Reply</button>
            <button onClick={() => setStatus.mutate({ id: c.id, status: c.status === 'hidden' ? 'visible' : 'hidden' })} className="px-2 py-1 text-xs font-bold text-body">
              {c.status === 'hidden' ? 'Unhide' : 'Hide'}
            </button>
            <button onClick={() => remove.mutate(c.id)} className="px-2 py-1 text-xs font-bold text-danger">Delete</button>
          </div>
        </div>
      ))}
    </Card>
  )
}

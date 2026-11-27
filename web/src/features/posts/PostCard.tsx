import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { CommentIcon, EyeIcon, HeartIcon, TagIcon } from '../../components/icons'
import { Avatar, Button, Photo, Spinner } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import { useAuth } from '../../lib/useAuth'
import { formatCount, formatPeso, timeAgo } from '../../lib/format'
import type { Comment, Paginated, Post } from '../../types/api'

/** Count a view once the post has been at least half on screen for a second. */
function useViewTracking(postId: number) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element || !('IntersectionObserver' in window)) return

    let timer: number | undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          timer = window.setTimeout(() => {
            api(`/posts/${postId}/view`, { method: 'POST' }).catch(() => undefined)
            observer.disconnect()
          }, 1000)
        } else {
          window.clearTimeout(timer)
        }
      },
      { threshold: 0.5 },
    )

    observer.observe(element)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [postId])

  return ref
}

type LikeResponse = { liked: boolean; likes_count: number }

/** Patch a post wherever it is cached (feed pages, shop pages). */
function patchPostInCache(queryClient: ReturnType<typeof useQueryClient>, postId: number, patch: Partial<Post>) {
  queryClient.setQueriesData<InfiniteData<Paginated<Post>>>({ queryKey: ['posts'] }, (data) =>
    data && {
      ...data,
      pages: data.pages.map((page) => ({ ...page, data: page.data.map((p) => (p.id === postId ? { ...p, ...patch } : p)) })),
    },
  )
}

export function PostCard({ post }: { post: Post }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const viewRef = useViewTracking(post.id)
  const [showComments, setShowComments] = useState(false)

  const like = useMutation({
    mutationFn: (liked: boolean) => api<LikeResponse>(`/posts/${post.id}/like`, { method: liked ? 'POST' : 'DELETE' }),
    onMutate: (liked) => patchPostInCache(queryClient, post.id, {
      liked_by_me: liked,
      likes_count: post.likes_count + (liked ? 1 : -1),
    }),
    onSuccess: (r) => patchPostInCache(queryClient, post.id, { liked_by_me: r.liked, likes_count: r.likes_count }),
    onError: () => patchPostInCache(queryClient, post.id, { liked_by_me: post.liked_by_me, likes_count: post.likes_count }),
  })

  const toggleLike = () => (user ? like.mutate(!post.liked_by_me) : navigate('/login'))
  const media = post.media?.[0]
  const product = post.products?.[0]
  const shop = post.shop

  return (
    <article ref={viewRef} className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="flex items-center gap-3 px-4 py-3">
        <Avatar name={shop?.name ?? 'Shop'} url={shop?.logo_url} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Link to={`/shops/${shop?.slug}`} className="truncate text-[15px] font-bold hover:underline">{shop?.name}</Link>
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <time dateTime={post.published_at}>{timeAgo(post.published_at)}</time>
            <span aria-hidden="true">·</span>
            <EyeIcon size={14} /> {formatCount(post.view_count)} views
          </span>
        </div>
        <Link to={`/shops/${shop?.slug}`} className="rounded-full border-[1.5px] border-brand px-3.5 py-1.5 text-[13px] font-bold text-brand hover:bg-brand-tint">
          Visit shop
        </Link>
      </div>

      <p className="whitespace-pre-line px-4 pb-3 text-sm leading-relaxed">{post.caption}</p>

      {media?.type === 'video' ? (
        <video src={media.url} controls playsInline preload="metadata" className="aspect-square w-full bg-black object-contain" />
      ) : (
        <Photo url={media?.url} alt={product ? product.name : 'Post photo'} className="aspect-square w-full" />
      )}

      {product && (
        <Link
          to={`/shops/${shop?.slug}/products/${product.slug}`}
          className="mx-4 mt-3 flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 hover:bg-surface"
        >
          <TagIcon size={18} className="text-brand" />
          <span className="flex flex-1 flex-col">
            <span className="text-sm font-semibold">{product.name}</span>
            <span className="text-[15px] font-extrabold text-brand">{formatPeso(product.price_cents)}</span>
          </span>
          <span className="text-[13px] font-bold text-brand">View</span>
        </Link>
      )}

      <div className="flex items-center gap-1 px-2 pb-2 pt-1">
        <button
          onClick={toggleLike}
          aria-pressed={post.liked_by_me}
          aria-label={post.liked_by_me ? 'Unlike' : 'Like'}
          className={`flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${post.liked_by_me ? 'text-brand' : 'text-ink'} hover:bg-surface`}
        >
          <HeartIcon filled={post.liked_by_me} /> {formatCount(post.likes_count)}
        </button>
        <button
          onClick={() => setShowComments((v) => !v)}
          aria-expanded={showComments}
          className="flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-surface"
        >
          <CommentIcon /> {formatCount(post.comments_count)}
          <span className="sr-only">comments</span>
        </button>
      </div>

      {showComments && <Comments post={post} />}
    </article>
  )
}

function Comments({ post }: { post: Post }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [body, setBody] = useState('')

  const comments = useInfiniteQuery({
    queryKey: ['post-comments', post.id],
    queryFn: ({ pageParam }) => api<Paginated<Comment>>(`/posts/${post.id}/comments`, { query: { page: pageParam } }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  })

  const add = useMutation({
    mutationFn: (text: string) => api<{ data: Comment }>(`/posts/${post.id}/comments`, { method: 'POST', body: { body: text } }),
    onSuccess: () => {
      setBody('')
      patchPostInCache(queryClient, post.id, { comments_count: post.comments_count + 1 })
      queryClient.invalidateQueries({ queryKey: ['post-comments', post.id] })
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (body.trim()) add.mutate(body.trim())
  }

  const list = comments.data?.pages.flatMap((p) => p.data) ?? []

  return (
    <div className="flex flex-col gap-3 border-t border-line px-4 py-3">
      {comments.isPending && <span className="text-brand"><Spinner small /></span>}
      {comments.isError && <p className="text-sm text-danger">Couldn't load comments.</p>}
      {comments.isSuccess && list.length === 0 && <p className="text-sm text-muted">No comments yet. Ask the shop something!</p>}
      {list.map((comment) => (
        <div key={comment.id} className="flex flex-col gap-1.5 text-sm">
          <p><strong>{comment.author?.name}</strong> {comment.body}</p>
          {comment.replies?.map((reply) => (
            <p key={reply.id} className="ml-4 rounded-lg bg-brand-tint px-3 py-2">
              <strong className={reply.author?.is_shop ? 'text-brand-dark' : ''}>{reply.author?.name}</strong> {reply.body}
            </p>
          ))}
        </div>
      ))}
      {comments.hasNextPage && (
        <button onClick={() => comments.fetchNextPage()} className="self-start text-sm font-bold text-brand">More comments</button>
      )}
      {user ? (
        <form onSubmit={submit} className="flex gap-2">
          <label className="sr-only" htmlFor={`comment-${post.id}`}>Write a comment</label>
          <input
            id={`comment-${post.id}`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={1000}
            placeholder="Write a comment"
            className="h-10 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-sm outline-none focus:border-brand"
          />
          <Button size="sm" type="submit" loading={add.isPending} disabled={!body.trim()}>Post</Button>
        </form>
      ) : (
        <Link to="/login" className="text-sm font-bold text-brand">Sign in to comment</Link>
      )}
      {add.error instanceof ApiError && <p className="text-sm text-danger">{add.error.field('body') ?? add.error.message}</p>}
    </div>
  )
}

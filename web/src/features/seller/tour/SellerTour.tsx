import { type CSSProperties, type KeyboardEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { findTourTarget, type TourStep } from './sellerTourSteps'

const SPOTLIGHT_PADDING = 6
const CARD_GAP = 12
const VIEWPORT_MARGIN = 16

type Box = { top: number; left: number; width: number; height: number }

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function measureTarget(target: TourStep['target']): Box | null {
  const rect = findTourTarget(target)?.getBoundingClientRect()
  if (!rect || rect.width === 0 || rect.height === 0) return null
  return {
    top: rect.top - SPOTLIGHT_PADDING,
    left: rect.left - SPOTLIGHT_PADDING,
    width: rect.width + SPOTLIGHT_PADDING * 2,
    height: rect.height + SPOTLIGHT_PADDING * 2,
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max))

/** Below the spotlight if it fits, then above, then beside it, else pinned to the bottom of the viewport. */
function placeCard(spot: Box | null, card: { width: number; height: number }): { top: number; left: number } {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const maxLeft = vw - card.width - VIEWPORT_MARGIN
  const maxTop = vh - card.height - VIEWPORT_MARGIN

  if (!spot) return { top: (vh - card.height) / 2, left: (vw - card.width) / 2 }

  const centeredLeft = clamp(spot.left + spot.width / 2 - card.width / 2, VIEWPORT_MARGIN, maxLeft)
  const besideTop = clamp(spot.top, VIEWPORT_MARGIN, maxTop)
  const below = spot.top + spot.height + CARD_GAP
  const above = spot.top - CARD_GAP - card.height
  const right = spot.left + spot.width + CARD_GAP
  const left = spot.left - CARD_GAP - card.width

  if (below <= maxTop) return { top: below, left: centeredLeft }
  if (above >= VIEWPORT_MARGIN) return { top: above, left: centeredLeft }
  if (right <= maxLeft) return { top: besideTop, left: right }
  if (left >= VIEWPORT_MARGIN) return { top: besideTop, left }
  return { top: maxTop, left: centeredLeft }
}

/**
 * Step-by-step walkthrough that spotlights elements marked with `tourAnchor()`.
 * Uses a modal <dialog>, so focus stays inside it and the page behind is inert.
 */
export function SellerTour({ steps, onClose }: { steps: TourStep[]; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const [index, setIndex] = useState(0)
  const [spot, setSpot] = useState<Box | null>(null)
  const [cardPosition, setCardPosition] = useState<{ top: number; left: number } | null>(null)

  const step = steps[index]
  const target = step.target
  const isFirst = index === 0
  const isLast = index === steps.length - 1

  const next = useCallback(() => (isLast ? onClose() : setIndex((i) => i + 1)), [isLast, onClose])
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  // Keyed on index/target (not the step object) so a parent re-render doesn't re-scroll or steal focus.
  useEffect(() => {
    findTourTarget(target)?.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    primaryRef.current?.focus()

    let frame = 0
    const remeasure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setSpot(measureTarget(target)))
    }
    remeasure()
    window.addEventListener('resize', remeasure)
    window.addEventListener('scroll', remeasure, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', remeasure)
      window.removeEventListener('scroll', remeasure, true)
    }
  }, [index, target])

  useLayoutEffect(() => {
    const card = cardRef.current
    if (card) setCardPosition(placeCard(spot, { width: card.offsetWidth, height: card.offsetHeight }))
  }, [spot, step])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') next()
    else if (event.key === 'ArrowLeft') back()
  }

  const spotlightStyle: CSSProperties | undefined = spot
    ? { top: spot.top, left: spot.left, width: spot.width, height: spot.height, boxShadow: '0 0 0 9999px rgb(28 25 23 / 0.55)' }
    : undefined

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="seller-tour-title"
      aria-describedby="seller-tour-body"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={onKeyDown}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      {spotlightStyle ? (
        <div aria-hidden="true" className="pointer-events-none fixed rounded-xl ring-2 ring-brand motion-safe:transition-all motion-safe:duration-200" style={spotlightStyle} />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-ink/55" />
      )}

      <div
        ref={cardRef}
        className="fixed flex w-[min(360px,calc(100vw-32px))] flex-col gap-3 rounded-2xl bg-white p-5 shadow-xl"
        style={cardPosition ?? { visibility: 'hidden' }}
      >
        <div aria-live="polite" className="flex flex-col gap-1.5">
          <p className="text-xs font-extrabold text-brand">Step {index + 1} of {steps.length}</p>
          <h2 id="seller-tour-title" className="text-lg font-extrabold leading-snug">{step.title}</h2>
          <p id="seller-tour-body" className="text-sm leading-relaxed text-body">{step.body}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {isLast ? <span /> : (
            <button type="button" onClick={onClose} className="h-9 rounded-full px-2 text-[13px] font-bold text-muted hover:text-ink">
              Skip tour
            </button>
          )}
          <div className="flex gap-2">
            {!isFirst && <Button type="button" variant="ghost" size="sm" onClick={back}>Back</Button>}
            <Button ref={primaryRef} type="button" size="sm" onClick={next}>
              {isFirst ? 'Show me around' : isLast ? 'Finish' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  )
}

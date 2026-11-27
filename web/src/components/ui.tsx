import type { ButtonHTMLAttributes, ComponentProps, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { useId } from 'react'
import { initials } from '../lib/format'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'dark' | 'danger'

const buttonStyles: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark disabled:bg-stone-300 disabled:text-muted',
  secondary: 'border-[1.5px] border-brand bg-white text-brand hover:bg-brand-tint disabled:border-stone-300 disabled:text-muted',
  ghost: 'bg-surface text-ink hover:bg-line disabled:text-muted',
  dark: 'bg-ink text-white hover:bg-stone-700 disabled:bg-stone-300',
  danger: 'border-[1.5px] border-red-300 bg-white text-danger hover:bg-danger-soft',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  children,
  disabled,
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg'; loading?: boolean }) {
  const sizes = { sm: 'h-9 px-3.5 text-[13px]', md: 'h-11 px-5 text-sm', lg: 'h-12 px-6 text-[15px]' }
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-bold transition-colors disabled:cursor-not-allowed ${sizes[size]} ${buttonStyles[variant]} ${className}`}
    >
      {loading && <Spinner small />}
      {children}
    </button>
  )
}

export function Spinner({ small = false, label = 'Loading' }: { small?: boolean; label?: string }) {
  return (
    <span role="status" aria-label={label} className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${small ? 'size-4' : 'size-6'}`} />
  )
}

export function PageLoader() {
  return (
    <div className="flex justify-center py-20 text-brand">
      <Spinner />
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-6 py-12 text-center">
      <p className="font-bold">Something went wrong</p>
      <p className="max-w-sm text-sm text-muted">{message}</p>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
      <p className="font-bold">{title}</p>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
    </div>
  )
}

export function Avatar({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }) {
  return url ? (
    <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-bold text-brand-dark"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.35) }}
    >
      {initials(name)}
    </span>
  )
}

export function Photo({ url, alt, className = '' }: { url?: string | null; alt: string; className?: string }) {
  return url ? (
    <img src={url} alt={alt} loading="lazy" className={`bg-surface object-cover ${className}`} />
  ) : (
    <div role="img" aria-label={alt} className={`flex items-center justify-center bg-brand-soft/60 text-muted ${className}`}>
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-5-5L5 21" />
      </svg>
    </div>
  )
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span role="img" aria-label={`${value.toFixed(1)} out of 5 stars`} className="inline-flex gap-px">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = value >= n - 0.25
        return (
          <svg key={n} aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'var(--color-star)' : 'none'} stroke={filled ? 'var(--color-star)' : '#a8a29e'} strokeWidth="1.5" strokeLinejoin="round">
            <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z" />
          </svg>
        )
      })}
    </span>
  )
}

export function Pill({ tone = 'neutral', children }: { tone?: 'neutral' | 'brand' | 'success' | 'info' | 'warning' | 'danger'; children: ReactNode }) {
  const tones = {
    neutral: 'bg-surface text-ink',
    brand: 'bg-brand-soft text-brand-dark',
    success: 'bg-success-soft text-green-900',
    info: 'bg-blue-100 text-blue-900',
    warning: 'bg-yellow-100 text-yellow-900',
    danger: 'bg-danger-soft text-danger',
  }
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold ${tones[tone]}`}>{children}</span>
}

type FieldProps = { label: string; error?: string; hint?: string; className?: string }

function FieldShell({ id, label, error, hint, className = '', children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-bold">{label}</label>
      {children}
      {error ? (
        <span id={`${id}-error`} className="text-[13px] font-semibold text-danger">{error}</span>
      ) : hint ? (
        <span id={`${id}-hint`} className="text-xs text-muted">{hint}</span>
      ) : null}
    </div>
  )
}

const inputClass = 'h-11 rounded-xl border-[1.5px] border-stone-300 bg-white px-3.5 text-[15px] outline-none focus:border-brand aria-[invalid=true]:border-danger'

export function TextField({ label, error, hint, className, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={inputClass} {...props} />
    </FieldShell>
  )
}

export function TextArea({ label, error, hint, className, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <textarea id={id} aria-invalid={!!error} className={`${inputClass} h-auto py-3 leading-relaxed`} {...props} />
    </FieldShell>
  )
}

export function SelectField({ label, error, hint, className, children, ...props }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <select id={id} aria-invalid={!!error} className={inputClass} {...props}>{children}</select>
    </FieldShell>
  )
}

export function Chip({ active, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { active: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      {...props}
      className={`h-9 shrink-0 rounded-full border px-4 text-[13px] font-bold transition-colors ${active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-stone-400'}`}
    >
      {children}
    </button>
  )
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-2xl border border-line bg-white ${className}`}>{children}</section>
}

/** End-of-list marker for infinite lists; shows a spinner while the next page loads. */
export function LoadMore({ setSentinel, loading }: { setSentinel: (element: HTMLElement | null) => void; loading: boolean }) {
  return (
    <div ref={setSentinel} className="flex justify-center py-4 text-brand">
      {loading && <Spinner />}
    </div>
  )
}

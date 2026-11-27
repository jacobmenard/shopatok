export function Logo({ suffix, className = '' }: { suffix?: string; className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <span className="text-2xl font-extrabold tracking-tight">
        Sho<span className="text-brand">patok</span>
      </span>
      {suffix && <span className="text-xs font-bold text-muted">{suffix}</span>}
    </span>
  )
}

type Props = {
  className?: string
  label?: string
}

/** Soft shimmer block for loading placeholders. */
export function Skeleton({ className = '', label = 'Loading…' }: Props) {
  return (
    <div
      className={`mp-skeleton rounded-[var(--radius)] ${className}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    />
  )
}

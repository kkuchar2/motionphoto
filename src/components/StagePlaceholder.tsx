import { MotionPhotoIcon } from '@/components/MotionPhotoIcon'
import { Skeleton } from '@/components/Skeleton'

type Props = {
  busy?: boolean
}

/** Empty / loading stage — fills remaining viewport height. */
export function StagePlaceholder({ busy }: Props) {
  if (busy) {
    return (
      <div
        className="mp-fade-in relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[var(--radius)] border border-(--border) bg-(--stage)"
        role="status"
        aria-live="polite"
        aria-label="Reading Motion Photo…"
      >
        <Skeleton className="absolute inset-0 h-full w-full rounded-none" label="Reading Motion Photo…" />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-(--stage-ink)">
          <MotionPhotoIcon size={28} className="mp-pulse opacity-90" />
          <p className="font-mono text-xs tracking-wide">Reading…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-3 rounded-[var(--radius)] border border-dashed border-(--border) bg-(--surface) px-4 text-center">
      <span className="flex size-11 items-center justify-center rounded-[var(--radius)] bg-(--primary-soft) text-(--primary)">
        <MotionPhotoIcon size={26} />
      </span>
      <div className="max-w-[28ch]">
        <p className="text-sm font-medium text-(--ink)">No photo yet</p>
        <p className="mt-1 text-xs leading-relaxed text-(--muted)">
          Drop a Samsung Motion Photo or an Apple Live Photo pair to preview.
        </p>
      </div>
    </div>
  )
}

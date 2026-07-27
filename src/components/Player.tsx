import { useEffect, useState } from 'react'
import { LivePhoto } from 'motion-photo/react'
import type { MotionPhotoInput } from 'motion-photo'
import { MotionPhotoIcon } from '@/components/MotionPhotoIcon'
import { Skeleton } from '@/components/Skeleton'

type Props = {
  src: MotionPhotoInput
  label: string
  kind: 'samsung' | 'apple'
}

export function Player({ src, label, kind }: Props) {
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    setBooting(true)
    const t = window.setTimeout(() => setBooting(false), 80)
    return () => window.clearTimeout(t)
  }, [src])

  return (
    <section
      className="mp-fade-in flex h-full min-h-0 flex-col gap-2"
      aria-label={`${kind === 'samsung' ? 'Motion Photo' : 'Live Photo'} player`}
    >
      <div className="flex min-w-0 shrink-0 items-baseline justify-between gap-3">
        <p className="shrink-0 font-mono text-[0.65rem] uppercase tracking-wider text-(--muted)">
          {kind === 'samsung' ? 'Motion Photo' : 'Live Photo'}
        </p>
        <p className="truncate font-mono text-xs text-(--muted)" title={label} translate="no">
          {label}
        </p>
      </div>

      <div className="relative mx-auto min-h-0 w-full flex-1 overflow-hidden rounded-[var(--radius)] border border-(--border) bg-(--stage)">
        {booting && (
          <div className="absolute inset-0 z-20">
            <Skeleton className="h-full w-full rounded-none" label="Preparing player…" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-(--stage-ink)">
              <MotionPhotoIcon size={28} className="mp-pulse" />
              <p className="font-mono text-xs">Preparing…</p>
            </div>
          </div>
        )}

        <LivePhoto
          src={src}
          className="h-full w-full"
          config={{
            trigger: 'click',
            showLiveBadge: false,
            playOnceOnLoad: true,
            muted: true,
            showMuteButton: 'auto',
            theme: { variant: 'dark' },
            onStateChange: (state) => {
              if (state === 'ready' || state === 'playing' || state === 'paused' || state === 'error') {
                setBooting(false)
              }
            },
          }}
        />

        <div
          className="pointer-events-none absolute left-2.5 top-2.5 z-10 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]"
          aria-hidden="true"
        >
          <MotionPhotoIcon size={24} />
        </div>
      </div>

      <p className="shrink-0 text-xs text-(--muted)">Tap the photo to play.</p>
    </section>
  )
}

import { useEffect, useState } from 'react'
import { LivePhoto } from 'motion-photo/react'
import type { MotionPhotoInput, PlayerState } from 'motion-photo'
import { MotionPhotoIcon } from '@/components/MotionPhotoIcon'
import { Skeleton } from '@/components/Skeleton'
import { CodecWarning } from '@/components/CodecWarning'
import { log } from '@/lib/log'

type Props = {
  src: MotionPhotoInput
  label: string
  kind: 'samsung' | 'apple'
  playOnceOnLoad?: boolean
  videoCodec?: string | null
  videoPlayable?: boolean | null
  blockedReason?: string | null
  onPlayerInfo?: (info: { state: PlayerState; hasVideo: boolean | null }) => void
}

export function Player({
  src,
  label,
  kind,
  playOnceOnLoad = true,
  videoCodec,
  videoPlayable,
  blockedReason,
  onPlayerInfo,
}: Props) {
  const [booting, setBooting] = useState(true)
  const blocked = videoPlayable === false

  useEffect(() => {
    setBooting(true)
    log.info('player', `Mount / load ${label}`, {
      kind,
      srcType: describeSrc(src),
      videoCodec,
      videoPlayable,
    })
    const t = window.setTimeout(() => setBooting(false), 80)
    return () => {
      log.debug('player', `Unmount ${label}`)
      window.clearTimeout(t)
    }
  }, [src, label, kind, videoCodec, videoPlayable])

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

      {blocked && (
        <CodecWarning codec={videoCodec} reason={blockedReason} />
      )}

      <div className="relative mx-auto flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden rounded-[var(--radius)] border border-(--border) bg-(--stage)">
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
          className="mp-live max-h-full w-full"
          config={{
            trigger: 'click',
            showLiveBadge: false,
            playOnceOnLoad: playOnceOnLoad && !blocked,
            muted: true,
            showMuteButton: blocked ? false : 'auto',
            theme: { variant: 'dark' },
            onStateChange: (state) => {
              log.info('player', `state → ${state}`, { label })
              if (state === 'ready' || state === 'playing' || state === 'paused' || state === 'error') {
                setBooting(false)
              }
              onPlayerInfo?.({ state, hasVideo: null })
            },
            onPlay: () => log.info('player', 'play', { label }),
            onPause: () => log.info('player', 'pause', { label }),
            onEnded: () => log.info('player', 'ended', { label }),
            onError: (error) => {
              log.error('player', 'error', { label, error: error.message, error })
              setBooting(false)
            },
          }}
        />

        <div
          className="pointer-events-none absolute left-2.5 top-2.5 z-10 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]"
          aria-hidden="true"
        >
          <MotionPhotoIcon size={24} />
        </div>

        {blocked && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 z-10">
            <span className="inline-flex max-w-full items-center rounded-[var(--radius)] bg-black/70 px-2 py-1 font-mono text-[0.65rem] uppercase tracking-wide text-amber-200 backdrop-blur-sm">
              HEVC not supported · still only
            </span>
          </div>
        )}
      </div>

      <p className="shrink-0 text-xs text-(--muted)">
        {blocked
          ? 'Still frame only — embedded motion video cannot play in this browser.'
          : 'Tap the photo to play.'}
      </p>
    </section>
  )
}

function describeSrc(src: MotionPhotoInput): string {
  if (typeof src === 'string') return `url:${src.slice(0, 48)}`
  if (src instanceof File) return `File:${src.name} (${src.size} B)`
  if (src instanceof Blob) return `Blob:${src.size} B`
  if (typeof src === 'object' && src && 'imgSrc' in src) return 'apple:{imgSrc,videoSrc}'
  return typeof src
}

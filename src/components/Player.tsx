import { useEffect, useRef, useState } from 'react'
import { LivePhoto } from 'motion-photo/react'
import type { MotionPhotoInput, PlayerState } from 'motion-photo'
import { Play } from '@phosphor-icons/react'
import { MotionPhotoIcon } from '@/components/MotionPhotoIcon'
import { Skeleton } from '@/components/Skeleton'
import { log } from '@/lib/log'

type Props = {
  src: MotionPhotoInput
  label: string
  kind: 'samsung' | 'apple'
  playOnceOnLoad?: boolean
  videoCodec?: string | null
  videoPlayable?: boolean | null
  onPlayerInfo?: (info: { state: PlayerState; hasVideo: boolean | null }) => void
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const s = Math.floor(seconds)
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r.toString().padStart(2, '0')}`
}

export function Player({
  src,
  label,
  kind,
  videoCodec,
  videoPlayable,
  onPlayerInfo,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [booting, setBooting] = useState(true)
  const [state, setState] = useState<PlayerState>('idle')
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const blocked = videoPlayable === false
  const canPlay = !blocked && videoPlayable !== false
  const isPlaying = state === 'playing'
  const showTapHint = canPlay && (state === 'ready' || state === 'paused' || state === 'idle')

  useEffect(() => {
    setBooting(true)
    setState('idle')
    setCurrentTime(0)
    setDuration(0)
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

  useEffect(() => {
    if (!isPlaying) return
    const root = stageRef.current
    if (!root) return

    const bind = (video: HTMLVideoElement) => {
      const tick = () => {
        setCurrentTime(video.currentTime || 0)
        if (Number.isFinite(video.duration) && video.duration > 0) {
          setDuration(video.duration)
        }
      }
      tick()
      video.addEventListener('timeupdate', tick)
      video.addEventListener('loadedmetadata', tick)
      video.addEventListener('durationchange', tick)
      const id = window.setInterval(tick, 100)
      return () => {
        video.removeEventListener('timeupdate', tick)
        video.removeEventListener('loadedmetadata', tick)
        video.removeEventListener('durationchange', tick)
        window.clearInterval(id)
      }
    }

    const existing = root.querySelector('video')
    if (existing) return bind(existing)

    const observer = new MutationObserver(() => {
      const video = root.querySelector('video')
      if (video) {
        observer.disconnect()
        cleanup = bind(video)
      }
    })
    let cleanup: (() => void) | undefined
    observer.observe(root, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      cleanup?.()
    }
  }, [isPlaying, src])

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

      <div
        ref={stageRef}
        className="mp-stage relative mx-auto flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden border border-(--border) bg-(--stage)"
      >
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
            playOnceOnLoad: false,
            muted: true,
            showMuteButton: blocked ? false : 'auto',
            theme: { variant: 'dark' },
            onStateChange: (next) => {
              log.info('player', `state → ${next}`, { label })
              setState(next)
              if (next === 'ready' || next === 'playing' || next === 'paused' || next === 'error') {
                setBooting(false)
              }
              if (next === 'ready' || next === 'paused') {
                setCurrentTime(0)
              }
              onPlayerInfo?.({ state: next, hasVideo: null })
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
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-20 bg-linear-to-b from-black/75 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-linear-to-t from-black/80 to-transparent"
          aria-hidden="true"
        />

        <div
          className="pointer-events-none absolute left-3 top-3 z-20 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          aria-hidden="true"
        >
          <MotionPhotoIcon size={26} />
        </div>

        {showTapHint && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3">
            <span className="inline-flex items-center rounded-full border border-white/35 bg-black/35 px-3 py-1 text-[0.7rem] font-medium tracking-wide text-white/95 backdrop-blur-[2px]">
              Tap to play motion photo
            </span>
          </div>
        )}

        {isPlaying && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-black/45 px-3 py-1 text-[0.7rem] font-medium tracking-wide text-white/95 backdrop-blur-[2px] tabular-nums"
              aria-live="off"
            >
              <Play size={12} weight="fill" aria-hidden="true" />
              <span>
                {formatClock(currentTime)}
                {duration > 0 ? ` / ${formatClock(duration)}` : ''}
              </span>
            </span>
          </div>
        )}

        {blocked && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3">
            <span className="inline-flex items-center rounded-full border border-amber-200/40 bg-black/45 px-3 py-1 text-[0.7rem] font-medium tracking-wide text-amber-100">
              HEVC not supported · still only
            </span>
          </div>
        )}
      </div>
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

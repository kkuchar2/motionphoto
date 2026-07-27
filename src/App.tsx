import { useEffect, useState } from 'react'
import type { PlayerState } from 'motion-photo'
import { FileInput } from '@/components/FileInput'
import { Player } from '@/components/Player'
import { ThemeToggle } from '@/components/ThemeToggle'
import { ErrorBanner } from '@/components/ErrorBanner'
import { StagePlaceholder } from '@/components/StagePlaceholder'
import { MotionPhotoIcon } from '@/components/MotionPhotoIcon'
import { MetaPanel } from '@/components/MetaPanel'
import { CodecWarning } from '@/components/CodecWarning'
import {
  resolveMotionInput,
  toPlayerSrc,
  type ResolvedSource,
} from '@/lib/resolve'
import { log } from '@/lib/log'

export default function App() {
  const [resolved, setResolved] = useState<ResolvedSource | null>(null)
  const [objectUrls, setObjectUrls] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [playerState, setPlayerState] = useState<PlayerState | null>(null)
  const [hasVideo, setHasVideo] = useState<boolean | null>(null)

  useEffect(() => {
    log.info('app', 'Motionphoto ready — open DevTools console for verbose logs')
  }, [])

  useEffect(() => {
    return () => {
      for (const url of objectUrls) URL.revokeObjectURL(url)
    }
  }, [objectUrls])

  const onFiles = async (files: File[]) => {
    log.info('app', 'onFiles', {
      count: files.length,
      names: files.map((f) => f.name),
    })
    setBusy(true)
    setPlayerState(null)
    setHasVideo(null)
    try {
      for (const url of objectUrls) URL.revokeObjectURL(url)
      // Files are already memory clones from FileInput — do not re-read disk handles.
      const next = await resolveMotionInput(files, { alreadyCloned: true })
      log.info(
        'app',
        `resolve → ${next.kind}`,
        next.kind === 'error' ? next : { label: 'label' in next ? next.label : undefined },
      )
      if (next.kind === 'error') {
        setObjectUrls([])
      } else {
        setObjectUrls(next.objectUrls)
      }
      setResolved(next)
    } catch (err) {
      log.error('app', 'onFiles failed', err)
      setObjectUrls([])
      setResolved({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Could not read the file (browser permission). Try selecting it again.',
      })
    } finally {
      setBusy(false)
    }
  }

  const playable =
    resolved && (resolved.kind === 'samsung' || resolved.kind === 'apple')
      ? resolved
      : null

  return (
    <div className="mx-auto flex h-dvh max-h-dvh max-w-6xl flex-col overflow-hidden lg:flex-row">
      <a
        href="#main"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-(--z-chrome) focus:inline-flex focus:rounded-[var(--radius)] focus:bg-(--primary) focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to main content
      </a>

      <aside className="flex max-h-[42%] shrink-0 flex-col gap-2 overflow-y-auto border-b border-(--border) bg-(--rail) px-3 py-3 sm:px-5 sm:py-4 lg:max-h-none lg:h-full lg:w-[22rem] lg:gap-3 lg:border-b-0 lg:border-r lg:px-5 lg:py-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono text-[0.65rem] uppercase tracking-wider text-(--muted)">
              <MotionPhotoIcon size={12} />
              Local
            </p>
            <h1 className="text-lg font-semibold tracking-[-0.03em] text-(--ink) sm:text-xl">
              Motionphoto
            </h1>
            <p className="mt-0.5 hidden max-w-[34ch] text-xs leading-relaxed text-(--muted) lg:block">
              Play Samsung Motion Photos and Apple Live Photos in the browser.
            </p>
          </div>
          <ThemeToggle />
        </div>

        <FileInput
          onFiles={onFiles}
          disabled={busy}
          hasMedia={Boolean(playable)}
          onReadError={(message) => {
            setResolved({ kind: 'error', message })
          }}
        />

        {resolved?.kind === 'error' && (
          <ErrorBanner message={resolved.message} onDismiss={() => setResolved(null)} />
        )}

        {playable && playable.meta.videoPlayable === false && (
          <CodecWarning
            compact
            codec={playable.meta.videoCodec}
            reason={playable.meta.notes.find((n) => /HEVC|H\.265|playable|decode/i.test(n))}
          />
        )}

        {playable && (
          <MetaPanel
            meta={playable.meta}
            playerState={playerState}
            hasVideo={
              playable.meta.videoPlayable === false
                ? false
                : playable.meta.isMotion
                  ? (hasVideo ?? true)
                  : false
            }
          />
        )}

        <p className="mt-auto hidden text-xs text-(--muted) lg:block">
          DevTools console: <span className="font-mono">[motionphoto]</span>
        </p>
      </aside>

      <main
        id="main"
        className="flex min-h-0 min-w-0 flex-1 flex-col bg-(--bg) px-3 py-3 sm:px-5 sm:py-4 lg:px-8 lg:py-6"
      >
        <div className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-1 flex-col">
          {playable ? (
            <Player
              key={playable.label}
              src={toPlayerSrc(playable)}
              label={playable.label}
              kind={playable.kind}
              playOnceOnLoad={playable.meta.videoPlayable !== false && playable.meta.isMotion}
              videoCodec={playable.meta.videoCodec}
              videoPlayable={playable.meta.videoPlayable}
              onPlayerInfo={({ state }) => {
                setPlayerState(state)
                if (state === 'playing' || state === 'paused') setHasVideo(true)
                if (state === 'error') setHasVideo(false)
              }}
            />
          ) : (
            <StagePlaceholder busy={busy} />
          )}
        </div>
      </main>
    </div>
  )
}

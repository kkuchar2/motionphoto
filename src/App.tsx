import { useEffect, useState } from 'react'
import { FileInput } from '@/components/FileInput'
import { Player } from '@/components/Player'
import { ThemeToggle } from '@/components/ThemeToggle'
import { ErrorBanner } from '@/components/ErrorBanner'
import { StagePlaceholder } from '@/components/StagePlaceholder'
import { MotionPhotoIcon } from '@/components/MotionPhotoIcon'
import {
  resolveMotionInput,
  toPlayerSrc,
  type ResolvedSource,
} from '@/lib/resolve'

export default function App() {
  const [resolved, setResolved] = useState<ResolvedSource | null>(null)
  const [objectUrls, setObjectUrls] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    return () => {
      for (const url of objectUrls) URL.revokeObjectURL(url)
    }
  }, [objectUrls])

  const onFiles = async (files: FileList) => {
    setBusy(true)
    setResolved(null)
    try {
      for (const url of objectUrls) URL.revokeObjectURL(url)
      const next = await resolveMotionInput(files)
      if (next.kind === 'apple') {
        setObjectUrls([next.src.imgSrc, next.src.videoSrc])
      } else {
        setObjectUrls([])
      }
      setResolved(next)
    } catch (err) {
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

      <aside className="flex shrink-0 flex-col gap-3 border-b border-(--border) bg-(--rail) px-3 py-3 sm:px-5 sm:py-4 lg:h-full lg:w-[20rem] lg:gap-4 lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono text-[0.65rem] uppercase tracking-wider text-(--muted)">
              <MotionPhotoIcon size={12} />
              Local
            </p>
            <h1 className="text-lg font-semibold tracking-[-0.03em] text-(--ink) sm:text-xl">
              Motionphoto
            </h1>
            <p className="mt-0.5 hidden max-w-[34ch] text-xs leading-relaxed text-(--muted) sm:block lg:text-sm">
              Play Samsung Motion Photos and Apple Live Photos in the browser.
            </p>
          </div>
          <ThemeToggle />
        </div>

        <FileInput onFiles={onFiles} disabled={busy} hasMedia={Boolean(playable)} />

        {resolved?.kind === 'error' && (
          <ErrorBanner message={resolved.message} onDismiss={() => setResolved(null)} />
        )}

        <p className="mt-auto hidden text-xs text-(--muted) lg:block">
          Powered by{' '}
          <a
            href="https://github.com/wjsoj/motion-photo"
            className="text-(--primary) underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ring)"
            rel="noreferrer"
            target="_blank"
          >
            motion-photo
          </a>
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
            />
          ) : (
            <StagePlaceholder busy={busy} />
          )}
        </div>
      </main>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { FileInput } from '@/components/FileInput'
import { Player } from '@/components/Player'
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
    // Read File bytes immediately in the change handler (crbug.com/1063576).
    setBusy(true)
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
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-10 sm:py-14">
      <header className="mb-8">
        <p className="font-mono text-[0.65rem] uppercase tracking-wider text-(--muted)">Local</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-(--ink)">Motionphoto</h1>
        <p className="mt-2 max-w-[36ch] text-sm leading-relaxed text-(--muted)">
          Play Samsung Motion Photos and Apple Live Photos in the browser. Nothing is uploaded.
        </p>
      </header>

      <main className="flex flex-1 flex-col gap-6">
        <FileInput onFiles={onFiles} disabled={busy} />

        {busy && (
          <p className="font-mono text-xs text-(--muted)" aria-live="polite">
            Reading file…
          </p>
        )}

        {resolved?.kind === 'error' && (
          <p
            className="rounded-[var(--radius)] border border-(--danger)/30 bg-(--danger)/8 px-3 py-2 text-sm text-(--danger)"
            role="alert"
          >
            {resolved.message}
          </p>
        )}

        {playable && (
          <section className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-mono text-[0.65rem] uppercase tracking-wider text-(--muted)">
                {playable.kind === 'samsung' ? 'Motion Photo' : 'Live Photo'}
              </p>
              <p className="truncate font-mono text-xs text-(--muted)" title={playable.label}>
                {playable.label}
              </p>
            </div>
            <Player key={playable.label} src={toPlayerSrc(playable)} />
            <p className="text-xs text-(--muted)">Tap or click the photo to play.</p>
          </section>
        )}
      </main>
    </div>
  )
}

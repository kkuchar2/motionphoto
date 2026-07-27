import { useCallback, useId, useRef, useState } from 'react'
import { FileArrowUp, SpinnerGap } from '@phosphor-icons/react'
import { MOTION_PHOTO_ACCEPT, snapshotFiles } from '@/lib/files'
import { MotionPhotoIcon } from '@/components/MotionPhotoIcon'
import { log } from '@/lib/log'

type Props = {
  /** Receives in-memory File clones (safe after input clear / React updates). */
  onFiles: (files: File[]) => void | Promise<void>
  onReadError?: (message: string) => void
  disabled?: boolean
  hasMedia?: boolean
}

function readErrorMessage(err: unknown): string {
  if (err instanceof DOMException && err.name === 'NotReadableError') {
    return 'Could not read the file (browser revoked access). Try selecting it again.'
  }
  if (err instanceof Error && err.message) return err.message
  return 'Could not read the file. Try selecting it again.'
}

/**
 * Compact drop zone + file input.
 * Chromium revokes File handles if the input is disabled/cleared (or React
 * re-renders) before arrayBuffer() finishes — start the clone in the same
 * turn as change/drop, and never disable the <input> until the clone is done.
 * @see https://crbug.com/1063576
 */
export function FileInput({ onFiles, onReadError, disabled, hasMedia }: Props) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [reading, setReading] = useState(false)

  const takeFiles = useCallback(
    async (list: FileList | File[] | null, source: string, input?: HTMLInputElement | null) => {
      if (!list || list.length === 0 || disabled || reading) {
        return
      }

      const originals = Array.from(list)
      log.info('input', source, {
        count: originals.length,
        names: originals.map((f) => f.name),
      })

      // Start byte copies in this synchronous turn — before any setState.
      // setReading / disabled on <input> mid-read → NotReadableError in Chromium.
      const clonePromise = snapshotFiles(originals)

      setReading(true)
      try {
        const clones = await clonePromise
        if (input) input.value = ''
        await onFiles(clones)
      } catch (err) {
        if (input) input.value = ''
        log.error('input', `${source} failed`, err)
        onReadError?.(readErrorMessage(err))
      } finally {
        setReading(false)
      }
    },
    [disabled, onFiles, onReadError, reading],
  )

  const busy = disabled || reading

  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="button"
        tabIndex={busy ? -1 : 0}
        aria-controls={id}
        aria-disabled={busy || undefined}
        aria-busy={reading || undefined}
        aria-label="Choose Motion Photo or Live Photo files"
        className={[
          'group relative flex cursor-pointer items-center gap-3 rounded-[var(--radius)] border border-dashed px-3 py-2.5 text-left transition-[border-color,background-color,transform] duration-150 sm:py-3',
          'lg:min-h-[7.5rem] lg:flex-col lg:items-center lg:justify-center lg:gap-2.5 lg:px-4 lg:py-5 lg:text-center',
          dragOver
            ? 'border-(--primary) bg-(--primary-soft)'
            : 'border-(--border) bg-(--surface) hover:border-(--primary)/50 hover:bg-(--hover)',
          busy ? 'pointer-events-none opacity-55' : '',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ring)',
          'active:scale-[0.995]',
        ].join(' ')}
        onClick={() => {
          if (busy) return
          inputRef.current?.click()
        }}
        onKeyDown={(e) => {
          if (busy) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          if (e.currentTarget.contains(e.relatedTarget as Node)) return
          setDragOver(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          void takeFiles(e.dataTransfer.files, 'drop')
        }}
      >
        {busy ? (
          <SpinnerGap
            size={22}
            className="mp-pulse shrink-0 text-(--primary)"
            aria-hidden="true"
          />
        ) : (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] bg-(--primary-soft) text-(--primary) lg:size-11">
            {hasMedia ? (
              <FileArrowUp size={18} weight="bold" aria-hidden="true" />
            ) : (
              <MotionPhotoIcon size={20} />
            )}
          </span>
        )}

        <div className="min-w-0 max-w-[36ch]">
          <p className="text-sm font-medium text-(--ink)">
            {busy
              ? 'Reading file…'
              : hasMedia
                ? 'Replace file'
                : 'Drop a Motion Photo here'}
          </p>
          <p className="mt-0.5 text-xs leading-snug text-(--muted)">
            {busy
              ? 'Copying into memory…'
              : 'Samsung .jpg · Apple still + .mov'}
          </p>
        </div>

        {/*
          Do not set disabled while `reading`: Chromium revokes in-flight
          File.arrayBuffer() when the input becomes disabled.
          Gate opens via the drop-zone pointer-events / click guard instead.
        */}
        <input
          ref={inputRef}
          id={id}
          type="file"
          name="motion-photo"
          accept={MOTION_PHOTO_ACCEPT}
          multiple
          disabled={disabled}
          className="sr-only"
          autoComplete="off"
          onChange={(e) => {
            const input = e.currentTarget
            void takeFiles(input.files, 'file-input', input)
          }}
        />
      </div>

      <p className="hidden text-xs text-(--muted) sm:block">
        Files stay on this device. Nothing is uploaded.
      </p>
    </div>
  )
}

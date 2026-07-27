import { useCallback, useEffect, useId, useRef, useState } from 'react'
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

type OpenFilePickerWindow = Window & {
  showOpenFilePicker?: (options?: {
    multiple?: boolean
    types?: Array<{
      description?: string
      accept: Record<string, string[]>
    }>
  }) => Promise<Array<{ getFile: () => Promise<File> }>>
}

function readErrorMessage(err: unknown): string {
  if (err instanceof DOMException && err.name === 'NotReadableError') {
    return 'Could not read the file (browser revoked access). Try drag-and-drop instead of the file picker.'
  }
  if (err instanceof Error && err.message) return err.message
  return 'Could not read the file. Try selecting it again.'
}

async function pickWithFileSystemAccess(): Promise<File[] | null> {
  const w = window as OpenFilePickerWindow
  if (typeof w.showOpenFilePicker !== 'function') return null

  const handles = await w.showOpenFilePicker({
    multiple: true,
    types: [
      {
        description: 'Motion Photo / Live Photo',
        accept: {
          'image/jpeg': ['.jpg', '.jpeg'],
          'image/heic': ['.heic', '.heif'],
          'image/*': ['.jpg', '.jpeg', '.heic', '.heif', '.png', '.webp'],
          'video/quicktime': ['.mov'],
          'video/mp4': ['.mp4', '.m4v'],
        },
      },
    ],
  })
  return Promise.all(handles.map((h) => h.getFile()))
}

/**
 * Compact drop zone + file input.
 *
 * Chromium often revokes `<input type="file">` handles if anything re-renders
 * before `arrayBuffer()` finishes (https://crbug.com/1063576). Mitigations:
 * - Prefer `showOpenFilePicker` (durable handles) when available
 * - Start cloning in the same turn as change/drop with **no** setState until done
 * - Keep `<input>` outside busy chrome; never disable it mid-read
 */
export function FileInput({ onFiles, onReadError, disabled, hasMedia }: Props) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const onFilesRef = useRef(onFiles)
  const onReadErrorRef = useRef(onReadError)
  const disabledRef = useRef(disabled)
  const readingLock = useRef(false)
  const [dragOver, setDragOver] = useState(false)
  const [reading, setReading] = useState(false)

  useEffect(() => {
    onFilesRef.current = onFiles
  }, [onFiles])
  useEffect(() => {
    onReadErrorRef.current = onReadError
  }, [onReadError])
  useEffect(() => {
    disabledRef.current = disabled
  }, [disabled])

  const takeFiles = useCallback(async (list: FileList | File[] | null, source: string) => {
    if (!list || list.length === 0 || disabledRef.current || readingLock.current) {
      return
    }

    const input = inputRef.current
    const originals = Array.from(list)
    log.info('input', source, {
      count: originals.length,
      names: originals.map((f) => f.name),
    })

    readingLock.current = true
    // IMPORTANT: no setState here — React re-render mid-read → NotReadableError.
    const clonePromise = snapshotFiles(originals)

    try {
      const clones = await clonePromise
      if (input) input.value = ''
      setReading(true)
      try {
        await onFilesRef.current(clones)
      } finally {
        setReading(false)
      }
    } catch (err) {
      if (input) input.value = ''
      log.error('input', `${source} failed`, err)
      onReadErrorRef.current?.(readErrorMessage(err))
    } finally {
      readingLock.current = false
    }
  }, [])

  const openPicker = useCallback(async () => {
    if (disabledRef.current || readingLock.current) return

    try {
      const picked = await pickWithFileSystemAccess()
      if (picked) {
        await takeFiles(picked, 'file-picker')
        return
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      log.warn('input', 'showOpenFilePicker unavailable/failed — using <input>', err)
    }

    inputRef.current?.click()
  }, [takeFiles])

  const busy = Boolean(disabled) || reading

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
          void openPicker()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            void openPicker()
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
      </div>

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
          void takeFiles(e.currentTarget.files, 'file-input')
        }}
      />

      <p className="hidden text-xs text-(--muted) sm:block">
        Files stay on this device. Nothing is uploaded.
      </p>
    </div>
  )
}

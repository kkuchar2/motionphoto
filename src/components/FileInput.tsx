import { useCallback, useId, useRef, useState } from 'react'
import { FileArrowUp, SpinnerGap } from '@phosphor-icons/react'
import { MOTION_PHOTO_ACCEPT } from '@/lib/files'
import { MotionPhotoIcon } from '@/components/MotionPhotoIcon'
import { log } from '@/lib/log'

type Props = {
  onFiles: (files: FileList) => void | Promise<void>
  disabled?: boolean
  hasMedia?: boolean
}

/** Compact drop zone + file input; `accept` is required for Motion / Live Photo filters. */
export function FileInput({ onFiles, disabled, hasMedia }: Props) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const takeFiles = useCallback(
    (list: FileList | null, source: string) => {
      if (!list || list.length === 0 || disabled) return
      log.info('input', source, {
        count: list.length,
        names: Array.from(list).map((f) => f.name),
      })
      void onFiles(list)
    },
    [disabled, onFiles],
  )

  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-controls={id}
        aria-disabled={disabled || undefined}
        aria-label="Choose Motion Photo or Live Photo files"
        className={[
          'group relative flex cursor-pointer items-center gap-3 rounded-[var(--radius)] border border-dashed px-3 py-2.5 text-left transition-[border-color,background-color,transform] duration-150 sm:py-3',
          'lg:min-h-[7.5rem] lg:flex-col lg:items-center lg:justify-center lg:gap-2.5 lg:px-4 lg:py-5 lg:text-center',
          dragOver
            ? 'border-(--primary) bg-(--primary-soft)'
            : 'border-(--border) bg-(--surface) hover:border-(--primary)/50 hover:bg-(--hover)',
          disabled ? 'pointer-events-none opacity-55' : '',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ring)',
          'active:scale-[0.995]',
        ].join(' ')}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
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
          takeFiles(e.dataTransfer.files, 'drop')
        }}
      >
        {disabled ? (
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
            {disabled
              ? 'Reading file…'
              : hasMedia
                ? 'Replace file'
                : 'Drop a Motion Photo here'}
          </p>
          <p className="mt-0.5 text-xs leading-snug text-(--muted)">
            {disabled
              ? 'Copying into memory…'
              : 'Samsung .jpg · Apple still + .mov'}
          </p>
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
            takeFiles(e.target.files, 'file-input')
            e.target.value = ''
          }}
        />
      </div>

      <p className="hidden text-xs text-(--muted) sm:block">
        Files stay on this device. Nothing is uploaded.
      </p>
    </div>
  )
}

import { useId, useRef } from 'react'
import { MOTION_PHOTO_ACCEPT } from '@/lib/files'

type Props = {
  onFiles: (files: FileList) => void | Promise<void>
  disabled?: boolean
}

/** Single file control; `accept` is required for Motion / Live Photo filters. */
export function FileInput({ onFiles, disabled }: Props) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-mono text-[0.65rem] uppercase tracking-wider text-(--muted)">
        File
      </label>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={MOTION_PHOTO_ACCEPT}
        multiple
        disabled={disabled}
        className="block w-full cursor-pointer rounded-[var(--radius)] border border-(--border) bg-(--surface) px-3 py-2.5 text-sm text-(--ink) file:mr-3 file:cursor-pointer file:rounded-[var(--radius)] file:border-0 file:bg-(--accent-soft) file:px-3 file:py-1.5 file:font-medium file:text-(--accent) hover:border-(--accent)/40 disabled:cursor-not-allowed disabled:opacity-50"
        onChange={(e) => {
          const files = e.target.files
          if (files && files.length > 0) void onFiles(files)
        }}
      />
      <p className="text-xs leading-relaxed text-(--muted)">
        Samsung / Google: one Motion Photo <span className="font-mono">.jpg</span>. Apple: still +{' '}
        <span className="font-mono">.mov</span> (multi-select).
      </p>
    </div>
  )
}

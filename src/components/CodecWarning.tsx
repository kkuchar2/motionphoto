import { WarningCircle } from '@phosphor-icons/react'

type Props = {
  codec?: string | null
  reason?: string | null
  compact?: boolean
}

/** Visible notice when Motion Photo video cannot play (e.g. HEVC on Linux Chrome). */
export function CodecWarning({ codec, reason, compact }: Props) {
  const codecLabel = codec === 'hevc' ? 'HEVC (H.265)' : codec || 'unsupported'
  const detail =
    reason?.trim() ||
    (codec === 'hevc'
      ? 'This desktop browser cannot decode HEVC. The still frame is shown; motion will not play. Try Safari, or Chrome/Edge on a device with HEVC support.'
      : 'This browser cannot play the embedded motion video. Showing the still frame only.')

  return (
    <div
      className={[
        'mp-fade-in flex items-start gap-2.5 rounded-[var(--radius)] border border-(--warning)/45 bg-(--warning-bg) px-3 py-2.5 text-(--warning-ink)',
        compact ? 'text-xs' : 'text-sm',
      ].join(' ')}
      role="status"
      aria-live="polite"
    >
      <WarningCircle
        size={compact ? 16 : 18}
        weight="fill"
        className="mt-0.5 shrink-0 text-(--warning)"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="font-semibold tracking-tight">
          Motion video not supported · {codecLabel}
        </p>
        <p className="mt-0.5 leading-relaxed opacity-90">{detail}</p>
      </div>
    </div>
  )
}

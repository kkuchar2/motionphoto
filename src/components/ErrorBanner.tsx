import { WarningCircle } from '@phosphor-icons/react'

type Props = {
  message: string
  onDismiss?: () => void
}

export function ErrorBanner({ message, onDismiss }: Props) {
  return (
    <div
      className="mp-fade-in flex items-start gap-3 rounded-[var(--radius)] border border-(--danger)/35 bg-(--danger-bg) px-3 py-3 text-sm text-(--danger)"
      role="alert"
    >
      <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">Couldn’t open that file</p>
        <p className="mt-0.5 text-(--ink)/80 break-words">{message}</p>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="mt-2 text-xs font-medium text-(--danger) underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ring)"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  )
}

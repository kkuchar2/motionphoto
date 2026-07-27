import { MoonStars, Sun } from '@phosphor-icons/react'
import { useTheme } from '@/hooks/useTheme'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${next} mode`}
      className="inline-flex size-9 items-center justify-center rounded-[var(--radius)] border border-(--border) bg-(--surface-raised) text-(--ink) transition-[background-color,transform,border-color] duration-150 hover:bg-(--hover) active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ring)"
    >
      {theme === 'dark' ? (
        <Sun size={16} weight="regular" aria-hidden="true" />
      ) : (
        <MoonStars size={16} weight="regular" aria-hidden="true" />
      )}
    </button>
  )
}

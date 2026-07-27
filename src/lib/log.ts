type Level = 'debug' | 'info' | 'warn' | 'error'

const PREFIX = '[motionphoto]'

function stamp(): string {
  return new Date().toISOString().slice(11, 23)
}

function write(level: Level, scope: string, message: string, data?: unknown) {
  const label = `${PREFIX} ${stamp()} ${scope}`
  const args = data === undefined ? [label, message] : [label, message, data]
  switch (level) {
    case 'debug':
      console.debug(...args)
      break
    case 'info':
      console.info(...args)
      break
    case 'warn':
      console.warn(...args)
      break
    case 'error':
      console.error(...args)
      break
  }
}

/** Structured console logger for the Motionphoto app. */
export const log = {
  debug: (scope: string, message: string, data?: unknown) => write('debug', scope, message, data),
  info: (scope: string, message: string, data?: unknown) => write('info', scope, message, data),
  warn: (scope: string, message: string, data?: unknown) => write('warn', scope, message, data),
  error: (scope: string, message: string, data?: unknown) => write('error', scope, message, data),
  group(scope: string, title: string, fn: () => void) {
    console.groupCollapsed(`${PREFIX} ${stamp()} ${scope} · ${title}`)
    try {
      fn()
    } finally {
      console.groupEnd()
    }
  },
}

export function formatBytes(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

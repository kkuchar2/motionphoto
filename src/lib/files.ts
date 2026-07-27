import { formatBytes, log } from '@/lib/log'

/** Accept list for Samsung Motion Photos + Apple Live Photo pairs. */
export const MOTION_PHOTO_ACCEPT =
  'image/jpeg,image/jpg,image/heic,image/heif,image/*,video/quicktime,video/mp4,.jpg,.jpeg,.heic,.heif,.mov,.mp4'

const IMAGE_EXT = /\.(jpe?g|heic|heif|png|webp)$/i
const VIDEO_EXT = /\.(mov|mp4|m4v)$/i

export function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true
  return IMAGE_EXT.test(file.name)
}

export function isVideoFile(file: File): boolean {
  if (file.type.startsWith('video/')) return true
  return VIDEO_EXT.test(file.name)
}

export function stem(name: string): string {
  return name.replace(/\.[^.]+$/, '').toLowerCase()
}

function readWithFileReader(blob: Blob): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) resolve(reader.result)
      else reject(new Error('FileReader did not return ArrayBuffer'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'))
    reader.readAsArrayBuffer(blob)
  })
}

/**
 * Read file bytes into an ArrayBuffer while the picker handle is still valid.
 * Prefer starting this in the same synchronous turn as `change`/`drop`, and
 * do not update React state (or disable/clear the input) until it resolves.
 * @see https://crbug.com/1063576
 */
export async function readFileBytes(file: Blob): Promise<ArrayBuffer> {
  try {
    return await file.arrayBuffer()
  } catch (first) {
    log.warn('snapshot', 'arrayBuffer() failed — trying FileReader', first)
    try {
      return await readWithFileReader(file)
    } catch (second) {
      log.warn('snapshot', 'FileReader failed — trying object URL fetch', second)
      const url = URL.createObjectURL(file)
      try {
        const res = await fetch(url)
        if (!res.ok) throw new Error(`fetch ${res.status}`)
        return await res.arrayBuffer()
      } finally {
        URL.revokeObjectURL(url)
      }
    }
  }
}

/**
 * Chromium can revoke File permission if React re-renders / the input is
 * disabled or cleared before the read finishes. Call from change/drop with
 * **no setState** until this promise settles.
 */
export async function snapshotFile(file: File): Promise<File> {
  const t0 = performance.now()
  log.debug('snapshot', `arrayBuffer() ${file.name}`, { size: file.size })
  try {
    const buffer = await readFileBytes(file)
    const clone = new File([buffer], file.name, {
      type: file.type,
      lastModified: file.lastModified,
    })
    log.debug('snapshot', `Cloned ${file.name} in ${Math.round(performance.now() - t0)}ms`, {
      bytes: buffer.byteLength,
    })
    return clone
  } catch (err) {
    log.error('snapshot', `Failed to read ${file.name}`, err)
    throw err
  }
}

export async function snapshotFiles(files: FileList | File[]): Promise<File[]> {
  const list = Array.from(files)
  log.info('snapshot', `Cloning ${list.length} file(s) into memory`)
  // Kick off every read before awaiting — same tick as the event handler.
  const pending = list.map((f) => snapshotFile(f))
  return Promise.all(pending)
}

export { formatBytes }

import { formatBytes, log } from '@/lib/log'

/**
 * Chromium can revoke File permission after the input value is cleared or the
 * picker closes (https://crbug.com/1063576). Call this in the change/drop
 * handler *before* clearing `<input value>` or any React setState that remounts.
 */
export async function snapshotFile(file: File): Promise<File> {
  const t0 = performance.now()
  log.debug('snapshot', `arrayBuffer() ${file.name}`, { size: file.size })
  try {
    const buffer = await file.arrayBuffer()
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
  // Start all reads in the same turn — don't await anything else first.
  return Promise.all(list.map((f) => snapshotFile(f)))
}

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

export { formatBytes }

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

/**
 * Chromium can revoke File permission after the input changes / React remounts
 * (https://crbug.com/1063576). Read bytes immediately while the handle is
 * still valid, then rebuild an in-memory File (tus-js-client workaround).
 */
export async function snapshotFile(file: File): Promise<File> {
  const buffer = await file.arrayBuffer()
  return new File([buffer], file.name, {
    type: file.type,
    lastModified: file.lastModified,
  })
}

export async function snapshotFiles(files: FileList | File[]): Promise<File[]> {
  return Promise.all(Array.from(files, snapshotFile))
}

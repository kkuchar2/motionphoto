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

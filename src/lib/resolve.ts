import type { MotionPhotoInput } from 'motion-photo'
import { isImageFile, isVideoFile, snapshotFiles, stem } from './files'

export type ResolvedSource =
  | { kind: 'samsung'; src: File; label: string }
  | { kind: 'apple'; src: { imgSrc: string; videoSrc: string }; label: string }
  | { kind: 'error'; message: string }

/**
 * Samsung / Google: one JPEG with embedded MP4.
 * Apple Live Photo: still + paired .MOV (same base name preferred).
 *
 * Snapshots File handles into memory first (Chromium File permission bug).
 */
export async function resolveMotionInput(files: FileList | File[]): Promise<ResolvedSource> {
  const list = await snapshotFiles(files)
  if (list.length === 0) {
    return { kind: 'error', message: 'Choose a Motion Photo or Live Photo pair.' }
  }

  const images = list.filter(isImageFile)
  const videos = list.filter(isVideoFile)

  if (list.length === 1 && images.length === 1) {
    return {
      kind: 'samsung',
      src: images[0],
      label: images[0].name,
    }
  }

  if (images.length >= 1 && videos.length >= 1) {
    const video = pickPaired(images[0], videos) ?? videos[0]
    const image = pickPaired(video, images) ?? images[0]
    return {
      kind: 'apple',
      src: {
        imgSrc: URL.createObjectURL(image),
        videoSrc: URL.createObjectURL(video),
      },
      label: `${image.name} + ${video.name}`,
    }
  }

  if (videos.length && !images.length) {
    return {
      kind: 'error',
      message: 'Apple Live Photos need the still image and the .MOV together.',
    }
  }

  return {
    kind: 'error',
    message: 'Unsupported selection. Use a Samsung .jpg Motion Photo, or an Apple still + .MOV.',
  }
}

function pickPaired(anchor: File, candidates: File[]): File | undefined {
  const key = stem(anchor.name)
  return candidates.find((f) => stem(f.name) === key)
}

export function toPlayerSrc(resolved: Extract<ResolvedSource, { kind: 'samsung' | 'apple' }>): MotionPhotoInput {
  return resolved.src
}

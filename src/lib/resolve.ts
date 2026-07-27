import type { MotionPhotoInput } from 'motion-photo'
import { isImageFile, isVideoFile, snapshotFiles, stem } from './files'
import { emptyAppleMeta, inspectMotionFile, type MotionMeta } from './inspect'
import { log } from './log'
import { splitMotionFile } from './split'

export type ResolvedSource =
  | {
      kind: 'samsung'
      src: MotionPhotoInput
      label: string
      meta: MotionMeta
      objectUrls: string[]
    }
  | {
      kind: 'apple'
      src: { imgSrc: string; videoSrc: string }
      label: string
      meta: MotionMeta
      objectUrls: string[]
    }
  | { kind: 'error'; message: string }

/**
 * Samsung / Google: one JPEG with embedded MP4.
 * Apple Live Photo: still + paired .MOV (same base name preferred).
 *
 * Expects durable in-memory File clones (snapshot before clearing <input>).
 * Pre-splits Motion Photos so we can detect HEVC and avoid black playback.
 */
export async function resolveMotionInput(
  files: FileList | File[],
  opts: { alreadyCloned?: boolean } = {},
): Promise<ResolvedSource> {
  const incoming = Array.from(files)
  log.info('resolve', `Incoming selection (${incoming.length})`, {
    names: incoming.map((f) => ({
      name: f.name,
      type: f.type,
      size: f.size,
    })),
    alreadyCloned: Boolean(opts.alreadyCloned),
  })

  const t0 = performance.now()
  const list = opts.alreadyCloned ? incoming : await snapshotFiles(incoming)
  log.info('resolve', `Files ready in ${Math.round(performance.now() - t0)}ms`, {
    count: list.length,
    snapshotted: !opts.alreadyCloned,
  })

  if (list.length === 0) {
    log.warn('resolve', 'Empty selection')
    return { kind: 'error', message: 'Choose a Motion Photo or Live Photo pair.' }
  }

  const images = list.filter(isImageFile)
  const videos = list.filter(isVideoFile)
  log.debug('resolve', 'Classified files', {
    images: images.map((f) => f.name),
    videos: videos.map((f) => f.name),
  })

  if (list.length === 1 && images.length === 1) {
    const file = images[0]
    const meta = await inspectMotionFile(file)

    if (!meta.isMotion || meta.splitIndex == null) {
      log.warn('resolve', 'Single image has no embedded motion video — loading as still', {
        hasGainMap: meta.hasGainMap,
        semantics: meta.itemSemantics,
      })
      return { kind: 'samsung', src: file, label: file.name, meta, objectUrls: [] }
    }

    const split = await splitMotionFile(file, meta.splitIndex)
    meta.videoCodec = split.codec
    meta.videoPlayable = split.playable
    if (split.reason) meta.notes.push(split.reason)

    const objectUrls = [split.imgSrc, ...(split.videoSrc ? [split.videoSrc] : [])]

    // If HEVC isn't decodable, feed still-only URL so <video> never covers the frame in black.
    if (!split.playable || !split.videoSrc) {
      log.warn('resolve', 'Motion detected but video not playable here — still only', {
        codec: split.codec,
        reason: split.reason,
      })
      if (split.videoSrc) URL.revokeObjectURL(split.videoSrc)
      return {
        kind: 'samsung',
        src: split.imgSrc,
        label: file.name,
        meta,
        objectUrls: [split.imgSrc],
      }
    }

    log.info('resolve', `Samsung / Google Motion Photo ready: ${file.name}`, {
      method: meta.method,
      videoBytes: meta.videoBytes,
      codec: split.codec,
      playable: split.playable,
    })

    return {
      kind: 'samsung',
      src: { imgSrc: split.imgSrc, videoSrc: split.videoSrc },
      label: file.name,
      meta,
      objectUrls,
    }
  }

  if (images.length >= 1 && videos.length >= 1) {
    const video = pickPaired(images[0], videos) ?? videos[0]
    const image = pickPaired(video, images) ?? images[0]
    const paired = stem(image.name) === stem(video.name)
    log.info('resolve', 'Apple Live Photo pair', {
      image: image.name,
      video: video.name,
      namePaired: paired,
    })
    const meta = emptyAppleMeta(`${image.name} + ${video.name}`, image, video)
    if (!paired) meta.notes.push('Base names differ; paired by order, not filename stem')
    const imgSrc = URL.createObjectURL(image)
    const videoSrc = URL.createObjectURL(video)
    return {
      kind: 'apple',
      src: { imgSrc, videoSrc },
      label: `${image.name} + ${video.name}`,
      meta,
      objectUrls: [imgSrc, videoSrc],
    }
  }

  if (videos.length && !images.length) {
    log.warn('resolve', 'Video only — need still')
    return {
      kind: 'error',
      message: 'Apple Live Photos need the still image and the .MOV together.',
    }
  }

  log.warn('resolve', 'Unsupported selection', {
    images: images.length,
    videos: videos.length,
  })
  return {
    kind: 'error',
    message: 'Unsupported selection. Use a Samsung .jpg Motion Photo, or an Apple still + .MOV.',
  }
}

function pickPaired(anchor: File, candidates: File[]): File | undefined {
  const key = stem(anchor.name)
  return candidates.find((f) => stem(f.name) === key)
}

export function toPlayerSrc(
  resolved: Extract<ResolvedSource, { kind: 'samsung' | 'apple' }>,
): MotionPhotoInput {
  return resolved.src
}

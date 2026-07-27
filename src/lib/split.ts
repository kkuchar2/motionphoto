import { log } from './log'

export type VideoCodecKind = 'hevc' | 'avc' | 'av1' | 'vp9' | 'unknown'

/** Scan MP4 bytes for common sample-entry FourCCs. */
export function detectMp4VideoCodec(bytes: Uint8Array): VideoCodecKind {
  const tags: Array<[VideoCodecKind, string]> = [
    ['hevc', 'hvc1'],
    ['hevc', 'hev1'],
    ['avc', 'avc1'],
    ['avc', 'avc3'],
    ['av1', 'av01'],
    ['vp9', 'vp09'],
  ]
  for (const [kind, tag] of tags) {
    if (indexOfAscii(bytes, tag) >= 0) return kind
  }
  return 'unknown'
}

function indexOfAscii(haystack: Uint8Array, ascii: string): number {
  const needle = new TextEncoder().encode(ascii)
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer
    }
    return i
  }
  return -1
}

/** Browser canPlayType probe for HEVC in MP4. */
export function browserCanPlayHevc(): boolean {
  if (typeof document === 'undefined') return false
  const v = document.createElement('video')
  const probes = [
    'video/mp4; codecs="hvc1.1.6.L93.B0"',
    'video/mp4; codecs="hev1.1.6.L93.B0"',
    'video/mp4; codecs="hvc1"',
    'video/mp4; codecs="hev1"',
  ]
  return probes.some((c) => {
    const r = v.canPlayType(c)
    return r === 'probably' || r === 'maybe'
  })
}

export function browserCanPlayAvc(): boolean {
  if (typeof document === 'undefined') return false
  const v = document.createElement('video')
  const r = v.canPlayType('video/mp4; codecs="avc1.42E01E"')
  return r === 'probably' || r === 'maybe'
}

export type SplitMotion = {
  imgSrc: string
  videoSrc: string | null
  codec: VideoCodecKind
  playable: boolean
  reason: string | null
}

/**
 * Split a Motion Photo File at `splitIndex` into still + video blob URLs.
 * Marks HEVC as unplayable when the browser cannot decode it (common on Linux Chrome).
 */
export function splitMotionFile(file: File, splitIndex: number): Promise<SplitMotion> {
  return file.arrayBuffer().then((buf) => {
    const bytes = new Uint8Array(buf)
    if (splitIndex <= 0 || splitIndex >= bytes.length) {
      log.error('split', 'Invalid splitIndex', { splitIndex, size: bytes.length })
      return {
        imgSrc: URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })),
        videoSrc: null,
        codec: 'unknown' as const,
        playable: false,
        reason: 'Could not locate embedded video split point.',
      }
    }

    const imageBlob = new Blob([bytes.subarray(0, splitIndex)], { type: 'image/jpeg' })
    const videoBytes = bytes.subarray(splitIndex)
    const videoBlob = new Blob([videoBytes], { type: 'video/mp4' })
    const codec = detectMp4VideoCodec(videoBytes)
    const imgSrc = URL.createObjectURL(imageBlob)
    const videoSrc = URL.createObjectURL(videoBlob)

    let playable = true
    let reason: string | null = null

    if (codec === 'hevc' && !browserCanPlayHevc()) {
      playable = false
      reason =
        'Embedded video is HEVC (H.265). This desktop browser cannot decode it, so playback shows black. The still frame above is correct. Try Safari, or Chrome/Edge on a device with HEVC support.'
      log.warn('split', 'HEVC not playable in this browser', {
        codec,
        canPlayHevc: false,
        videoBytes: videoBytes.length,
      })
    } else if (codec === 'avc' && !browserCanPlayAvc()) {
      playable = false
      reason = 'Embedded AVC/H.264 video is not playable in this browser.'
    } else {
      log.info('split', 'Video looks playable', { codec, videoBytes: videoBytes.length })
    }

    return { imgSrc, videoSrc, codec, playable, reason }
  })
}

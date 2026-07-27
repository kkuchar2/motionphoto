import { formatBytes, log } from './log'

export type MotionMeta = {
  fileName: string
  mime: string
  fileBytes: number
  lastModified: string | null
  isMotion: boolean
  method: string
  videoBytes: number | null
  imageBytes: number | null
  splitIndex: number | null
  ftypOffset: number | null
  microVideoOffset: number | null
  itemLengths: number[]
  itemSemantics: string[]
  itemMimes: string[]
  hasGainMap: boolean
  motionPhotoFlag: boolean
  presentationTimestampUs: number | null
  xmpFound: boolean
  xmpSnippet: string | null
  videoCodec: string | null
  videoPlayable: boolean | null
  notes: string[]
}

const XMP_SIGNATURE = 'http://ns.adobe.com/xap/1.0/'
const MIN_VIDEO = 50_000
const TEXT_DECODER = new TextDecoder('utf-8', { fatal: false })

function findIndex(haystack: Uint8Array, needle: Uint8Array, from = 0): number {
  outer: for (let i = from; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer
    }
    return i
  }
  return -1
}

function findAscii(data: Uint8Array, ascii: string, from = 0, limit = data.length): number {
  const needle = new TextEncoder().encode(ascii)
  const end = Math.min(limit, data.length)
  outer: for (let i = from; i <= end - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (data[i + j] !== needle[j]) continue outer
    }
    return i
  }
  return -1
}

function xmpWindow(data: Uint8Array): { start: number; text: string } | null {
  const sig = new TextEncoder().encode(XMP_SIGNATURE)
  let start = findIndex(data.subarray(0, Math.min(data.length, 256 * 1024)), sig)
  if (start < 0) {
    for (const marker of ['<x:xmpmeta', '<?xpacket', 'MotionPhoto', 'MicroVideo']) {
      start = findAscii(data, marker, 0, 256 * 1024)
      if (start >= 0) break
    }
  }
  if (start < 0) return null
  const slice = data.subarray(start, Math.min(start + 128 * 1024, data.length))
  return { start, text: TEXT_DECODER.decode(slice) }
}

function findFtyp(data: Uint8Array): number {
  const needle = new TextEncoder().encode('ftyp')
  let start = 0
  while (true) {
    const i = findIndex(data, needle, start)
    if (i < 0) return -1
    const box = i - 4
    if (box >= 0) {
      // Prefer ftyp shortly after JPEG EOI (FF D9)
      for (let k = box - 1; k >= Math.max(0, box - 64); k--) {
        if (data[k] === 0xd9 && k > 0 && data[k - 1] === 0xff) {
          return box
        }
      }
      if (box > 64 * 1024) return box
    }
    start = i + 1
  }
}

function matchInt(text: string, re: RegExp): number | null {
  const m = text.match(re)
  if (!m?.[1]) return null
  const n = Number.parseInt(m[1], 10)
  return Number.isFinite(n) ? n : null
}

function matchAllInts(text: string, re: RegExp): number[] {
  const out: number[] = []
  for (const m of text.matchAll(re)) {
    const n = Number.parseInt(m[1], 10)
    if (Number.isFinite(n)) out.push(n)
  }
  return out
}

/**
 * Inspect a Motion Photo / image File for embedded video + XMP metadata.
 * Logs every step to the console.
 */
export async function inspectMotionFile(file: File): Promise<MotionMeta> {
  const t0 = performance.now()
  log.info('inspect', `Reading ${file.name}`, {
    mime: file.type || '(empty)',
    bytes: file.size,
    lastModified: file.lastModified,
  })

  const buffer = await file.arrayBuffer()
  const data = new Uint8Array(buffer)
  const notes: string[] = []

  const meta: MotionMeta = {
    fileName: file.name,
    mime: file.type || 'application/octet-stream',
    fileBytes: file.size,
    lastModified: file.lastModified
      ? new Date(file.lastModified).toISOString()
      : null,
    isMotion: false,
    method: 'none',
    videoBytes: null,
    imageBytes: null,
    splitIndex: null,
    ftypOffset: null,
    microVideoOffset: null,
    itemLengths: [],
    itemSemantics: [],
    itemMimes: [],
    hasGainMap: false,
    motionPhotoFlag: false,
    presentationTimestampUs: null,
    xmpFound: false,
    xmpSnippet: null,
    videoCodec: null,
    videoPlayable: null,
    notes,
  }

  const xmp = xmpWindow(data)
  if (xmp) {
    meta.xmpFound = true
    meta.xmpSnippet = xmp.text.slice(0, 400).replace(/\s+/g, ' ').trim()
    log.debug('inspect', `XMP found at byte ${xmp.start}`, {
      snippet: meta.xmpSnippet.slice(0, 160),
    })

    meta.motionPhotoFlag =
      /GCamera:MotionPhoto\s*=\s*"?1"?/.test(xmp.text) ||
      /MotionPhoto\s*=\s*"?1"?/.test(xmp.text) ||
      /Item:Semantic\s*=\s*"MotionPhoto"/.test(xmp.text)
    meta.microVideoOffset =
      matchInt(xmp.text, /GCamera:MicroVideoOffset\s*=\s*"?(\d+)"?/) ??
      matchInt(xmp.text, /MicroVideoOffset\s*=\s*"?(\d+)"?/) ??
      matchInt(xmp.text, /MotionPhotoVideoOffset\s*=\s*"?(\d+)"?/)
    meta.presentationTimestampUs = matchInt(
      xmp.text,
      /MotionPhotoPresentationTimestampUs\s*=\s*"?(-?\d+)"?/,
    )
    meta.itemLengths = matchAllInts(xmp.text, /Item:Length\s*=\s*"(\d+)"/g)
    meta.itemSemantics = [...xmp.text.matchAll(/Item:Semantic\s*=\s*"([^"]+)"/g)].map((m) => m[1])
    meta.itemMimes = [...xmp.text.matchAll(/Item:Mime\s*=\s*"([^"]+)"/g)].map((m) => m[1])
    meta.hasGainMap =
      meta.itemSemantics.includes('GainMap') || /hdrgm:Version/.test(xmp.text)

    log.debug('inspect', 'XMP fields', {
      motionPhotoFlag: meta.motionPhotoFlag,
      microVideoOffset: meta.microVideoOffset,
      itemLengths: meta.itemLengths,
      itemSemantics: meta.itemSemantics,
      itemMimes: meta.itemMimes,
      hasGainMap: meta.hasGainMap,
      presentationTimestampUs: meta.presentationTimestampUs,
    })
  } else {
    notes.push('No XMP metadata window found in first 256 KiB')
    log.warn('inspect', 'No XMP found', { file: file.name })
  }

  const ftyp = findFtyp(data)
  if (ftyp >= 0) {
    meta.ftypOffset = ftyp
    log.debug('inspect', `MP4 ftyp at offset ${ftyp}`, {
      remaining: data.length - ftyp,
    })
  }

  const hasVideoMime = meta.itemMimes.some((m) => m.startsWith('video/'))
  const hasMotionSemantic = meta.itemSemantics.some((s) =>
    /MotionPhoto/i.test(s),
  )

  // Prefer MicroVideoOffset (bytes from EOF) — Google / Samsung motion
  if (meta.microVideoOffset && meta.microVideoOffset > MIN_VIDEO) {
    const split = data.length - meta.microVideoOffset
    if (split > 0 && split < data.length) {
      meta.isMotion = true
      meta.method = 'xmp-MicroVideoOffset'
      meta.videoBytes = meta.microVideoOffset
      meta.imageBytes = split
      meta.splitIndex = split
    }
  }

  // Container Item:Length only counts if a video mime / MotionPhoto semantic exists.
  // HDR GainMap also uses Item:Length + image/jpeg — that is NOT a motion photo.
  if (!meta.isMotion && meta.itemLengths.length > 0 && (hasVideoMime || hasMotionSemantic)) {
    const video = Math.max(...meta.itemLengths)
    if (video > MIN_VIDEO) {
      meta.isMotion = true
      meta.method = 'xmp-Item:Length'
      meta.videoBytes = video
      meta.imageBytes = Math.max(0, data.length - video)
      meta.splitIndex = data.length - video
    }
  }

  if (!meta.isMotion && meta.motionPhotoFlag) {
    meta.isMotion = true
    meta.method = ftyp >= 0 ? 'xmp-motionphoto+ftyp' : 'xmp-motionphoto-flag'
    if (ftyp >= 0) {
      meta.videoBytes = data.length - ftyp
      meta.imageBytes = ftyp
      meta.splitIndex = ftyp
    } else {
      notes.push('MotionPhoto flag set but video size unclear')
    }
  }

  if (!meta.isMotion && ftyp >= 0) {
    const video = data.length - ftyp
    if (video > MIN_VIDEO) {
      meta.isMotion = true
      meta.method = 'ftyp-after-jpeg'
      meta.videoBytes = video
      meta.imageBytes = ftyp
      meta.splitIndex = ftyp
    }
  }

  if (!meta.isMotion && meta.hasGainMap) {
    notes.push(
      'This JPEG has an HDR Gain Map (ultra HDR), not an embedded Motion Photo video. Click will not play motion.',
    )
  } else if (!meta.isMotion) {
    notes.push('No embedded MP4 / MotionPhoto container found; player shows a still frame.')
  }

  const ms = Math.round(performance.now() - t0)
  log.group('inspect', `${file.name} → ${meta.isMotion ? 'MOTION' : 'static'} (${ms}ms)`, () => {
    console.table({
      file: meta.fileName,
      mime: meta.mime,
      fileBytes: formatBytes(meta.fileBytes),
      isMotion: meta.isMotion,
      method: meta.method,
      videoBytes: formatBytes(meta.videoBytes),
      imageBytes: formatBytes(meta.imageBytes),
      splitIndex: meta.splitIndex,
      ftypOffset: meta.ftypOffset,
      microVideoOffset: meta.microVideoOffset,
      motionPhotoFlag: meta.motionPhotoFlag,
      presentationTimestampUs: meta.presentationTimestampUs,
    })
    if (meta.itemLengths.length) console.log('Item:Length values', meta.itemLengths)
    if (notes.length) console.log('notes', notes)
  })

  return meta
}

export function emptyAppleMeta(label: string, image: File, video: File): MotionMeta {
  return {
    fileName: label,
    mime: `${image.type || 'image/*'} + ${video.type || 'video/*'}`,
    fileBytes: image.size + video.size,
    lastModified: null,
    isMotion: true,
    method: 'apple-live-photo-pair',
    videoBytes: video.size,
    imageBytes: image.size,
    splitIndex: null,
    ftypOffset: null,
    microVideoOffset: null,
    itemLengths: [],
    itemSemantics: ['Primary', 'MotionPhoto'],
    itemMimes: [image.type || 'image/jpeg', video.type || 'video/quicktime'],
    hasGainMap: false,
    motionPhotoFlag: false,
    presentationTimestampUs: null,
    xmpFound: false,
    xmpSnippet: null,
    videoCodec: null,
    videoPlayable: true,
    notes: [
      `Still: ${image.name} (${formatBytes(image.size)})`,
      `Video: ${video.name} (${formatBytes(video.size)})`,
    ],
  }
}

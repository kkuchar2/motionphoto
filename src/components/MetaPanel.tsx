import type { MotionMeta } from '@/lib/inspect'
import { formatBytes } from '@/lib/log'

type Props = {
  meta: MotionMeta
  playerState?: string | null
  hasVideo?: boolean | null
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-x-2 border-b border-(--border)/60 py-1 last:border-b-0">
      <dt className="font-mono text-[0.65rem] uppercase tracking-wide text-(--muted)">{label}</dt>
      <dd className="min-w-0 break-words font-mono text-[0.7rem] text-(--ink)" translate="no">
        {value}
      </dd>
    </div>
  )
}

/** Compact metadata readout for the loaded Motion / Live Photo. */
export function MetaPanel({ meta, playerState, hasVideo }: Props) {
  return (
    <section
      className="mp-fade-in min-h-0 overflow-y-auto rounded-[var(--radius)] border border-(--border) bg-(--surface) px-3 py-2"
      aria-label="File metadata"
    >
      <p className="mb-1 font-mono text-[0.65rem] uppercase tracking-wider text-(--muted)">Metadata</p>
      <dl>
        <Row label="Name" value={meta.fileName} />
        <Row label="Kind" value={meta.isMotion ? 'Motion / Live' : meta.hasGainMap ? 'Still + HDR Gain Map' : 'Static'} />
        <Row label="Method" value={meta.method} />
        <Row label="MIME" value={meta.mime || '—'} />
        {meta.itemSemantics.length > 0 && (
          <Row label="Semantic" value={meta.itemSemantics.join(', ')} />
        )}
        {meta.itemMimes.length > 0 && <Row label="Items" value={meta.itemMimes.join(', ')} />}
        <Row label="Gain map" value={meta.hasGainMap ? 'yes' : 'no'} />
        <Row label="Codec" value={meta.videoCodec ?? '—'} />
        <Row
          label="Playable"
          value={
            meta.videoPlayable == null ? '—' : meta.videoPlayable ? 'yes' : 'no (browser)'
          }
        />
        <Row label="File" value={formatBytes(meta.fileBytes)} />
        <Row label="Image" value={formatBytes(meta.imageBytes)} />
        <Row label="Video" value={formatBytes(meta.videoBytes)} />
        <Row label="Split" value={meta.splitIndex != null ? String(meta.splitIndex) : '—'} />
        <Row label="ftyp" value={meta.ftypOffset != null ? String(meta.ftypOffset) : '—'} />
        <Row
          label="μVideo"
          value={meta.microVideoOffset != null ? String(meta.microVideoOffset) : '—'}
        />
        <Row label="MP flag" value={meta.motionPhotoFlag ? 'yes' : 'no'} />
        <Row label="XMP" value={meta.xmpFound ? 'yes' : 'no'} />
        {meta.presentationTimestampUs != null && (
          <Row label="PTS μs" value={String(meta.presentationTimestampUs)} />
        )}
        {meta.itemLengths.length > 0 && (
          <Row label="Item:Len" value={meta.itemLengths.join(', ')} />
        )}
        {playerState != null && <Row label="Player" value={playerState} />}
        {hasVideo != null && (
          <Row label="Has video" value={hasVideo ? 'yes' : 'no'} />
        )}
        {meta.lastModified && <Row label="Modified" value={meta.lastModified} />}
      </dl>
      {meta.notes.length > 0 && (
        <ul className="mt-2 space-y-0.5 border-t border-(--border)/60 pt-2">
          {meta.notes.map((n) => (
            <li key={n} className="text-[0.7rem] leading-snug text-(--muted)">
              {n}
            </li>
          ))}
        </ul>
      )}
      {meta.xmpSnippet && (
        <details className="mt-2 border-t border-(--border)/60 pt-2">
          <summary className="cursor-pointer font-mono text-[0.65rem] uppercase tracking-wide text-(--muted)">
            XMP snippet
          </summary>
          <pre className="mt-1 max-h-24 overflow-auto whitespace-pre-wrap break-all font-mono text-[0.65rem] leading-snug text-(--ink)/80">
            {meta.xmpSnippet}
          </pre>
        </details>
      )}
    </section>
  )
}

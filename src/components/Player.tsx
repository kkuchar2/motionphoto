import { LivePhoto } from 'motion-photo/react'
import type { MotionPhotoInput } from 'motion-photo'
import { MotionPhotoIcon } from '@/components/MotionPhotoIcon'

type Props = {
  src: MotionPhotoInput
}

export function Player({ src }: Props) {
  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[var(--radius)] border border-(--border) bg-black sm:aspect-[4/3]">
      <LivePhoto
        src={src}
        className="h-full w-full"
        config={{
          trigger: 'click',
          showLiveBadge: false,
          playOnceOnLoad: true,
          muted: true,
          showMuteButton: 'auto',
          theme: { variant: 'dark' },
        }}
      />
      <div
        className="pointer-events-none absolute left-3 top-3 z-10 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]"
        aria-hidden="true"
      >
        <MotionPhotoIcon size={28} />
      </div>
    </div>
  )
}

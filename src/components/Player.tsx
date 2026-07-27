import { LivePhoto } from 'motion-photo/react'
import type { MotionPhotoInput } from 'motion-photo'

type Props = {
  src: MotionPhotoInput
}

export function Player({ src }: Props) {
  return (
    <div className="aspect-[3/4] w-full overflow-hidden rounded-[var(--radius)] border border-(--border) bg-black sm:aspect-[4/3]">
      <LivePhoto
        src={src}
        className="h-full w-full"
        config={{
          trigger: 'click',
          showLiveBadge: true,
          playOnceOnLoad: true,
          muted: true,
          showMuteButton: 'auto',
          liveBadgePosition: 'top-left',
          liveBadgeStyle: { style: 'concentric', size: 'md', animation: true },
          theme: { variant: 'dark' },
        }}
      />
    </div>
  )
}

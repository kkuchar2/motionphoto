type Props = {
  className?: string
  size?: number
}

/** Samsung-style Motion Photo mark: same-size frames, shared baseline, X-only trail. */
export function MotionPhotoIcon({ className, size = 28 }: Props) {
  const frame = { w: 12.5, h: 12.5, rx: 2.75, y: 5.75 }
  const frontX = 9.25
  const step = 3.25

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* back trail — same size & y as front */}
      <rect
        x={frontX - step * 2}
        y={frame.y}
        width={frame.w}
        height={frame.h}
        rx={frame.rx}
        stroke="currentColor"
        strokeWidth="1.4"
        opacity="0.3"
      />
      {/* mid trail */}
      <rect
        x={frontX - step}
        y={frame.y}
        width={frame.w}
        height={frame.h}
        rx={frame.rx}
        stroke="currentColor"
        strokeWidth="1.4"
        opacity="0.55"
      />
      {/* front frame */}
      <rect
        x={frontX}
        y={frame.y}
        width={frame.w}
        height={frame.h}
        rx={frame.rx}
        stroke="currentColor"
        strokeWidth="1.55"
      />
      {/* play — centered in front frame */}
      <path
        d="M13.35 9.05v6.15L18.45 12.125 13.35 9.05Z"
        fill="currentColor"
      />
    </svg>
  )
}

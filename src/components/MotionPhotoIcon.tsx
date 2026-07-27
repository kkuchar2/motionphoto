type Props = {
  className?: string
  size?: number
}

/** Samsung-style Motion Photo mark: stacked frames + play. */
export function MotionPhotoIcon({ className, size = 28 }: Props) {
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
      {/* back frame */}
      <rect
        x="1.75"
        y="5.25"
        width="12.5"
        height="12.5"
        rx="2.75"
        stroke="currentColor"
        strokeWidth="1.4"
        opacity="0.35"
      />
      {/* mid frame */}
      <rect
        x="4"
        y="3.75"
        width="13"
        height="13"
        rx="2.85"
        stroke="currentColor"
        strokeWidth="1.4"
        opacity="0.65"
      />
      {/* front frame */}
      <rect
        x="6.5"
        y="2.25"
        width="13.5"
        height="13.5"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.55"
      />
      {/* play */}
      <path d="M11.15 6.55v6.2L16.2 9.65 11.15 6.55Z" fill="currentColor" />
    </svg>
  )
}

export function CompassStar({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block transition-transform duration-300 hover:rotate-45 ${className}`}
      aria-hidden="true"
    >
      <g transform="translate(32, 32)">
        {/* Cardinal Rays */}
        <path
          d="M 0,-28 L 3.5,-8 L 8,-3.5 L 28,0 L 8,3.5 L 3.5,8 L 0,28 L -3.5,8 L -8,3.5 L -28,0 L -8,-3.5 L -3.5,-8 Z"
          fill="currentColor"
        />
        {/* Diagonal Rays */}
        <path
          d="M 0,-18 L 2.5,-6 L 6,-2.5 L 18,0 L 6,2.5 L 2.5,6 L 0,18 L -2.5,6 L -6,2.5 L -18,0 L -6,-2.5 L -2.5,-6 Z"
          fill="currentColor"
          opacity="0.8"
          transform="rotate(45)"
        />
        {/* Center Diamond Jewel */}
        <circle cx="0" cy="0" r="3" fill="var(--scene-bg)" />
        <circle cx="0" cy="0" r="1.8" fill="currentColor" />
      </g>
    </svg>
  );
}

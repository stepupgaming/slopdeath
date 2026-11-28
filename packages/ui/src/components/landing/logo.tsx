import { cn } from "@workspace/ui/lib/utils";

export const Logo = ({ className }: { className?: string }) => (
  <svg
    aria-label="Slopdeath logo"
    className={cn(className)}
    fill="none"
    height="24"
    role="img"
    viewBox="0 0 256 256"
    width="24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="slopSparkleGrad" x1="36" x2="220" y1="36" y2="220" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#EF4444" />
        <stop offset="100%" stopColor="#F97316" />
      </linearGradient>
    </defs>
    {/* Background rounded square */}
    <rect fill="#0B0B0F" height="240" rx="56" width="240" x="8" y="8" />
    {/* Severed 4-point AI sparkle */}
    <path
      d="M128 36 C122 86 86 122 36 128 C72 132 94 142 108 156 L156 108 C142 94 132 72 128 36 Z"
      fill="url(#slopSparkleGrad)"
    />
    <path
      d="M164 116 L116 164 C122 180 126 198 128 220 C134 170 170 134 220 128 C198 126 180 122 164 116 Z"
      fill="url(#slopSparkleGrad)"
    />
    {/* Razor white fountain-pen nib slashing diagonally */}
    <path
      d="M206 50 L86 122 L66 168 L88 190 L134 170 L206 50 Z"
      fill="#FAFAFA"
      stroke="#0B0B0F"
      strokeLinejoin="round"
      strokeWidth="10"
    />
    {/* Nib slit & breather hole */}
    <line
      stroke="#0B0B0F"
      strokeLinecap="round"
      strokeWidth="9"
      x1="202"
      x2="112"
      y1="54"
      y2="144"
    />
    <circle cx="108" cy="148" fill="#0B0B0F" r="11" />
    {/* Pen collar */}
    <path
      d="M54 178 L78 202 L64 216 L40 192 Z"
      fill="#FAFAFA"
    />
  </svg>
);

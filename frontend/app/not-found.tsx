import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Compass, Home, LayoutDashboard } from "lucide-react";

function AnimatedNotFoundIllustration() {
  return (
    <div className="relative mb-6 w-64 sm:w-72 mx-auto select-none">
      <svg
        viewBox="0 0 280 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        aria-hidden="true"
      >
        {/* Subtle glowing backdrop */}
        <circle
          cx="140"
          cy="90"
          r="72"
          className="fill-primary/10 animate-pulse"
        />

        {/* Orbiting dashed ring */}
        <circle
          cx="140"
          cy="90"
          r="64"
          className="stroke-primary/30"
          strokeWidth="2"
          strokeDasharray="8 6"
        >
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 140 90"
            to="360 140 90"
            dur="24s"
            repeatCount="indefinite"
          />
        </circle>

        {/* Orbiting satellite dot */}
        <g>
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 140 90"
            to="360 140 90"
            dur="8s"
            repeatCount="indefinite"
          />
          <circle cx="140" cy="26" r="5" className="fill-primary" />
        </g>

        {/* Floating browser/card frame */}
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 0 -6; 0 0"
            dur="3.6s"
            repeatCount="indefinite"
          />
          <rect
            x="56"
            y="48"
            width="168"
            height="86"
            rx="16"
            className="fill-card stroke-border"
            strokeWidth="2"
          />
          <path d="M56 70H224" className="stroke-border" strokeWidth="2" />
          <circle cx="72" cy="59" r="3" className="fill-rose-400" />
          <circle cx="83" cy="59" r="3" className="fill-amber-400" />
          <circle cx="94" cy="59" r="3" className="fill-emerald-400" />

          {/* Bold 404 */}
          <text
            x="140"
            y="112"
            textAnchor="middle"
            className="fill-primary font-black"
            fontSize="42"
            letterSpacing="2"
          >
            404
          </text>
        </g>

        {/* Sparkle accents */}
        <circle
          cx="38"
          cy="56"
          r="3"
          className="fill-primary/50 animate-ping"
        />
        <circle
          cx="244"
          cy="122"
          r="3.5"
          className="fill-primary/40 animate-pulse"
        />
      </svg>
    </div>
  );
}

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center">
      {/* Animated 404 SVG */}
      <AnimatedNotFoundIllustration />

      {/* Headline & Description */}
      <h1 className="text-3xl sm:text-5xl font-black tracking-tight mb-3">
        Page Not Found
      </h1>
      <p className="text-muted-foreground text-base sm:text-lg max-w-md mb-8">
        The link you followed may be broken, or the page may have been moved or removed.
      </p>

      {/* Action Navigation */}
      <div className="flex flex-wrap items-center justify-center gap-3 max-w-sm">
        <Link href="/home" className="w-full sm:w-auto">
          <Button size="lg" className="w-full sm:w-auto rounded-full font-bold px-6">
            <LayoutDashboard className="w-4 h-4 mr-2" />
            Dashboard
          </Button>
        </Link>
        <Link href="/community" className="w-full sm:w-auto">
          <Button size="lg" variant="secondary" className="w-full sm:w-auto rounded-full font-bold px-6">
            <Compass className="w-4 h-4 mr-2" />
            Community
          </Button>
        </Link>
        <Link href="/" className="w-full sm:w-auto">
          <Button size="lg" variant="outline" className="w-full sm:w-auto rounded-full font-bold px-6">
            <Home className="w-4 h-4 mr-2" />
            Home
          </Button>
        </Link>
      </div>

      {/* Helpful Hint */}
      <p className="text-xs text-muted-foreground/60 mt-12">
        Tip: If you're looking for a user profile, make sure the username is spelled correctly.
      </p>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type MascotAction = "wave" | "check" | "run" | "celebrate";

const ACTIONS: MascotAction[] = ["wave", "check", "run", "celebrate"];

const ACTION_BADGES: Record<MascotAction, string> = {
  wave: "Ready to build!",
  check: "Habit Done ✓",
  run: "Keep the Streak!",
  celebrate: "+1 Streak 🔥",
};

interface MoeMascotProps {
  className?: string;
  showBadge?: boolean;
  interactive?: boolean;
}

/**
 * Custom-crafted animated HabitX mascot ("Sprout").
 * Uses `transformBox: "view-box"` on all limb pivots with overlapping
 * shoulder/hip sockets so arms and legs stay cleanly attached during every animation.
 */
export function MoeMascot({
  className = "w-56 h-56",
  showBadge = true,
  interactive = true,
}: MoeMascotProps) {
  const [actionIndex, setActionIndex] = useState(0);
  const action = ACTIONS[actionIndex];

  useEffect(() => {
    const timer = setInterval(() => {
      setActionIndex((prev) => (prev + 1) % ACTIONS.length);
    }, 3400);
    return () => clearInterval(timer);
  }, []);

  const handleTap = () => {
    if (!interactive) return;
    setActionIndex((prev) => (prev + 1) % ACTIONS.length);
  };

  const bodyAnimate =
    action === "celebrate"
      ? { y: [0, -14, 0, -8, 0], rotate: [0, -2.5, 2.5, -1.5, 0] }
      : action === "run"
        ? { y: [0, -5, 0, -5, 0], rotate: [2, 5, 2, 5, 2] }
        : action === "check"
          ? { y: [0, -4, 0], rotate: [0, -1.5, 0] }
          : { y: [0, -5, 0], rotate: [-1, 1, -1] };

  const bodyTransition =
    action === "run"
      ? { duration: 0.65, repeat: Infinity, ease: "easeInOut" as const }
      : { duration: 1.9, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <div
      onClick={handleTap}
      className={`relative flex flex-col items-center justify-center select-none ${
        interactive ? "cursor-pointer" : ""
      } ${className}`}
      title={interactive ? "Tap to switch action" : undefined}
    >
      {/* Action status pill */}
      {showBadge && (
        <div className="mb-2 h-7 flex items-center justify-center shrink-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={action}
              initial={{ opacity: 0, y: 6, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.92 }}
              transition={{ duration: 0.22 }}
              className="px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-bold tracking-wide shadow-sm backdrop-blur-sm whitespace-nowrap"
            >
              {ACTION_BADGES[action]}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      <svg
        viewBox="0 0 240 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full flex-1 min-h-0 overflow-visible"
        aria-label="HabitX Mascot"
      >
        <defs>
          <linearGradient
            id="mascotShell"
            x1="60"
            y1="38"
            x2="180"
            y2="195"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="48%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
          <linearGradient
            id="mascotVisor"
            x1="120"
            y1="72"
            x2="120"
            y2="132"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient
            id="leafGrad"
            x1="115"
            y1="14"
            x2="145"
            y2="46"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
          <filter
            id="mascotShadowGlow"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
          >
            <feDropShadow
              dx="0"
              dy="8"
              stdDeviation="10"
              floodColor="#22C55E"
              floodOpacity="0.28"
            />
          </filter>
        </defs>

        {/* Ground Shadow */}
        <motion.ellipse
          cx="120"
          cy="222"
          rx="48"
          ry="8"
          fill="#000000"
          fillOpacity="0.45"
          animate={
            action === "celebrate"
              ? { rx: [48, 32, 48, 36, 48], opacity: [0.45, 0.2, 0.45, 0.25, 0.45] }
              : { rx: [48, 42, 48], opacity: [0.45, 0.35, 0.45] }
          }
          transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Floating Props */}
        {action === "check" && (
          <motion.g
            initial={{ opacity: 0, scale: 0.75 }}
            animate={{ opacity: 1, scale: 1, y: [0, -5, 0] }}
            transition={{ y: { duration: 1.4, repeat: Infinity } }}
          >
            <rect
              x="174"
              y="52"
              width="44"
              height="50"
              rx="11"
              fill="#0F172A"
              stroke="#4ADE80"
              strokeWidth="2.5"
            />
            <path
              d="M185 74L193 82L208 66"
              stroke="#4ADE80"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="184" y="90" width="24" height="3.5" rx="1.75" fill="#334155" />
          </motion.g>
        )}

        {action === "celebrate" && (
          <g>
            <motion.circle
              cx="42"
              cy="64"
              r="5"
              fill="#FACC15"
              animate={{ y: [0, -14, 0], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.1, repeat: Infinity }}
            />
            <motion.circle
              cx="198"
              cy="58"
              r="4.5"
              fill="#4ADE80"
              animate={{ y: [0, -14, 0], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0.25 }}
            />
            <motion.path
              d="M192 94L195.5 86L199 94L207 97.5L199 101L195.5 109L192 101L184 97.5Z"
              fill="#FB923C"
              animate={{ scale: [0.85, 1.2, 0.85] }}
              style={{ transformBox: "view-box", transformOrigin: "195.5px 97.5px" }}
              transition={{ duration: 1.3, repeat: Infinity }}
            />
          </g>
        )}

        {action === "run" && (
          <motion.g
            animate={{ opacity: [0.25, 0.9, 0.25], x: [0, -8, 0] }}
            transition={{ duration: 0.55, repeat: Infinity }}
          >
            <line x1="22" y1="108" x2="44" y2="108" stroke="#4ADE80" strokeWidth="3" strokeLinecap="round" />
            <line x1="16" y1="124" x2="40" y2="124" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="26" y1="140" x2="46" y2="140" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round" />
          </motion.g>
        )}

        {/* Main Articulated Mascot Group */}
        <motion.g
          animate={bodyAnimate}
          transition={bodyTransition}
          style={{ transformBox: "view-box", transformOrigin: "120px 150px" }}
          filter="url(#mascotShadowGlow)"
        >
          {/* Left Leg (pivots from hip 98, 178) */}
          <motion.g
            animate={
              action === "run"
                ? { rotate: [-24, 24, -24] }
                : action === "celebrate"
                  ? { rotate: [0, -12, 0] }
                  : { rotate: 0 }
            }
            transition={{ duration: action === "run" ? 0.52 : 1.2, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformBox: "view-box", transformOrigin: "98px 176px" }}
          >
            <rect x="90" y="172" width="16" height="32" rx="8" fill="#166534" />
            <rect x="81" y="196" width="27" height="14" rx="7" fill="#F8FAFC" />
            <rect x="81" y="205" width="27" height="5" rx="2.5" fill="#22C55E" />
          </motion.g>

          {/* Right Leg (pivots from hip 142, 178) */}
          <motion.g
            animate={
              action === "run"
                ? { rotate: [24, -24, 24] }
                : action === "celebrate"
                  ? { rotate: [0, 12, 0] }
                  : { rotate: 0 }
            }
            transition={{ duration: action === "run" ? 0.52 : 1.2, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformBox: "view-box", transformOrigin: "142px 176px" }}
          >
            <rect x="134" y="172" width="16" height="32" rx="8" fill="#166534" />
            <rect x="132" y="196" width="27" height="14" rx="7" fill="#F8FAFC" />
            <rect x="132" y="205" width="27" height="5" rx="2.5" fill="#22C55E" />
          </motion.g>

          {/* Left Arm (anchored inside torso at 70, 132) */}
          <motion.g
            animate={
              action === "celebrate"
                ? { rotate: [25, 115, 95, 115] }
                : action === "run"
                  ? { rotate: [35, -35, 35] }
                  : { rotate: [-6, 8, -6] }
            }
            transition={{ duration: action === "run" ? 0.52 : 1.5, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformBox: "view-box", transformOrigin: "70px 132px" }}
          >
            <circle cx="70" cy="132" r="9" fill="#15803D" />
            <path
              d="M70 132C55 138 47 149 47 160"
              stroke="#16A34A"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <circle cx="47" cy="161" r="9" fill="#4ADE80" />
          </motion.g>

          {/* Right Arm (anchored inside torso at 170, 132) */}
          <motion.g
            animate={
              action === "wave"
                ? { rotate: [-15, -48, -12, -48, -15] }
                : action === "celebrate"
                  ? { rotate: [-25, -115, -95, -115] }
                  : action === "check"
                    ? { rotate: [-35, -48, -35] }
                    : { rotate: [-35, 35, -35] }
            }
            transition={{ duration: action === "run" ? 0.52 : 1.4, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformBox: "view-box", transformOrigin: "170px 132px" }}
          >
            <circle cx="170" cy="132" r="9" fill="#15803D" />
            <path
              d="M170 132C185 126 193 114 195 102"
              stroke="#22C55E"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <circle cx="195" cy="100" r="9" fill="#6EE7B7" />
          </motion.g>

          {/* Sprout Antenna on Head */}
          <motion.g
            animate={{ rotate: [-6, 6, -6] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformBox: "view-box", transformOrigin: "120px 54px" }}
          >
            <path
              d="M120 56V36"
              stroke="#16A34A"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M120 36C120 20 138 14 146 22C146 34 132 42 120 36Z"
              fill="url(#leafGrad)"
            />
            <path
              d="M120 38C116 26 102 22 96 28C98 38 110 42 120 38Z"
              fill="#4ADE80"
            />
          </motion.g>

          {/* Rounded Bot/Hero Torso */}
          <rect
            x="60"
            y="52"
            width="120"
            height="134"
            rx="48"
            fill="url(#mascotShell)"
          />
          {/* Top Gloss Highlight */}
          <path
            d="M84 65C102 56 138 56 156 65"
            stroke="#D1FAE5"
            strokeOpacity="0.55"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Face Visor Screen */}
          <rect
            x="76"
            y="72"
            width="88"
            height="58"
            rx="24"
            fill="url(#mascotVisor)"
            stroke="#34D399"
            strokeOpacity="0.35"
            strokeWidth="2"
          />

          {/* Glowing Expressive Eyes */}
          {action === "wave" || action === "celebrate" ? (
            <g>
              <path
                d="M93 99C96 90 106 90 109 99"
                stroke="#4ADE80"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M131 99C134 90 144 90 147 99"
                stroke="#4ADE80"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <g>
              <circle cx="101" cy="96" r="7" fill="#4ADE80" />
              <circle cx="103.5" cy="93.5" r="2.5" fill="#FFFFFF" />
              <circle cx="139" cy="96" r="7" fill="#4ADE80" />
              <circle cx="141.5" cy="93.5" r="2.5" fill="#FFFFFF" />
            </g>
          )}

          {/* Visor Smile */}
          {action === "celebrate" ? (
            <path
              d="M108 109C111 120 129 120 132 109Z"
              fill="#4ADE80"
            />
          ) : (
            <path
              d="M109 111C114 118 126 118 131 111"
              stroke="#4ADE80"
              strokeWidth="4"
              strokeLinecap="round"
            />
          )}

          {/* Chest Contribution-Grid Badge */}
          <g>
            <rect
              x="98"
              y="142"
              width="44"
              height="26"
              rx="9"
              fill="#064E3B"
              fillOpacity="0.55"
            />
            <rect x="106" y="149" width="7" height="7" rx="2" fill="#4ADE80" />
            <rect x="116.5" y="149" width="7" height="7" rx="2" fill="#86EFAC" />
            <rect x="127" y="149" width="7" height="7" rx="2" fill="#22C55E" />
          </g>
        </motion.g>
      </svg>
    </div>
  );
}

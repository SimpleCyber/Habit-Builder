"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type MoeAction = "wave" | "check" | "run" | "celebrate";

const ACTIONS: MoeAction[] = ["wave", "check", "run", "celebrate"];

const ACTION_BADGES: Record<MoeAction, string> = {
  wave: "Hey builder!",
  check: "Task Done ✓",
  run: "Keep Moving!",
  celebrate: "+1 Streak 🔥",
};

interface MoeMascotProps {
  className?: string;
  showBadge?: boolean;
  interactive?: boolean;
}

/**
 * Animated, articulated SVG mascot inspired by Moe.
 * Cycles through expressive habit-building actions (waving, checking off tasks,
 * running, and celebrating streaks) and responds to clicks.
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

  // Body motion variants per action
  const bodyAnimate =
    action === "celebrate"
      ? { y: [0, -16, 0, -10, 0], rotate: [0, -3, 3, -2, 0] }
      : action === "run"
        ? { y: [0, -5, 0, -5, 0], rotate: [2, 6, 2, 6, 2] }
        : action === "check"
          ? { y: [0, -4, 0], rotate: [0, -2, 0] }
          : { y: [0, -5, 0], rotate: [-1.5, 1.5, -1.5] };

  const bodyTransition =
    action === "run"
      ? { duration: 0.7, repeat: Infinity, ease: "easeInOut" as const }
      : { duration: 1.8, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <div
      onClick={handleTap}
      className={`relative inline-flex flex-col items-center select-none ${
        interactive ? "cursor-pointer" : ""
      } ${className}`}
      title={interactive ? "Click Moe to switch action" : undefined}
    >
      {/* Action status pill */}
      {showBadge && (
        <div className="mb-1 h-7 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={action}
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.9 }}
              transition={{ duration: 0.25 }}
              className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold tracking-wide shadow-sm backdrop-blur-sm"
            >
              {ACTION_BADGES[action]}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      <svg
        viewBox="0 0 240 250"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
        aria-label="Moe Mascot"
      >
        <defs>
          <linearGradient id="moeBodyGrad" x1="75" y1="30" x2="175" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE787" />
            <stop offset="50%" stopColor="#45A958" />
            <stop offset="100%" stopColor="#26733B" />
          </linearGradient>
          <linearGradient id="moeBellyGrad" x1="120" y1="90" x2="120" y2="190" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9AF3A9" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#45A958" stopOpacity="0" />
          </linearGradient>
          <filter id="moeGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#22c55e" floodOpacity="0.25" />
          </filter>
        </defs>

        {/* Ground Shadow (reacts to jump) */}
        <motion.ellipse
          cx="120"
          cy="228"
          rx="44"
          ry="8"
          fill="#000000"
          fillOpacity="0.45"
          animate={
            action === "celebrate"
              ? { rx: [44, 30, 44, 34, 44], opacity: [0.45, 0.22, 0.45, 0.28, 0.45] }
              : { rx: [44, 40, 44], opacity: [0.45, 0.35, 0.45] }
          }
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Floating Task / Celebration Props */}
        {action === "check" && (
          <motion.g
            initial={{ opacity: 0, scale: 0.7, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }}
            transition={{ y: { duration: 1.4, repeat: Infinity } }}
          >
            <rect
              x="166"
              y="52"
              width="48"
              height="56"
              rx="10"
              fill="#111827"
              stroke="#4ADE80"
              strokeWidth="2.5"
            />
            <path d="M178 72L186 80L202 64" stroke="#4ADE80" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="176" y="90" width="28" height="4" rx="2" fill="#374151" />
          </motion.g>
        )}

        {action === "celebrate" && (
          <g>
            <motion.circle
              cx="48"
              cy="60"
              r="5"
              fill="#FACC15"
              animate={{ y: [-4, -18, -4], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
            <motion.circle
              cx="196"
              cy="56"
              r="4.5"
              fill="#4ADE80"
              animate={{ y: [-2, -16, -2], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.1, repeat: Infinity, delay: 0.3 }}
            />
            <motion.path
              d="M190 92L194 84L198 92L206 96L198 100L194 108L190 100L182 96Z"
              fill="#FB923C"
              animate={{ scale: [0.8, 1.15, 0.8], rotate: [0, 20, 0] }}
              style={{ transformOrigin: "194px 96px" }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
          </g>
        )}

        {action === "run" && (
          <motion.g
            animate={{ opacity: [0.2, 0.85, 0.2], x: [0, -8, 0] }}
            transition={{ duration: 0.6, repeat: Infinity }}
          >
            <line x1="26" y1="112" x2="48" y2="112" stroke="#4ADE80" strokeWidth="3" strokeLinecap="round" />
            <line x1="18" y1="128" x2="44" y2="128" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="30" y1="144" x2="50" y2="144" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round" />
          </motion.g>
        )}

        {/* Articulated Character Group */}
        <motion.g
          animate={bodyAnimate}
          transition={bodyTransition}
          style={{ transformOrigin: "120px 180px" }}
          filter="url(#moeGlow)"
        >
          {/* Left Leg + Sneaker */}
          <motion.g
            animate={
              action === "run"
                ? { rotate: [-28, 26, -28] }
                : action === "celebrate"
                  ? { rotate: [0, -14, 0] }
                  : { rotate: 0 }
            }
            transition={{ duration: action === "run" ? 0.55 : 1.2, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "98px 182px" }}
          >
            <rect x="90" y="176" width="16" height="34" rx="8" fill="#2E8544" />
            <rect x="82" y="202" width="26" height="14" rx="7" fill="#F8FAFC" />
            <rect x="82" y="211" width="26" height="5" rx="2.5" fill="#16A34A" />
          </motion.g>

          {/* Right Leg + Sneaker */}
          <motion.g
            animate={
              action === "run"
                ? { rotate: [26, -28, 26] }
                : action === "celebrate"
                  ? { rotate: [0, 14, 0] }
                  : { rotate: 0 }
            }
            transition={{ duration: action === "run" ? 0.55 : 1.2, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "142px 182px" }}
          >
            <rect x="134" y="176" width="16" height="34" rx="8" fill="#2E8544" />
            <rect x="132" y="202" width="26" height="14" rx="7" fill="#F8FAFC" />
            <rect x="132" y="211" width="26" height="5" rx="2.5" fill="#16A34A" />
          </motion.g>

          {/* Left Arm + Hand */}
          <motion.g
            animate={
              action === "celebrate"
                ? { rotate: [0, 130, 115, 130] }
                : action === "run"
                  ? { rotate: [35, -35, 35] }
                  : { rotate: [0, 8, 0] }
            }
            transition={{ duration: action === "run" ? 0.55 : 1.5, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "74px 124px" }}
          >
            <path
              d="M74 124C58 130 48 144 48 156"
              stroke="#3B9A50"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <circle cx="48" cy="158" r="9" fill="#5ED877" />
          </motion.g>

          {/* Torso / Main Character Body */}
          <rect
            x="66"
            y="42"
            width="108"
            height="148"
            rx="54"
            fill="url(#moeBodyGrad)"
          />
          {/* Soft Belly Highlight */}
          <ellipse cx="120" cy="136" rx="34" ry="42" fill="url(#moeBellyGrad)" />
          {/* Top Rim Highlight */}
          <path
            d="M90 56C106 46 134 46 150 56"
            stroke="#B9FBC0"
            strokeOpacity="0.5"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Right Arm + Hand (Waving / Checking / Celebrating) */}
          <motion.g
            animate={
              action === "wave"
                ? { rotate: [-25, -60, -25, -60, -25] }
                : action === "celebrate"
                  ? { rotate: [-110, -130, -110] }
                  : action === "check"
                    ? { rotate: [-45, -55, -45] }
                    : { rotate: [-35, 35, -35] }
            }
            transition={{
              duration: action === "run" ? 0.55 : 1.4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "166px 124px" }}
          >
            <path
              d="M166 124C182 118 192 104 194 90"
              stroke="#45A958"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <circle cx="194" cy="88" r="9.5" fill="#6EE787" />
          </motion.g>

          {/* Face: Rosy Cheeks */}
          <ellipse cx="90" cy="108" rx="8" ry="4.5" fill="#FB7185" fillOpacity="0.45" />
          <ellipse cx="150" cy="108" rx="8" ry="4.5" fill="#FB7185" fillOpacity="0.45" />

          {/* Eyes (Expressive arcs on celebrate/wave, lively pupils on run/check) */}
          {action === "wave" || action === "celebrate" ? (
            <g>
              <path
                d="M92 94C95 86 105 86 108 94"
                stroke="#143D1F"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M132 94C135 86 145 86 148 94"
                stroke="#143D1F"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <g>
              <circle cx="100" cy="92" r="6.5" fill="#143D1F" />
              <circle cx="102" cy="89.5" r="2.2" fill="#FFFFFF" />
              <circle cx="140" cy="92" r="6.5" fill="#143D1F" />
              <circle cx="142" cy="89.5" r="2.2" fill="#FFFFFF" />
            </g>
          )}

          {/* Mouth */}
          {action === "celebrate" ? (
            <path
              d="M108 106C111 118 129 118 132 106Z"
              fill="#143D1F"
            />
          ) : (
            <path
              d="M110 107C114 115 126 115 130 107"
              stroke="#143D1F"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          )}
        </motion.g>
      </svg>
    </div>
  );
}

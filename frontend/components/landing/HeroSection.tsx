"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Flame, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { MoeMascot } from "@/components/landing/MoeMascot";

interface GridCell {
  id: number;
  level: number;
  duration: number;
  delay: number;
}

const GRID_COUNT = 168;

function createAnimatedGrid(): GridCell[] {
  return Array.from({ length: GRID_COUNT }, (_, i) => {
    // Deterministic-friendly pseudo-randomness per index, refreshed on client
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const rand = seed - Math.floor(seed);
    return {
      id: i,
      level: rand > 0.62 ? Math.floor(rand * 4) : 0,
      duration: 2.4 + (i % 7) * 0.65,
      delay: (i % 13) * 0.28,
    };
  });
}

export function HeroSection() {
  const [gridItems, setGridItems] = useState<GridCell[]>(() =>
    createAnimatedGrid(),
  );

  // Periodically shuffle a few active cells so the green dots twinkle & smoke organically
  useEffect(() => {
    const interval = setInterval(() => {
      setGridItems((prev) =>
        prev.map((cell) =>
          Math.random() > 0.85
            ? {
                ...cell,
                level: Math.random() > 0.55 ? Math.floor(Math.random() * 4) : 0,
              }
            : cell,
        ),
      );
    }, 2600);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative min-h-[85vh] sm:min-h-[92vh] flex flex-col items-center justify-center overflow-hidden bg-[#0A0A0A] text-white pt-16 sm:pt-20">
      {/* Ambient Drifting Smoke / Emerald Glows (Mobile + Desktop) */}
      <motion.div
        aria-hidden="true"
        animate={{
          x: [-25, 35, -25],
          y: [-15, 25, -15],
          opacity: [0.16, 0.28, 0.16],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-24 left-1/4 w-80 h-80 sm:w-[460px] sm:h-[460px] rounded-full bg-emerald-500/20 blur-[110px]"
      />
      <motion.div
        aria-hidden="true"
        animate={{
          x: [30, -30, 30],
          y: [20, -20, 20],
          opacity: [0.12, 0.24, 0.12],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute bottom-0 right-1/4 w-72 h-72 sm:w-[400px] sm:h-[400px] rounded-full bg-green-400/15 blur-[100px]"
      />

      {/* Animated Contribution Grid Background (Visible on both Mobile & Desktop) */}
      <div className="absolute inset-0 opacity-20 sm:opacity-25 pointer-events-none flex flex-wrap gap-1.5 content-center justify-center p-4 mask-image-gradient">
        {gridItems.map((item) => {
          const baseColor =
            item.level === 0
              ? "bg-zinc-800/80"
              : item.level === 1
                ? "bg-green-900"
                : item.level === 2
                  ? "bg-green-600"
                  : "bg-green-400 shadow-[0_0_12px_rgba(74,222,128,0.65)]";

          return (
            <motion.div
              key={item.id}
              animate={{
                opacity:
                  item.level === 0 ? [0.25, 0.45, 0.25] : [0.35, 1, 0.35],
                scale: item.level >= 2 ? [1, 1.12, 1] : [1, 1.02, 1],
              }}
              transition={{
                duration: item.duration,
                delay: item.delay,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className={`w-3.5 h-3.5 rounded-sm sm:w-6 sm:h-6 transition-colors duration-700 ${baseColor}`}
            />
          );
        })}
      </div>

      {/* --- Desktop Hero --- */}
      <div className="hidden sm:block w-full relative z-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-10 max-w-6xl mx-auto">
            {/* Left / Center Copy */}
            <div className="flex-1 text-center lg:text-left">
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 px-4 py-2 mb-6 text-sm font-medium border rounded-full border-white/10 bg-white/5 backdrop-blur-sm"
              >
                <Users className="w-4 h-4 text-primary" />
                <span className="text-gray-300">
                  Join 10,000+ builders shipping daily
                </span>
              </motion.div>

              <motion.h1
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="mb-6 text-5xl md:text-6xl xl:text-7xl font-extrabold tracking-tight leading-tight"
              >
                Make Consistency <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600">
                  Social &amp; Addictive.
                </span>
              </motion.h1>

              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="max-w-xl mx-auto lg:mx-0 mb-8 text-lg xl:text-xl text-gray-400"
              >
                HabitX is the social network for high performers. Track your work,
                share your streaks, and get addicted to the green squares.
              </motion.p>

              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex flex-col items-center lg:items-start justify-center gap-4 sm:flex-row lg:justify-start"
              >
                <Link href="/auth" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto h-14 px-10 text-lg font-bold rounded-full bg-white text-black hover:bg-gray-200 transition-all hover:scale-105"
                  >
                    Claim Your Username
                  </Button>
                </Link>
                <Link
                  href="#feed"
                  className="h-14 px-6 text-sm font-medium text-gray-400 hover:text-white transition-colors inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                >
                  Explore the Feed <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>

              {/* Live Stats */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1, delay: 0.6 }}
                className="mt-12 flex flex-row justify-center lg:justify-start gap-10 text-center lg:text-left"
              >
                <div>
                  <div className="text-2xl sm:text-3xl font-bold text-white flex items-center justify-center lg:justify-start gap-2">
                    2.4M{" "}
                    <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-orange-500 fill-orange-500" />
                  </div>
                  <div className="text-xs sm:text-sm text-gray-500 uppercase tracking-widest mt-1">
                    Streaks Active
                  </div>
                </div>
                <div className="w-px h-12 bg-white/10" />
                <div>
                  <div className="text-2xl sm:text-3xl font-bold text-white">
                    142
                  </div>
                  <div className="text-xs sm:text-sm text-gray-500 uppercase tracking-widest mt-1">
                    Countries
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Right: Animated Mascot Moe */}
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25, type: "spring" }}
              className="shrink-0 flex flex-col items-center"
            >
              <MoeMascot className="w-64 h-64 xl:w-72 xl:h-72" />
            </motion.div>
          </div>
        </div>
      </div>

      {/* --- Mobile Hero --- */}
      <div className="sm:hidden w-full flex-1 flex flex-col justify-between px-5 pt-2 pb-8 relative z-10 min-h-[82vh]">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative z-20"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 text-xs font-semibold border rounded-full border-white/10 bg-white/5 backdrop-blur-sm text-gray-300">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>10,000+ builders shipping daily</span>
          </div>

          <h1 className="text-[44px] font-[900] leading-[0.92] tracking-tighter uppercase mb-2">
            GO FOR <br />
            <span className="text-[#50A65C]">BETTER</span> <br />
            <span className="text-[#50A65C]">HABITS</span> <br />
            WITH <br />
            HABITX
          </h1>

          {/* Squiggly underline SVG accent */}
          <svg
            width="120"
            height="12"
            viewBox="0 0 120 12"
            fill="none"
            className="text-[#50A65C]"
          >
            <motion.path
              d="M2 9.5C12 9.5 18 2 28 2C38 2 44 9.5 54 9.5C64 9.5 70 2 80 2C90 2 96 9.5 106 9.5C116 9.5 118 4 118 4"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            />
          </svg>
        </motion.div>

        {/* Center/Bottom Animated Mascot & Speech Bubble CTA */}
        <div className="flex flex-col items-center justify-center my-4 relative">
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 24 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="relative z-10"
          >
            <MoeMascot className="w-56 h-60" />
          </motion.div>

          {/* Speech Bubble / CTA */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="w-full mt-2 z-20"
          >
            <Link href="/auth" className="block">
              <div className="bg-[#F8FAED] text-black px-5 py-3.5 rounded-2xl shadow-xl border-2 border-black/5 flex items-center justify-between gap-3 active:scale-[0.98] transition-transform cursor-pointer group">
                <div>
                  <p className="font-black italic text-sm leading-tight uppercase tracking-tight">
                    IT&apos;S MORE FUN TOGETHER!
                  </p>
                  <p className="text-[11px] font-semibold text-zinc-600">
                    Claim your username &amp; start your streak
                  </p>
                </div>
                <div className="bg-green-500 text-white w-9 h-9 rounded-full flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-md">
                  <ArrowRight className="w-5 h-5" />
                </div>
              </div>
            </Link>
          </motion.div>
        </div>

        {/* Mobile Live Stat Pills */}
        <div className="flex items-center justify-center gap-6 pt-2 text-center border-t border-white/10">
          <div>
            <div className="text-lg font-bold text-white flex items-center justify-center gap-1">
              2.4M <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
            </div>
            <div className="text-[10px] text-gray-500 uppercase tracking-widest">
              Streaks Active
            </div>
          </div>
          <div className="w-px h-7 bg-white/10" />
          <div>
            <div className="text-lg font-bold text-white">142</div>
            <div className="text-[10px] text-gray-500 uppercase tracking-widest">
              Countries
            </div>
          </div>
        </div>
      </div>

      {/* Scroll indicator (Desktop only) */}
      <div className="hidden sm:block absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce text-white/20">
        <div className="w-1 h-8 rounded-full bg-white/20" />
      </div>
    </section>
  );
}

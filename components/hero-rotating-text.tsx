'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const EXTRA_HEADLINES = [
  'Crafting Fast, Tactile Software.',
  'Designing Living Digital Worlds.',
  'Turning Bold Ideas Into Code.',
];

export function HeroRotatingHeadline({
  primaryHeadline,
}: {
  primaryHeadline: string;
}) {
  const headlines = useMemo(
    () => [primaryHeadline, ...EXTRA_HEADLINES],
    [primaryHeadline]
  );
  const [index, setIndex] = useState(0);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced) return;
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % headlines.length);
    }, 3400);
    return () => clearInterval(interval);
  }, [prefersReduced, headlines.length]);

  const currentText = headlines[index] || primaryHeadline;

  if (prefersReduced) {
    return (
      <div className="relative mt-5 min-h-[6.5rem] sm:min-h-[8rem] lg:min-h-[9.5rem] xl:min-h-[11rem] flex items-center justify-center">
        <h1 className="relative text-5xl sm:text-6xl lg:text-7xl xl:text-[5.25rem] font-bold tracking-tight leading-[1.04] max-w-4xl mx-auto animate-gradient-text animate-hero-glow">
          {primaryHeadline}
        </h1>
      </div>
    );
  }

  return (
    <div className="relative mt-5 min-h-[6.5rem] sm:min-h-[8rem] lg:min-h-[9.5rem] xl:min-h-[11rem] flex items-center justify-center w-full">
      <AnimatePresence mode="wait" initial={false}>
        <motion.h1
          key={currentText}
          initial={{ opacity: 0, y: 16, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -16, filter: 'blur(4px)' }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="relative text-5xl sm:text-6xl lg:text-7xl xl:text-[5.25rem] font-bold tracking-tight leading-[1.04] max-w-4xl mx-auto animate-gradient-text animate-hero-glow"
        >
          {currentText}
        </motion.h1>
      </AnimatePresence>
    </div>
  );
}

export function HeroRotatingText() {
  return null;
}

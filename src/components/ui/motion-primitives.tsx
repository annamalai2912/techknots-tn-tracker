"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "motion/react";

interface CountingNumberProps {
  number: number;
  decimalPlaces?: number;
  prefix?: string;
  suffix?: string;
  formatIndian?: boolean;
  className?: string;
}

export function CountingNumber({
  number,
  decimalPlaces = 0,
  prefix = "",
  suffix = "",
  formatIndian = false,
  className = "",
}: CountingNumberProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(number);
  const prevRef = useRef(0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(number);
      prevRef.current = number;
      return;
    }

    const controls = animate(prevRef.current, number, {
      duration: 0.65,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (latest) => {
        setDisplay(
          decimalPlaces > 0
            ? Number(latest.toFixed(decimalPlaces))
            : Math.round(latest)
        );
      },
    });

    prevRef.current = number;
    return () => controls.stop();
  }, [number, decimalPlaces, prefersReduced]);

  const formatted = formatIndian
    ? display.toLocaleString("en-IN", {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      })
    : display.toFixed(decimalPlaces);

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

interface SlideInProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

export function SlideIn({
  children,
  delay = 0,
  y = 8,
  className = "",
}: SlideInProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, transform: `translateY(${y}px)` }}
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      transition={{
        duration: 0.24,
        delay,
        ease: [0.23, 1, 0.32, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface HighlightPillProps {
  layoutId: string;
  className?: string;
}

export function HighlightPill({
  layoutId,
  className = "bg-emerald-900/10 rounded-lg",
}: HighlightPillProps) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      className={`pointer-events-none absolute inset-0 ${className}`}
    />
  );
}

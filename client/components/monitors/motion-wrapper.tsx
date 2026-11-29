
"use client";

import {
  motion,
  MotionConfig,
  AnimatePresence,
} from "motion/react";

import type {
  HTMLMotionProps,
  Variants,
} from "motion/react";

import type { ReactNode } from "react";

export const ease = [0.22, 1, 0.36, 1] as const;

export const pageVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.08,
    },
  },
};

export const sectionVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 22,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: [...ease],
    },
  },
};

export const cardVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
    scale: 0.98,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 110,
      damping: 18,
    },
  },
};

export const headerVariants: Variants = {
  hidden: {
    opacity: 0,
    y: -14,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [...ease],
    },
  },
};

export const hoverSpring = {
  type: "spring" as const,
  stiffness: 300,
  damping: 22,
};

export function MotionProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
    </MotionConfig>
  );
}

export function MotionHeader(props: HTMLMotionProps<"header">) {
  return <motion.header {...props} />;
}

export function MotionDiv(props: HTMLMotionProps<"div">) {
  return <motion.div {...props} />;
}

export function MotionSection(props: HTMLMotionProps<"section">) {
  return <motion.section {...props} />;
}

export function MotionArticle(props: HTMLMotionProps<"article">) {
  return <motion.article {...props} />;
}

export function MotionSpan(props: HTMLMotionProps<"span">) {
  return <motion.span {...props} />;
}

export { AnimatePresence };

// Page transition variants for Framer Motion AnimatePresence

export const pageVariants = {
  fadeSlideUp: {
    initial: { opacity: 0, y: 24, filter: 'blur(4px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    exit:    { opacity: 0, y: -16, filter: 'blur(4px)' },
    transition: { duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  warpIn: {
    initial: { opacity: 0, scale: 0.94, filter: 'blur(8px) brightness(2)' },
    animate: { opacity: 1, scale: 1, filter: 'blur(0px) brightness(1)' },
    exit:    { opacity: 0, scale: 1.04, filter: 'blur(6px)' },
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  },
  glitchIn: {
    initial: { opacity: 0, x: -8 },
    animate: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 400, damping: 28 } },
    exit:    { opacity: 0, x: 8, transition: { duration: 0.2 } },
  },
  slideFromRight: {
    initial: { opacity: 0, x: '100%' },
    animate: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 280, damping: 30 } },
    exit:    { opacity: 0, x: '100%', transition: { duration: 0.25 } },
  },
};

// Panel stagger for dashboard sections
export const staggerContainer = {
  animate: { transition: { staggerChildren: 0.07 } },
};

export const panelReveal = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] } },
};

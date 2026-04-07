// Micro-interaction presets for Framer Motion

// Spring physics configs
export const springs = {
  snappy:  { type: 'spring', stiffness: 500, damping: 30 },
  gentle:  { type: 'spring', stiffness: 180, damping: 22 },
  bouncy:  { type: 'spring', stiffness: 350, damping: 18 },
  inertia: { type: 'spring', stiffness: 120, damping: 20, mass: 1.2 },
};

// Hover lift — use as whileHover prop
export const hoverLift = {
  y: -4,
  scale: 1.02,
  transition: springs.snappy,
};

// Press sink
export const pressSink = {
  scale: 0.96,
  transition: { duration: 0.1 },
};

// Card breathing float
export const breathingFloat = {
  animate: {
    y: [0, -4, 0],
    transition: { duration: 3.5, ease: 'easeInOut', repeat: Infinity, repeatType: 'loop' },
  },
};

// Glow pulse for critical elements
export const glowPulse = (color = '#00d4ff') => ({
  animate: {
    boxShadow: [
      `0 0 0px ${color}00`,
      `0 0 20px ${color}88`,
      `0 0 0px ${color}00`,
    ],
    transition: { duration: 2, repeat: Infinity },
  },
});

// Battery spring
export const batterySpring = {
  type: 'spring',
  stiffness: 60,
  damping: 15,
};

// Tooltip reveal
export const tooltipReveal = {
  initial: { opacity: 0, scale: 0.9, y: 6 },
  animate: { opacity: 1, scale: 1, y: 0, transition: springs.snappy },
  exit:    { opacity: 0, scale: 0.9, y: 6, transition: { duration: 0.12 } },
};

// Number counter — use with animate={{ value }} + onUpdate
export const counterTransition = { duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] };

// Sidebar item hover
export const sidebarItemHover = {
  x: 4,
  transition: springs.snappy,
};

// Ripple: used to trigger DOM animation class
export const rippleVariants = {
  idle: { scale: 0, opacity: 0 },
  active: { scale: 4, opacity: [0.6, 0], transition: { duration: 0.6, ease: 'easeOut' } },
};

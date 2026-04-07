// Cinematic event animations — triggered by world events

// REFUSAL — screen shake keyframes
export const refusalShake = {
  animate: {
    x: [0, -12, 12, -10, 10, -6, 6, 0],
    transition: { duration: 0.55, ease: 'easeInOut' },
  },
};

// DRONE LOSS — screen dim overlay
export const dronelossDim = {
  initial: { opacity: 0 },
  animate: { opacity: 0.45, transition: { duration: 0.8 } },
  exit:    { opacity: 0, transition: { duration: 1.5 } },
};

// CONSENSUS — green radial wave
export const consensusWave = {
  initial: { scale: 0.5, opacity: 0.9 },
  animate: { scale: 4, opacity: 0, transition: { duration: 1.2, ease: 'easeOut' } },
};

// LAST BREATH — cinematic fade in
export const lastBreathModal = {
  initial: { opacity: 0, scale: 0.88, filter: 'blur(12px)' },
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } },
  exit:    { opacity: 0, scale: 0.95, filter: 'blur(8px)', transition: { duration: 0.6 } },
};

// ALERT BANNER
export const bannerSlide = {
  initial: { y: -60, opacity: 0 },
  animate: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 400, damping: 28 } },
  exit:    { y: -60, opacity: 0, transition: { duration: 0.3 } },
};

// RED FLASH (for refusal)
export const redFlash = {
  animate: {
    backgroundColor: ['rgba(255,51,32,0)', 'rgba(255,51,32,0.18)', 'rgba(255,51,32,0)'],
    transition: { duration: 0.5 },
  },
};

// Event burst for particle system
export const eventBurst = {
  initial: { scale: 0, opacity: 1 },
  animate: { scale: 3.5, opacity: 0, transition: { duration: 0.8, ease: 'easeOut' } },
};

/**
 * adaptiveMotion.js
 * Animation configs that shift based on system threat/activity state.
 * Animations answer: WHY is it moving? WHAT does it communicate?
 */

// ── Global state accessor ─────────────────────────────────────────────────────
let _threatLevel = 0;
let _activityLevel = 'calm'; // 'calm' | 'active' | 'critical'

export function setAdaptiveState(threatLevel, activityLevel) {
  _threatLevel = threatLevel;
  _activityLevel = activityLevel;
}

// ── Duration scale: fast under pressure, calm under control ──────────────────
export function getDuration(base = 0.4) {
  if (_activityLevel === 'critical') return base * 0.45;
  if (_activityLevel === 'active')   return base * 0.7;
  return base;
}

// ── Spring physics: stiffer under alert, springy when calm ───────────────────
export function getSpring(base = { stiffness: 200, damping: 24 }) {
  if (_activityLevel === 'critical') {
    return { type: 'spring', stiffness: base.stiffness * 2.4, damping: base.damping * 0.6, mass: 0.7 };
  }
  if (_activityLevel === 'active') {
    return { type: 'spring', stiffness: base.stiffness * 1.5, damping: base.damping * 0.85 };
  }
  return { type: 'spring', stiffness: base.stiffness, damping: base.damping };
}

// ── Glow pulse: calm=soft, alert=bright, critical=flicker ────────────────────
export function getGlowAnimation(color = '#00d4ff') {
  if (_activityLevel === 'critical') {
    return {
      boxShadow: [
        `0 0 4px ${color}00`,
        `0 0 24px ${color}cc`,
        `0 0 4px ${color}00`,
        `0 0 18px ${color}99`,
        `0 0 4px ${color}00`,
      ],
      transition: { duration: 0.35, repeat: Infinity, ease: 'linear' },
    };
  }
  if (_activityLevel === 'active') {
    return {
      boxShadow: [`0 0 0 ${color}00`, `0 0 20px ${color}88`, `0 0 0 ${color}00`],
      transition: { duration: 0.9, repeat: Infinity },
    };
  }
  return {
    boxShadow: [`0 0 0 ${color}00`, `0 0 14px ${color}44`, `0 0 0 ${color}00`],
    transition: { duration: 2.5, repeat: Infinity },
  };
}

// ── Float animation: calm=slow drift, critical=tight tremor ──────────────────
export function getFloatAnimation(index = 0) {
  if (_activityLevel === 'critical') {
    const d = 1.5;
    return {
      y: [0, -1.5, 0.5, -1, 0],
      x: [0, 0.5, -0.5, 0],
      transition: { duration: d, ease: 'linear', repeat: Infinity, delay: index * 0.1 },
    };
  }
  if (_activityLevel === 'active') {
    return {
      y: [0, -3, 0],
      transition: { duration: 2.2 + index * 0.3, ease: 'easeInOut', repeat: Infinity, delay: index * 0.2 },
    };
  }
  return {
    y: [0, -4, 0],
    transition: { duration: 3.5 + index * 0.4, ease: 'easeInOut', repeat: Infinity, delay: index * 0.35 },
  };
}

// ── Text streaming speed: fast under pressure ────────────────────────────────
export function getStreamingSpeed() {
  if (_activityLevel === 'critical') return 4;
  if (_activityLevel === 'active')   return 10;
  return 18;
}

// ── Transition for UI elements ────────────────────────────────────────────────
export function getTransition(base = { duration: 0.4 }) {
  return { ...base, duration: getDuration(base.duration) };
}

// ── Particle speed multiplier ─────────────────────────────────────────────────
export function getParticleSpeedMultiplier() {
  if (_activityLevel === 'critical') return 2.8;
  if (_activityLevel === 'active')   return 1.6;
  return 1.0;
}

// ── Breathing animation period ────────────────────────────────────────────────
export function getBreathPeriod() {
  if (_activityLevel === 'critical') return 1.2;
  if (_activityLevel === 'active')   return 2.0;
  return 3.5;
}

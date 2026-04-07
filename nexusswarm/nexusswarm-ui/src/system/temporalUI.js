/**
 * temporalUI.js
 * Time-aware activity measurement. The UI "knows" how active the system is
 * and adjusts its energy level accordingly.
 *
 * calm   → slow, smooth, breathes
 * active → normal pace
 * critical → sharp, aggressive, fast
 */
import { create } from 'zustand';
import { setAdaptiveState } from '../animations/adaptiveMotion';

const CALM_THRESHOLD_MS   = 5000;   // no events → go calm after 5s
const ACTIVE_THRESHOLD    = 3;       // events in window → active
const CRITICAL_THRESHOLD  = 7;       // events in window → critical
const WINDOW_MS           = 3000;    // event count window

export const useTemporalStore = create((set, get) => ({
  activityLevel: 'calm', // 'calm' | 'active' | 'critical'
  eventRate: 0,           // events per second
  lastEventMs: null,
  eventWindow: [],        // timestamps of recent events

  // Call this on every new world tick with event count delta
  recordActivity: (newEventCount) => {
    const now = Date.now();
    const state = get();

    // Trim window
    const window = state.eventWindow.filter(t => now - t < WINDOW_MS);

    // Add new events
    const added = Math.max(0, newEventCount);
    for (let i = 0; i < added; i++) window.push(now);

    const rate = (window.length / WINDOW_MS) * 1000;
    const timeSinceLast = state.lastEventMs ? now - state.lastEventMs : Infinity;

    let activityLevel = 'calm';
    if (window.length >= CRITICAL_THRESHOLD) activityLevel = 'critical';
    else if (window.length >= ACTIVE_THRESHOLD) activityLevel = 'active';
    else if (timeSinceLast < CALM_THRESHOLD_MS) activityLevel = 'active';

    // Sync to adaptive motion system
    if (activityLevel !== state.activityLevel) {
      setAdaptiveState(0, activityLevel);
    }

    set({
      activityLevel,
      eventRate: Math.round(rate * 10) / 10,
      eventWindow: window,
      lastEventMs: added > 0 ? now : state.lastEventMs,
    });
  },

  // Use this in a timeout loop for natural decay
  decay: () => {
    const state = get();
    const now = Date.now();
    const window = state.eventWindow.filter(t => now - t < WINDOW_MS);
    const timeSinceLast = state.lastEventMs ? now - state.lastEventMs : Infinity;

    let activityLevel = 'calm';
    if (window.length >= CRITICAL_THRESHOLD) activityLevel = 'critical';
    else if (window.length >= ACTIVE_THRESHOLD) activityLevel = 'active';
    else if (timeSinceLast < CALM_THRESHOLD_MS) activityLevel = 'active';

    if (activityLevel !== state.activityLevel) {
      setAdaptiveState(0, activityLevel);
      set({ activityLevel, eventWindow: window });
    }
  },
}));

// ── CSS variable bridge ────────────────────────────────────────────────────────
// Inject CSS vars so pure CSS animations can adapt too
export function applyTemporalCSS(activityLevel) {
  const root = document.documentElement;
  if (activityLevel === 'critical') {
    root.style.setProperty('--anim-speed', '0.45');
    root.style.setProperty('--pulse-duration', '0.35s');
    root.style.setProperty('--glow-intensity', '1.8');
  } else if (activityLevel === 'active') {
    root.style.setProperty('--anim-speed', '0.7');
    root.style.setProperty('--pulse-duration', '0.9s');
    root.style.setProperty('--glow-intensity', '1.2');
  } else {
    root.style.setProperty('--anim-speed', '1');
    root.style.setProperty('--pulse-duration', '2.5s');
    root.style.setProperty('--glow-intensity', '0.7');
  }
}

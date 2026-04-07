import { create } from 'zustand';

export const useUIStore = create((set, get) => ({
  // Current active route
  currentRoute: 'dashboard',
  setRoute: (route) => set({ currentRoute: route }),

  // Sidebar
  sidebarCollapsed: false,
  toggleSidebar: () => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  // Screen FX state
  screenFX: {
    refusalShake: false,
    dronelossDim: false,
    consensusWave: false,
    redFlash: false,
  },
  triggerFX: (fxName, durationMs = 800) => {
    set(s => ({ screenFX: { ...s.screenFX, [fxName]: true } }));
    setTimeout(() => set(s => ({ screenFX: { ...s.screenFX, [fxName]: false } })), durationMs);
  },

  // Drone side-panel
  activeDronePanel: null,
  setActiveDronePanel: (id) => set({ activeDronePanel: id }),
  closeDronePanel: () => set({ activeDronePanel: null }),

  // Ripple event (map + global)
  rippleEvent: null,
  triggerRipple: (origin) => {
    set({ rippleEvent: { origin, id: Date.now() } });
    setTimeout(() => set({ rippleEvent: null }), 700);
  },

  // Simulation camera mode
  simCameraAuto: true,
  toggleSimCamera: () => set(s => ({ simCameraAuto: !s.simCameraAuto })),

  // Visual FX toggles (settings)
  fxToggles: {
    particles: true,
    scanlines: true,
    parallax: true,
    bloom: true,
  },
  toggleFX: (key) => set(s => ({
    fxToggles: { ...s.fxToggles, [key]: !s.fxToggles[key] }
  })),

  // System intelligence score (0–100)
  systemScore: 72,
  setSystemScore: (score) => set({ systemScore: Math.max(0, Math.min(100, score)) }),

  // Replay
  replayMode: false,
  replayCursor: 0,
  replaySpeed: 1,
  replaySnapshots: [],
  toggleReplayMode: () => set(s => ({ replayMode: !s.replayMode, replayCursor: 0 })),
  setReplayCursor: (t) => set({ replayCursor: t }),
  setReplaySpeed: (v) => set({ replaySpeed: v }),
  addSnapshot: (snapshot) => set(s => ({
    replaySnapshots: [...s.replaySnapshots.slice(-500), snapshot],
  })),
}));

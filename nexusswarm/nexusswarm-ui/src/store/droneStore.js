import { create } from 'zustand';

// Drone-focused slice with selective subscriptions for performance
export const useDroneStore = create((set, get) => ({
  // Mirrors worldStore.drones but isolated for drone-only consumers
  drones: {},
  droneHistory: {},
  activeLogs: {}, // per-drone extended log entries

  syncFromWorld: (drones, droneHistory) => {
    set({ drones, droneHistory });
  },

  // Push a log entry for a specific drone
  pushLog: (droneId, entry) => set(s => ({
    activeLogs: {
      ...s.activeLogs,
      [droneId]: [...(s.activeLogs[droneId] || []).slice(-50), { ...entry, ts: Date.now() }],
    }
  })),

  clearLogs: (droneId) => set(s => ({
    activeLogs: { ...s.activeLogs, [droneId]: [] },
  })),
}));

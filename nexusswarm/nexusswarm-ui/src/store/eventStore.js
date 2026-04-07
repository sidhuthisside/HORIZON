import { create } from 'zustand';

const MAX_EVENTS = 300;
const GRID_SIZE = 80;

export const useEventStore = create((set, get) => ({
  // Timeline buffer — last 300 events
  eventTimeline: [],

  // Heatmap: flat array of event counts per cell [80*80]
  heatmap: new Array(GRID_SIZE * GRID_SIZE).fill(0),

  // Peak value for normalization
  heatmapPeak: 1,

  // Coverage over time [{tick, coverage}]
  coverageSeries: [],

  // Threat over time [{tick, threatLevel}]
  threatSeries: [],

  // Battery history per drone [{tick, phantom, aegis, hermes, atlas}]
  batterySeries: [],

  pushEvents: (events, tick, coverage, threatLevel, drones) => {
    if (!events || events.length === 0 && tick === undefined) return;

    const ts = Date.now();
    const newEntries = (events || []).map(e => ({ ...e, tick, ts }));

    set(s => {
      // Update timeline
      const eventTimeline = [...s.eventTimeline, ...newEntries].slice(-MAX_EVENTS);

      // Update heatmap
      const heatmap = [...s.heatmap];
      newEntries.forEach(e => {
        if (e.position) {
          const [x, y] = e.position;
          const idx = y * GRID_SIZE + x;
          if (idx >= 0 && idx < heatmap.length) {
            heatmap[idx] = (heatmap[idx] || 0) + 1;
          }
        }
      });
      const heatmapPeak = Math.max(1, ...heatmap);

      // Time series
      const coverageSeries = [...s.coverageSeries, { tick, coverage }].slice(-120);
      const threatSeries   = [...s.threatSeries,   { tick, threatLevel }].slice(-120);

      const batteryEntry = { tick };
      if (drones) {
        Object.entries(drones).forEach(([id, d]) => {
          batteryEntry[id] = d.battery ?? 100;
        });
      }
      const batterySeries = [...s.batterySeries, batteryEntry].slice(-120);

      return { eventTimeline, heatmap, heatmapPeak, coverageSeries, threatSeries, batterySeries };
    });
  },

  clearHeatmap: () => set({ heatmap: new Array(GRID_SIZE * GRID_SIZE).fill(0), heatmapPeak: 1 }),
  clearAll: () => set({
    eventTimeline: [],
    heatmap: new Array(GRID_SIZE * GRID_SIZE).fill(0),
    heatmapPeak: 1,
    coverageSeries: [],
    threatSeries: [],
    batterySeries: [],
  }),
}));

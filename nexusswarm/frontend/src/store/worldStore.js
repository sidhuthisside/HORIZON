// NexusSwarm World Store — Zustand state + WebSocket subscriber
import { create } from 'zustand';

const WS_URL = 'ws://localhost:8000/ws';
const API_URL = 'http://localhost:8000';

let ws = null;
let reconnectTimer = null;

export const useWorldStore = create((set, get) => ({
  // Connection
  connected: false,
  tick: 0,

  // Grid
  grid: { width: 80, height: 80, cells: {} },

  // Drones
  drones: {
    phantom: { id: 'phantom', name: 'Phantom', role: 'Scout', position: [39, 39],
               heading: 'N', battery: 100, emotional_state: 'SEARCHING',
               last_reasoning: 'Initializing...', alive: true, confidence: 0.8,
               open_hypotheses: [] },
    aegis:   { id: 'aegis',   name: 'Aegis',   role: 'Guard',  position: [40, 39],
               heading: 'N', battery: 100, emotional_state: 'SEARCHING',
               last_reasoning: 'Monitoring...', alive: true, confidence: 0.85,
               open_hypotheses: [] },
    hermes:  { id: 'hermes',  name: 'Hermes',  role: 'Relay',  position: [39, 40],
               heading: 'N', battery: 100, emotional_state: 'SEARCHING',
               last_reasoning: 'Memory synthesis starting...', alive: true, confidence: 0.75,
               open_hypotheses: [] },
    atlas:   { id: 'atlas',   name: 'Atlas',   role: 'Rescue', position: [40, 40],
               heading: 'N', battery: 100, emotional_state: 'SEARCHING',
               last_reasoning: 'Calibrating sensors...', alive: true, confidence: 0.9,
               open_hypotheses: [] },
  },

  // Events
  events: [],
  missionLog: [],
  reasoningLog: [],
  disputes: [],
  votes: [],
  activeVote: null,
  negotiationState: null,

  // Twin
  twinFutures: {},
  trackingFuture: null,

  // Swarm memory
  swarmMemory: { inherited_hypotheses: [] },

  // UI state
  showTwin: true,
  showLastBreath: false,
  lastBreathData: null,
  banner: null,
  windDirection: 'NE',

  // Actions
  connect: () => {
    if (ws) return;
    ws = new WebSocket(WS_URL);
    ws.onopen = () => {
      set({ connected: true });
      console.log('[WS] Connected to World Engine');
    };
    ws.onmessage = (e) => {
      const raw = JSON.parse(e.data);
      console.log('WS received tick:', raw.tick);
      console.log('Grid exists:', !!raw.grid);
      console.log('Grid type:', typeof raw.grid);
      console.log('Grid length:', raw.grid?.length);
      console.log('First cell:', JSON.stringify(raw.grid?.[0]?.[0]));
      get()._processWorldUpdate(raw);
    };
    ws.onclose = () => {
      set({ connected: false });
      ws = null;
      // Reconnect after 2s
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => get().connect(), 2000);
    };
    ws.onerror = () => ws?.close();
  },

  _processWorldUpdate: (data) => {
    const prev = get();
    const updates = {
      tick: data.tick,
      grid: data.grid || prev.grid,
      events: data.events || prev.events,
      missionLog: data.mission_log || prev.missionLog,
      reasoningLog: data.reasoning_log || prev.reasoningLog,
      disputes: data.disputes || prev.disputes,
      votes: data.votes || prev.votes,
      activeVote: data.active_vote,
      negotiationState: data.negotiation_state,
      twinFutures: data.twin_futures || prev.twinFutures,
      swarmMemory: data.swarm_memory || prev.swarmMemory,
      windDirection: data.wind_direction || prev.windDirection,
    };

    // Drone state merge
    if (data.drones) {
      const updated = { ...prev.drones };
      for (const [id, state] of Object.entries(data.drones)) {
        updated[id] = { ...prev.drones[id], ...state };
      }
      updates.drones = updated;

      // Detect last breath events
      const newEvents = data.events || [];
      const lastBreathEvent = newEvents.find(e => e.type === 'last_breath');
      if (lastBreathEvent && !prev.showLastBreath) {
        updates.showLastBreath = true;
        updates.lastBreathData = lastBreathEvent;
        // Auto-hide after 8 seconds
        setTimeout(() => {
          useWorldStore.setState({ showLastBreath: false });
        }, 8000);
      }

      // Detect drone death for banner
      for (const [id, state] of Object.entries(updated)) {
        if (state.alive === false && prev.drones[id]?.alive !== false) {
          get().showBanner(`${state.name.toUpperCase()} has gone dark. Memory inherited.`);
        }
      }
    }

    // Track which future matches reality
    const futures = data.twin_futures || {};
    if (futures.a || futures.b || futures.c) {
      updates.trackingFuture = get()._matchFuture(data.drones, futures);
    }

    set(updates);
  },

  _matchFuture: (drones, futures) => {
    // Simplified: check if drones are spreading (Future A), converging (B), or split (C)
    if (!drones) return null;
    const positions = Object.values(drones).filter(d => d.alive).map(d => d.position);
    if (positions.length < 2) return 'A';
    const centroid = positions.reduce((acc, p) => [acc[0]+p[0], acc[1]+p[1]], [0,0]);
    centroid[0] /= positions.length;
    centroid[1] /= positions.length;
    const spread = positions.reduce((acc, p) =>
      acc + Math.sqrt((p[0]-centroid[0])**2 + (p[1]-centroid[1])**2), 0) / positions.length;
    if (spread > 15) return 'C';  // Wide split
    if (spread < 5)  return 'B';  // Converging
    return 'A';                   // Normal spreading
  },

  showBanner: (message) => {
    set({ banner: message });
    setTimeout(() => set({ banner: null }), 5000);
  },

  issueCommand: async (directive) => {
    await fetch(`${API_URL}/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ directive, sender: 'commander' })
    });
  },

  startSimulation: async () => {
    await fetch(`${API_URL}/start`, { method: 'POST' });
  },

  stressTest: async () => {
    await fetch('http://localhost:8002/inject', { method: 'POST' });
  },

  loadDemo: async () => {
    try {
      await fetch(`${API_URL}/demo_mode`, { method: 'POST' });
    } catch(e) {
      console.error(e);
    }
  },

  downloadAuditLog: async () => {
    const resp = await fetch(`${API_URL}/audit_log`);
    const data = await resp.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexusswarm_audit_t${get().tick}.json`;
    a.click();
  },

  toggleTwin: () => set(s => ({ showTwin: !s.showTwin })),
}));

window.useWorldStore = useWorldStore;
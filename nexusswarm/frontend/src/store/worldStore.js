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

  // Grid — stored as "x,y" keyed cell map for TheaterMap
  grid: {},

  // Drones — normalized shape: {id, name, role, x, y, battery, emotional_state,
  //   last_reasoning, confidence, active, alive, color, trail, gps_status}
  drones: {
    phantom: { id: 'phantom', name: 'Phantom', role: 'Scout', x: 39, y: 39,
               battery: 100, emotional_state: 'SEARCHING',
               last_reasoning: 'Initializing...', alive: true, active: true,
               confidence: 0.8, color: '#00d4ff', trail: [], gps_status: null },
    aegis:   { id: 'aegis',   name: 'Aegis',   role: 'Guard',  x: 40, y: 39,
               battery: 100, emotional_state: 'SEARCHING',
               last_reasoning: 'Monitoring...', alive: true, active: true,
               confidence: 0.85, color: '#ffaa00', trail: [], gps_status: null },
    hermes:  { id: 'hermes',  name: 'Hermes',  role: 'Relay',  x: 39, y: 40,
               battery: 100, emotional_state: 'SEARCHING',
               last_reasoning: 'Memory synthesis starting...', alive: true, active: true,
               confidence: 0.75, color: '#9988ff', trail: [], gps_status: null },
    atlas:   { id: 'atlas',   name: 'Atlas',   role: 'Rescue', x: 40, y: 40,
               battery: 100, emotional_state: 'SEARCHING',
               last_reasoning: 'Calibrating sensors...', alive: true, active: true,
               confidence: 0.9, color: '#00ff88', trail: [], gps_status: null },
  },

  // Events & logs
  events: [],
  missionLog: [],
  reasoningLog: [],
  disputes: [],
  votes: [],
  activeVote: null,

  // Wow moment state
  negotiationState: null,    // active_negotiation from backend
  activeRefusal: null,       // active_refusal from backend
  lastBreathActive: false,
  lastBreathDrone: null,
  lastBreathEvent: null,

  // Twin
  twinFutures: {},
  trackingFuture: null,

  // Swarm memory
  swarmMemory: { inherited_hypotheses: [] },
  hypotheses: [],

  // Survivors & trauma map
  survivors: {},
  traumaMap: null,

  // UI state
  showLastBreath: false,
  lastBreathData: null,
  banner: null,
  windDirection: 'NE',
  threatLevel: 0,
  missionComplete: false,

  // ── Actions ───────────────────────────────────────────────────────────
  connect: () => {
    if (ws) return;
    ws = new WebSocket(WS_URL);
    ws.onopen = () => {
      set({ connected: true });
      console.log('[WS] Connected to World Engine');
    };
    ws.onmessage = (event) => {
      const raw = JSON.parse(event.data);
      // Debug: Step 1 logging
      console.log('WS received tick:', raw.tick);
      console.log('Grid exists:', !!raw.grid);
      console.log('Grid type:', typeof raw.grid);
      console.log('Grid length:', raw.grid?.length);
      console.log('First cell:', JSON.stringify(raw.grid?.[0]?.[0]));
      console.log('Drones:', JSON.stringify(raw.drones));
      get()._processWorldUpdate(raw);
    };
    ws.onclose = () => {
      set({ connected: false });
      ws = null;
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => get().connect(), 2000);
    };
    ws.onerror = () => ws?.close();
  },

  _processWorldUpdate: (data) => {
    const prev = get();

    // ── Convert grid: 80×80 array → "x,y" keyed object ──────────────
    let newGrid = prev.grid;
    if (Array.isArray(data.grid)) {
      const cells = {};
      for (let y = 0; y < data.grid.length; y++) {
        const row = data.grid[y];
        if (!Array.isArray(row)) continue;
        for (let x = 0; x < row.length; x++) {
          const cell = row[x];
          if (!cell) continue;
          // Only include discovered cells for perf (undiscovered are near-black anyway)
          cells[`${x},${y}`] = cell;
        }
      }
      newGrid = cells;
    }

    // ── Normalize drones: backend {x,y,active} → store shape ─────────
    let updatedDrones = { ...prev.drones };
    if (data.drones) {
      for (const [id, d] of Object.entries(data.drones)) {
        updatedDrones[id] = {
          ...prev.drones[id],
          ...d,
          // Normalized helpers
          alive: d.active ?? d.alive ?? prev.drones[id]?.alive ?? true,
          gps_status: d.gps_status ?? prev.drones[id]?.gps_status ?? null,
        };
      }
    }

    // ── Detect last_breath event from event list ───────────────────────
    const newEvents = data.events || [];
    let lastBreathEvent = prev.lastBreathEvent;
    let showLastBreath = prev.showLastBreath;

    if (data.last_breath_active && !prev.lastBreathActive) {
      // Find the LAST_BREATH event data
      const lbEvt = newEvents.find(e => e.type === 'LAST_BREATH');
      if (lbEvt) {
        lastBreathEvent = lbEvt;
        showLastBreath = true;
        setTimeout(() => {
          useWorldStore.setState({ showLastBreath: false });
        }, 8000);
      }
    }

    // ── Detect drone going offline for banner ─────────────────────────
    if (data.drones) {
      for (const [id, d] of Object.entries(data.drones)) {
        const wasAlive = prev.drones[id]?.alive;
        const nowAlive = d.active ?? d.alive ?? true;
        if (wasAlive && !nowAlive) {
          const name = (d.name || id).toUpperCase();
          const hypotheses = lastBreathEvent?.hypotheses || [];
          get().showBanner(
            `${name} OFFLINE · Memory inherited by swarm · ${hypotheses.length} hypotheses transferred`
          );
        }
      }
    }

    // ── Track twin futures ─────────────────────────────────────────────
    const futures = data.twin_futures || {};
    let trackingFuture = prev.trackingFuture;
    if (futures.a || futures.b || futures.c) {
      trackingFuture = get()._matchFuture(updatedDrones, futures);
    }

    set({
      tick: data.tick ?? prev.tick,
      grid: newGrid,
      drones: updatedDrones,
      events: newEvents,
      missionLog: data.mission_log || prev.missionLog,
      reasoningLog: data.reasoning_log || prev.reasoningLog,
      disputes: data.disputes || prev.disputes,
      votes: data.votes || prev.votes,
      activeVote: data.active_vote ?? prev.activeVote,
      negotiationState: data.active_negotiation ?? prev.negotiationState,
      activeRefusal: data.active_refusal ?? prev.activeRefusal,
      lastBreathActive: data.last_breath_active ?? prev.lastBreathActive,
      lastBreathDrone: data.last_breath_drone ?? prev.lastBreathDrone,
      lastBreathEvent,
      showLastBreath,
      lastBreathData: lastBreathEvent,
      twinFutures: data.twin_futures || prev.twinFutures,
      trackingFuture,
      swarmMemory: data.swarm_memory || prev.swarmMemory,
      hypotheses: data.hypotheses || prev.hypotheses,
      survivors: data.survivors || prev.survivors,
      traumaMap: data.trauma_map ?? prev.traumaMap,
      windDirection: data.wind_direction || prev.windDirection,
      threatLevel: data.threat_level ?? prev.threatLevel,
      missionComplete: data.mission_complete ?? prev.missionComplete,
    });
  },

  _matchFuture: (drones, futures) => {
    if (!drones) return null;
    const positions = Object.values(drones)
      .filter(d => d.alive)
      .map(d => [d.x ?? 39, d.y ?? 39]);
    if (positions.length < 2) return 'A';
    const centroid = positions.reduce((acc, p) => [acc[0]+p[0], acc[1]+p[1]], [0,0]);
    centroid[0] /= positions.length;
    centroid[1] /= positions.length;
    const spread = positions.reduce((acc, p) =>
      acc + Math.sqrt((p[0]-centroid[0])**2 + (p[1]-centroid[1])**2), 0) / positions.length;
    if (spread > 15) return 'C';
    if (spread < 5)  return 'B';
    return 'A';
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
    try {
      const resp = await fetch(`${API_URL}/audit_log`);
      const data = await resp.json();
      return data;
    } catch(e) {
      console.error('Audit log fetch failed:', e);
      return [];
    }
  },

  verifyAuditLog: async () => {
    try {
      const resp = await fetch(`${API_URL}/audit_log/verify`);
      return await resp.json();
    } catch(e) {
      return { valid: false, error: String(e) };
    }
  },

  toggleTwin: () => set(s => ({ showTwin: !s.showTwin })),
  showTwin: true,
}));

window.useWorldStore = useWorldStore;
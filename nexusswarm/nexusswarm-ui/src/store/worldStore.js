import { create } from 'zustand';

const WS_URL = 'ws://localhost:8000/ws';
const API_URL = 'http://localhost:8000';

let ws = null;
let reconnectTimer = null;

export const useWorldStore = create((set, get) => ({
  // Connection
  connected: false,
  tick: 0,
  socket: null,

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
  
  droneHistory: {
    phantom: [], aegis: [], hermes: [], atlas: []
  },

  // Map Data
  survivors: {},

  // Events
  events: [],
  missionLog: [],
  reasoningLog: [],
  disputes: [],
  votes: [],
  activeVote: null,
  negotiationState: null,
  hypotheses: [],
  threatLevel: 0,
  coverage: 0,

  // Wow Moment specific states
  negotiationActive: false,
  negotiationData: null,
  refusalActive: false,
  refusalData: null,
  voteActive: false,
  voteData: null,
  lastBreathActive: false,
  lastBreathDrone: null,
  lastConfirmedSurvivor: null,
  missionComplete: false,
  missionStats: null,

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
  
  // Cinematic UI State
  missionStarted: false,
  heroComplete: false,
  expandedDrone: null,

  // Actions
  connect: () => {
    if (ws) return;
    ws = new WebSocket(WS_URL);
    ws.onopen = () => {
      set({ connected: true, socket: ws });
    };
    ws.onmessage = (e) => {
      const raw = JSON.parse(e.data);
      console.log('WS received tick:', raw.tick);
      console.log('Grid exists:', !!raw.grid);
      console.log('Grid type:', typeof raw.grid);
      console.log('Grid length:', raw.grid?.length);
      console.log('First cell:', JSON.stringify(raw.grid?.[0]?.[0]));

      const data = raw;
      if (data.drones && !window._loggedDrones) {
        console.log('Drones:', JSON.stringify(data.drones));
        window._loggedDrones = true;
      }
      
      const latestEvent = data.events?.[data.events.length - 1];
      if (latestEvent) {
        switch(latestEvent.type) {
          case 'NEGOTIATION_START':
            set({ negotiationActive: true, negotiationData: data.active_negotiation });
            break;
          case 'NEGOTIATION_RESOLVED':
            setTimeout(() => set({ negotiationActive: false }), 3000);
            break;
          case 'REFUSAL':
            set({ refusalActive: true, refusalData: data.active_refusal, voteActive: true, voteData: data.active_vote });
            break;
          case 'LAST_BREATH':
            set({ lastBreathActive: true, lastBreathDrone: latestEvent.drone, lastBreathData: latestEvent });
            break;
          case 'DRONE_OFFLINE':
            setTimeout(() => set({ lastBreathActive: false }), 8000);
            break;
          case 'SURVIVOR_CONFIRMED':
            set({ lastConfirmedSurvivor: latestEvent });
            break;
          case 'MISSION_COMPLETE':
            set({ missionComplete: true, missionStats: latestEvent });
            break;
        }
      }

      get()._processWorldUpdate(data);
    };
    ws.onclose = () => {
      set({ connected: false, socket: null });
      ws = null;
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => get().connect(), 2000);
    };
    ws.onerror = () => ws?.close();
  },

  _processWorldUpdate: (data) => {
    const prev = get();
    
    // Inlined Threat Level
    let threatLevel = 0;
    if (data.drones) {
      const criticalDrones = Object.values(data.drones)
        .filter(d => d.emotional_state === 'CRITICAL').length;
      if (criticalDrones > 0) threatLevel = Math.max(threatLevel, 1);
      if (criticalDrones > 1) threatLevel = Math.max(threatLevel, 2);
      if (data.events?.some(e => e.type === 'COLLAPSE')) threatLevel = 3;
    }

    // Inlined Coverage
    let coverage = prev.coverage;
    const gridObj = data.grid || prev.grid;
    if (gridObj) {
      let discoveredCount = 0;
      if (Array.isArray(gridObj)) {
        for (let y = 0; y < gridObj.length; y++) {
          for (let x = 0; x < (gridObj[y]?.length || 0); x++) {
            const cell = gridObj[y][x];
            if (cell.discovered || (cell.discovered_by && cell.discovered_by.length > 0)) {
              discoveredCount++;
            }
          }
        }
      } else if (gridObj.cells) {
        Object.values(gridObj.cells).forEach(cell => {
          if (cell.discovered_by && cell.discovered_by.length > 0) {
            discoveredCount++;
          }
        });
      }
      coverage = Math.round((discoveredCount / (80 * 80)) * 100);
    }

    const updates = {
      tick: data.tick || prev.tick,
      grid: data.grid || prev.grid,
      survivors: data.survivors || prev.survivors,
      events: data.events || prev.events,
      missionLog: data.mission_log || prev.missionLog,
      reasoningLog: data.reasoning_log || prev.reasoningLog,
      hypotheses: data.hypotheses || prev.hypotheses,
      disputes: data.disputes || prev.disputes,
      votes: data.votes || prev.votes,
      activeVote: data.active_vote,
      activeNegotiation: data.active_negotiation,
      activeRefusal: data.active_refusal,
      negotiationState: data.negotiation_state,
      twinFutures: data.twin_futures || prev.twinFutures,
      swarmMemory: data.swarm_memory || prev.swarmMemory,
      windDirection: data.wind_direction || prev.windDirection,
      threatLevel,
      coverage
    };

    const newHistory = { ...prev.droneHistory };
    if (data.drones) {
      const updated = { ...prev.drones };
      for (const [id, state] of Object.entries(data.drones)) {
        updated[id] = { ...prev.drones[id], ...state };
        if (!newHistory[id]) newHistory[id] = [];
        newHistory[id].push(updated[id].battery);
        if (newHistory[id].length > 30) newHistory[id].shift();
      }
      updates.drones = updated;
      updates.droneHistory = newHistory;

      const newEvents = data.events || [];
      const lastBreathEvent = newEvents.find(e => e.type === 'last_breath');
      if (lastBreathEvent && !prev.showLastBreath) {
        updates.showLastBreath = true;
        updates.lastBreathData = lastBreathEvent;
        setTimeout(() => {
          useWorldStore.setState({ showLastBreath: false });
        }, 8000);
      }

      for (const [id, state] of Object.entries(updated)) {
        if (state.alive === false && prev.drones[id]?.alive !== false) {
          get().showBanner(`${state.name?.toUpperCase() || id} has gone dark. Memory inherited.`);
        }
      }
    }

    if (Array.isArray(updates.grid) && Array.isArray(updates.grid[0])) {
      const prevIsArray = Array.isArray(prev.grid);
      updates.grid.forEach((row, y) =>
        row.forEach((cell, x) => {
          const prevCell = prevIsArray ? prev.grid[y]?.[x] : null;
          cell._dirty = !prevCell || JSON.stringify(prevCell) !== JSON.stringify(cell);
        })
      );
    }

    const futures = data.twin_futures || {};
    if (futures.a || futures.b || futures.c) {
      updates.trackingFuture = get()._matchFuture(data.drones, futures);
    }

    set(updates);
  },

  _matchFuture: (drones, futures) => {
    if (!drones) return null;
    const positions = Object.values(drones).filter(d => d.alive).map(d => d.position).filter(Boolean);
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
    try {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'command', directive }));
      } else {
        await fetch(`${API_URL}/command`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ directive, sender: 'commander' })
        });
      }
    } catch (e) {
      console.error(e);
    }
  },

  sendDirective: async (text) => {
    return get().issueCommand(text);
  },

  startSimulation: async () => {
    set({ missionStarted: true, heroComplete: true });
    try {
      await fetch(`${API_URL}/start`, { method: 'POST' });
    } catch (e) {}
  },

  stressTest: async () => {
    try {
      await fetch(`${API_URL}/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: "Move all drones to sector 0,0 immediately" })
      });
    } catch (e) {}
  },

  resetDemoState: () => {
    set({
      tick: 0,
      events: [],
      reasoningLog: [],
      negotiationActive: false,
      refusalActive: false,
      lastBreathActive: false,
      missionComplete: false,
      threatLevel: 0,
    });
  },

  loadDemo: async () => {
    try {
      get().resetDemoState();
      await fetch(`${API_URL}/demo_mode`, { method: 'POST' });
    } catch (e) { console.error(e); }
  },

  downloadAuditLog: async () => {
    try {
      const resp = await fetch(`${API_URL}/audit_log`);
      const data = await resp.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nexusswarm_audit_t${get().tick}.json`;
      a.click();
    } catch (e) { console.error(e); }
  },

  toggleTwin: () => set(s => ({ showTwin: !s.showTwin })),
}));

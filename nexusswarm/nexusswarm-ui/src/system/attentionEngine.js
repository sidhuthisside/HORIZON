/**
 * attentionEngine.js
 * Automatically guides user attention based on world events.
 * "What is the most important thing happening right now?"
 */
import { useUIStore } from '../store/uiStore';
import { useWorldStore } from '../store/worldStore';

// ── Attention event types ─────────────────────────────────────────────────────
export const ATTENTION_EVENTS = {
  SURVIVOR_DETECTED:   'survivor_detected',
  DRONE_CRITICAL:      'drone_critical',
  DIRECTIVE_REJECTED:  'directive_rejected',
  CONSENSUS_REACHED:   'consensus_reached',
  DRONE_LOST:          'drone_lost',
  LAST_BREATH:         'last_breath',
  NEGOTIATION_ACTIVE:  'negotiation_active',
  THREAT_SURGE:        'threat_surge',
};

// ── Focal region IDs (match component IDs in DOM) ─────────────────────────────
export const FOCUS_REGIONS = {
  MAP:      'theater-map',
  DRONES:   'drone-grid',
  FEED:     'reasoning-stream',
  TWIN:     'digital-twin',
  COMMAND:  'command-bar',
};

// ── Attention state (module-level for zero-overhead access) ──────────────────
let _activeRegion = null;
let _dimLevel = 0;
let _highlightTimeout = null;
let _listeners = new Set();

export function subscribeAttention(fn) {
  _listeners.add(fn);
  return () => _listeners.delete(fn);
}

function notifyListeners() {
  _listeners.forEach(fn => fn({ activeRegion: _activeRegion, dimLevel: _dimLevel }));
}

// ── Core: focus a region ──────────────────────────────────────────────────────
export function focusRegion(regionId, dimLevel = 0.15, durationMs = 3000) {
  clearTimeout(_highlightTimeout);
  _activeRegion = regionId;
  _dimLevel = dimLevel;
  notifyListeners();

  _highlightTimeout = setTimeout(() => {
    _activeRegion = null;
    _dimLevel = 0;
    notifyListeners();
  }, durationMs);
}

export function clearFocus() {
  clearTimeout(_highlightTimeout);
  _activeRegion = null;
  _dimLevel = 0;
  notifyListeners();
}

// ── Event → attention mapping ─────────────────────────────────────────────────
export function processAttentionEvent(type, payload = {}) {
  const ui = useUIStore.getState();

  switch (type) {
    case ATTENTION_EVENTS.SURVIVOR_DETECTED:
      // → focus map with green tint, then pulse feed
      focusRegion(FOCUS_REGIONS.MAP, 0.18, 4000);
      ui.triggerFX('consensusWave', 1000);
      break;

    case ATTENTION_EVENTS.DIRECTIVE_REJECTED:
    case ATTENTION_EVENTS.DRONE_CRITICAL:
      // → focus the reasoning feed + shake
      focusRegion(FOCUS_REGIONS.FEED, 0.2, 3500);
      ui.triggerFX('refusalShake', 600);
      ui.triggerFX('redFlash', 400);
      break;

    case ATTENTION_EVENTS.DRONE_LOST:
    case ATTENTION_EVENTS.LAST_BREATH:
      // → dim everything, focus drones
      focusRegion(FOCUS_REGIONS.DRONES, 0.3, 5000);
      ui.triggerFX('dronelossDim', 3000);
      break;

    case ATTENTION_EVENTS.CONSENSUS_REACHED:
      focusRegion(FOCUS_REGIONS.TWIN, 0.12, 2500);
      ui.triggerFX('consensusWave', 1200);
      break;

    case ATTENTION_EVENTS.NEGOTIATION_ACTIVE:
      focusRegion(FOCUS_REGIONS.FEED, 0.15, 3000);
      break;

    case ATTENTION_EVENTS.THREAT_SURGE:
      focusRegion(FOCUS_REGIONS.MAP, 0.22, 4000);
      break;

    default:
      break;
  }
}

// ── Passive scan: detect events from world state changes ──────────────────────
let _prevTickProcessed = -1;
let _prevThreat = 0;
let _prevAlive = 4;

export function scanWorldForAttention(worldState) {
  const { tick, events, drones, threatLevel } = worldState;
  if (tick === _prevTickProcessed) return;
  _prevTickProcessed = tick;

  const aliveNow = Object.values(drones || {}).filter(d => d.alive).length;

  // Drone loss
  if (aliveNow < _prevAlive) {
    processAttentionEvent(ATTENTION_EVENTS.DRONE_LOST);
  }
  _prevAlive = aliveNow;

  // Threat surge
  if (threatLevel > _prevThreat + 1) {
    processAttentionEvent(ATTENTION_EVENTS.THREAT_SURGE);
  }
  _prevThreat = threatLevel;

  // Event scan
  const recent = (events || []).slice(-3);
  recent.forEach(ev => {
    const type = ev.type?.toLowerCase() || '';
    const msg  = ev.message?.toLowerCase() || '';

    if (type === 'survivor' || msg.includes('survivor')) {
      processAttentionEvent(ATTENTION_EVENTS.SURVIVOR_DETECTED);
    } else if (type === 'refusal' || msg.includes('rejected')) {
      processAttentionEvent(ATTENTION_EVENTS.DIRECTIVE_REJECTED);
    } else if (type === 'last_breath' || msg.includes('last breath')) {
      processAttentionEvent(ATTENTION_EVENTS.LAST_BREATH);
    } else if (type === 'consensus' || msg.includes('consensus')) {
      processAttentionEvent(ATTENTION_EVENTS.CONSENSUS_REACHED);
    } else if (msg.includes('negotiation')) {
      processAttentionEvent(ATTENTION_EVENTS.NEGOTIATION_ACTIVE);
    }
  });

  // Critical drone state
  Object.values(drones || {}).forEach(drone => {
    if (drone.emotional_state === 'CRITICAL') {
      processAttentionEvent(ATTENTION_EVENTS.DRONE_CRITICAL);
    }
  });
}

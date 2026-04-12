import { useWorldStore } from '../store/worldStore';

// Emotional state → styling map (spec exact)
const EMOTIONAL_STYLES = {
  SEARCHING:  { background: '#111',    color: '#888' },
  ALERT:      { background: '#2a1800', color: '#ffaa00' },
  CRITICAL:   { background: '#2a0000', color: '#ff4444' },
  CONVERGING: { background: '#001a0d', color: '#00ff88' },
  RETURNING:  { background: '#001a22', color: '#00d4ff' },
  PROTESTING: { background: '#1a0d08', color: '#ff6644' },
  GRIEVING:   { background: '#0f0d22', color: '#9988ff' },
};

const DRONE_CONFIGS = {
  phantom: { color: '#00d4ff', label: 'PHANTOM' },
  aegis:   { color: '#ffaa00', label: 'AEGIS' },
  hermes:  { color: '#9988ff', label: 'HERMES' },
  atlas:   { color: '#00ff88', label: 'ATLAS' },
};

const DRONE_ORDER = ['phantom', 'aegis', 'hermes', 'atlas'];

// Individual Zustand selectors to avoid re-rendering all cards when one drone updates
const useDrone = (id) => useWorldStore(s => s.drones?.[id]);

function DroneCard({ id }) {
  const d = useDrone(id);
  if (!d) return null;

  const cfg = DRONE_CONFIGS[id];
  const battery = d.battery ?? 0;
  const batteryColor = battery > 50 ? '#00ff88' : battery > 20 ? '#ffaa00' : '#ff4444';
  const emotStyle = EMOTIONAL_STYLES[d.emotional_state] || EMOTIONAL_STYLES.SEARCHING;
  const isAlive = d.alive !== false && d.active !== false;

  const gps = d.gps_status;
  const gpsColor = (!gps || gps.gps_status === 'ACTIVE') ? '#00ff88' : '#ffaa00';
  const gpsDot = (!gps || gps.gps_status === 'ACTIVE') ? '●' : '●';
  const gpsText = !gps ? 'GPS: ACTIVE'
    : gps.gps_status === 'ACTIVE' ? 'GPS: ACTIVE'
    : `GPS: DENIED — DR ±${gps.error_radius ?? 0}m`;

  return (
    <div
      style={{
        borderRadius: 4,
        border: `1px solid ${cfg.color}22`,
        background: id === 'phantom' ? 'linear-gradient(135deg,#001a2a,#003a5a)'
          : id === 'aegis'   ? 'linear-gradient(135deg,#1a1000,#3a2800)'
          : id === 'hermes'  ? 'linear-gradient(135deg,#0a0818,#1a1535)'
          : 'linear-gradient(135deg,#001a0e,#003a20)',
        padding: 8,
        opacity: isAlive ? 1 : 0.4,
        filter: isAlive ? 'none' : 'grayscale(0.8)',
        transition: 'opacity 0.5s, filter 0.5s',
        animation: d.emotional_state === 'PROTESTING' ? 'protest-flash 1s infinite' : 'none',
      }}
    >
      {/* Name */}
      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 2,
                    textTransform: 'uppercase', color: cfg.color,
                    fontFamily: 'var(--font-hud)' }}>
        {d.name || cfg.label}
      </div>

      {/* Role */}
      <div style={{ fontSize: 9, letterSpacing: 3, color: 'var(--text-secondary)',
                    textTransform: 'uppercase', fontFamily: 'var(--font-hud)' }}>
        {d.role}
      </div>

      {/* Battery bar */}
      <div style={{ height: 4, background: '#111', borderRadius: 2, margin: '6px 0' }}>
        <div style={{
          height: '100%',
          width: `${Math.max(0, Math.min(100, battery))}%`,
          background: batteryColor,
          borderRadius: 2,
          transition: 'width 0.6s ease, background 0.3s ease',
        }} />
      </div>
      <span style={{ fontSize: 10, color: batteryColor, fontFamily: 'var(--font-mono)' }}>
        ⚡ {Math.round(battery)}%
      </span>

      {/* Emotional state badge */}
      <div style={{
        ...emotStyle,
        fontSize: 9,
        letterSpacing: 2,
        padding: '2px 6px',
        borderRadius: 2,
        textTransform: 'uppercase',
        fontWeight: 600,
        display: 'inline-block',
        marginTop: 4,
        fontFamily: 'var(--font-hud)',
        animation: d.emotional_state === 'CRITICAL' ? 'blink 0.5s infinite' : 'none',
      }}>
        {d.emotional_state || 'SEARCHING'}
      </div>

      {/* Position */}
      <div style={{ fontSize: 10, color: 'var(--text-secondary)',
                    fontFamily: 'var(--font-mono)', marginTop: 4 }}>
        POS: [{d.x ?? '?'},{d.y ?? '?'}]
      </div>

      {/* GPS status */}
      <div style={{ fontSize: 9, color: gpsColor, fontFamily: 'var(--font-mono)',
                    marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ fontSize: 7 }}>{gpsDot}</span>
        {gpsText}
      </div>

      {/* Hypotheses badge */}
      {d.open_hypotheses?.length > 0 && (
        <div style={{ fontSize: 9, color: '#9988ff', marginTop: 4 }}>
          ⬡ {d.open_hypotheses.length} hypothesis
        </div>
      )}
    </div>
  );
}

export default function DroneTelemetry() {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      gap: 6,
      padding: 8,
      alignContent: 'start',
    }}>
      {DRONE_ORDER.map(id => (
        <DroneCard key={id} id={id} />
      ))}
    </div>
  );
}

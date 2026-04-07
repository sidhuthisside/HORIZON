import { useWorldStore } from '../store/worldStore';

const DRONE_COLORS = {
  phantom: 'var(--phantom-cyan)',
  aegis:   'var(--aegis-amber)',
  hermes:  'var(--hermes-purple)',
  atlas:   'var(--atlas-green)',
};

const DRONE_ORDER = ['phantom', 'aegis', 'hermes', 'atlas'];

export default function DroneTelemetry() {
  const drones = useWorldStore(s => s.drones);

  return (
    <div className="drone-grid">
      {DRONE_ORDER.map(id => {
        const d = drones[id];
        if (!d) return null;
        const color = DRONE_COLORS[id];
        const batColor = d.battery > 50 ? 'var(--atlas-green)' :
                         d.battery > 20 ? 'var(--aegis-amber)' : 'var(--red-alert)';
        return (
          <div key={id}
               className={`drone-card ${id} ${d.emotional_state === 'PROTESTING' ? 'protesting' : ''} ${!d.alive ? 'dead' : ''}`}>
            <div className="drone-name" style={{ color }}>{d.name}</div>
            <div className="drone-role">{d.role}</div>
            <div className="battery-bar">
              <div className="battery-fill"
                   style={{ width: `${d.battery}%`, background: batColor }} />
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
              ⚡ {Math.round(d.battery)}% · [{d.position?.[0] ?? '?'},{d.position?.[1] ?? '?'}]
            </div>
            <div className={`emotional-badge ${d.emotional_state}`}>
              {d.emotional_state}
            </div>
            {d.open_hypotheses?.length > 0 && (
              <div style={{ fontSize: '9px', color: 'var(--hermes-purple)', marginTop: 4 }}>
                ⬡ {d.open_hypotheses.length} hypothesis
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

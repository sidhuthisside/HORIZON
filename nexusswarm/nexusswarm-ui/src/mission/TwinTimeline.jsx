import { useWorldStore } from '../store/worldStore';

export default function TwinTimeline() {
  const { twinFutures, trackingFuture, showTwin } = useWorldStore();

  if (!showTwin) return null;

  const futures = [
    { id: 'A', key: 'a', label: 'Current Trajectory', color: 'A' },
    { id: 'B', key: 'b', label: 'Converge on Signal', color: 'B' },
    { id: 'C', key: 'c', label: 'Split Formation',    color: 'C' },
  ];

  return (
    <div className="twin-timeline">
      {futures.map(({ id, key, label, color }) => {
        const data = twinFutures[key] || {};
        const isTracking = trackingFuture === id;
        const t10 = data.t10 || {};
        const t20 = data.t20 || {};
        const t30 = data.t30 || {};
        const rescueProb = Math.round((t30.survivor_rescue_probability || 0) * 100);
        const risk = t20.risk || 'UNKNOWN';

        return (
          <div key={id} className={`future-card ${isTracking ? 'tracking' : ''}`}>
            <div className={`future-label ${color}`}>FUTURE {id}</div>
            <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{label}</div>

            <div className="future-metric">
              <span>Rescue Prob</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: `var(--${color === 'A' ? 'phantom-cyan' : color === 'B' ? 'atlas-green' : 'aegis-amber'})` }}>
                {rescueProb}%
              </span>
            </div>
            <div className="metric-bar">
              <div className={`metric-fill ${color}`} style={{ width: `${rescueProb}%` }} />
            </div>

            {[['T+10', t10], ['T+20', t20], ['T+30', t30]].map(([label, d]) => (
              <div key={label} className="future-metric" style={{ marginTop: 2 }}>
                <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>
                  {Math.round(d.avg_battery || 0)}% bat
                </span>
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          marginTop: 4 }}>
              <span className={`risk-badge ${risk}`}>{risk}</span>
              {isTracking && (
                <span className="tracking-badge">● TRACKING</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

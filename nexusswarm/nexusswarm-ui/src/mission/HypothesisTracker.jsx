import { useWorldStore } from '../store/worldStore';

export default function HypothesisTracker() {
  const swarmMemory = useWorldStore(s => s.swarmMemory);
  const drones = useWorldStore(s => s.drones);

  // Gather all hypotheses from drones + inherited
  const allHypotheses = [];

  for (const [id, drone] of Object.entries(drones)) {
    (drone.open_hypotheses || []).forEach(h => {
      allHypotheses.push({ ...h, drone: id, status: h.status || 'OPEN', inherited: false });
    });
  }

  (swarmMemory?.inherited_hypotheses || []).forEach(h => {
    if (!allHypotheses.find(x => x.claim === h.claim)) {
      allHypotheses.push({ ...h, status: 'INHERITED', inherited: true });
    }
  });

  return (
    <div className="hypothesis-list">
      <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, letterSpacing: 2,
                    color: 'var(--text-muted)', textTransform: 'uppercase',
                    marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid var(--border-dim)' }}>
        ⬡ Open Hypotheses ({allHypotheses.length})
      </div>
      {allHypotheses.length === 0 && (
        <div style={{ color: 'var(--text-muted)', fontSize: 11, fontStyle: 'italic' }}>
          No open hypotheses yet...
        </div>
      )}
      {allHypotheses.map((h, i) => (
        <div key={i} className={`hypothesis-card ${h.inherited ? 'inherited' : ''}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="hyp-origin">
              [{(h.drone || h.inherited_from || '?').toUpperCase()}·T={h.tick ?? '?'}]
            </span>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              {h.inherited && <span className="inherited-badge">INHERITED</span>}
              <span className={`hyp-status ${h.status}`}>{h.status}</span>
            </div>
          </div>
          <div className="hyp-claim">{h.claim}</div>
          {h.assigned_to && (
            <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>
              → {h.assigned_to}
            </div>
          )}
          {h.confidence !== undefined && (
            <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>
              conf: {(h.confidence * 100).toFixed(0)}%
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

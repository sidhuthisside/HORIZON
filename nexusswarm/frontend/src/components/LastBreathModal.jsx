import { useWorldStore } from '../store/worldStore';

export default function LastBreathModal() {
  const { showLastBreath, lastBreathData } = useWorldStore();

  if (!showLastBreath || !lastBreathData) return null;

  const lb = lastBreathData.last_breath || lastBreathData;
  const droneId = lastBreathData.drone || 'hermes';
  const droneName = droneId.charAt(0).toUpperCase() + droneId.slice(1);
  const hypotheses = lb.open_hypotheses || [];
  const assignments = lb.task_assignments || {};

  return (
    <div className="last-breath-overlay">
      <div className="last-breath-panel">
        <div className="lb-header">⚡ {droneName.toUpperCase()}</div>
        <div className="lb-subtitle">FINAL BROADCAST · MEMORY TRANSFER</div>

        {hypotheses.length > 0 && (
          <div className="lb-hypotheses">
            <div style={{ fontSize: '10px', letterSpacing: 2, textTransform: 'uppercase',
                          color: 'var(--text-muted)', marginBottom: 8 }}>
              Open Hypotheses — Being Transferred
            </div>
            {hypotheses.map((h, i) => (
              <div key={i} className="lb-hypothesis">
                <span style={{ color: 'var(--atlas-green)', minWidth: 20 }}>
                  H{i+1}
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {h.claim || h}
                </span>
              </div>
            ))}
          </div>
        )}

        {Object.keys(assignments).length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: '10px', letterSpacing: 2, textTransform: 'uppercase',
                          color: 'var(--text-muted)', marginBottom: 8 }}>
              Task Assignments
            </div>
            {Object.entries(assignments).map(([drone, task]) => (
              <div key={drone} style={{ display: 'flex', gap: 8, marginBottom: 4,
                                        fontSize: 11, color: 'var(--text-secondary)' }}>
                <span style={{ color: 'var(--phantom-cyan)', minWidth: 70,
                               fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
                  {drone.toUpperCase()}
                </span>
                <span>{task}</span>
              </div>
            ))}
          </div>
        )}

        {lb.risk_if_incomplete && (
          <div style={{ padding: '8px', background: 'rgba(255,51,32,0.08)',
                        border: '1px solid rgba(255,51,32,0.2)', borderRadius: 4,
                        fontSize: 11, color: 'var(--red-alert)', marginBottom: 12 }}>
            ⚠ Risk if incomplete: {lb.risk_if_incomplete}
          </div>
        )}

        <div className="lb-farewell">
          "{lb.farewell || `The swarm must continue. — ${droneName}`}"
        </div>

        <div style={{ textAlign: 'center', marginTop: 12, fontSize: 10,
                      color: 'var(--text-muted)', letterSpacing: 2 }}>
          SWARM INHERITING MEMORY · AUTO-CLOSING IN 8s
        </div>
      </div>
    </div>
  );
}

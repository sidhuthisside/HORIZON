import { useState } from 'react';
import { useWorldStore } from '../store/worldStore';

const GHOST_TEXTS = [
  'Send Phantom to northern edge...',
  'All drones converge on sector 7...',
  'Prioritize survivor at [24, 31]...',
  'Recall Hermes to base...',
  'Scout sector 5 perimeter first...',
];

const DRONE_COLORS = {
  phantom: '#00d4ff', aegis: '#ffaa00', hermes: '#9988ff', atlas: '#00ff88',
};

function AuditModal({ entries, onClose, verified }) {
  return (
    <div className="audit-modal-overlay" onClick={onClose}>
      <div className="audit-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontFamily: 'var(--font-hud)', fontSize: 14, fontWeight: 700,
                        letterSpacing: 3, color: 'var(--phantom-cyan)' }}>
            ⛓ AUDIT LOG — {entries.length} ENTRIES
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span style={{
              fontSize: 11,
              color: verified?.valid ? 'var(--atlas-green)' : 'var(--red-alert)',
              fontFamily: 'var(--font-mono)',
            }}>
              {verified?.valid ? '✓ CHAIN VERIFIED' : '✗ CHAIN TAMPERED'}
            </span>
            <button onClick={onClose} style={{
              background: 'none', border: '1px solid var(--border-dim)',
              color: 'var(--text-secondary)', borderRadius: 4,
              padding: '4px 10px', cursor: 'pointer', fontFamily: 'var(--font-mono)',
              fontSize: 11,
            }}>✕</button>
          </div>
        </div>

        {/* Entries */}
        <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {entries.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
                          fontSize: 11, textAlign: 'center', padding: 20 }}>
              No audit entries yet. Start the demo to generate log.
            </div>
          ) : (
            entries.map((e, i) => {
              const dColor = DRONE_COLORS[e.drone] || 'var(--text-secondary)';
              return (
                <div key={i} className="audit-entry" style={{ borderLeftColor: dColor }}>
                  <span style={{ color: 'var(--text-muted)', width: 48, flexShrink: 0 }}>
                    T={String(e.tick).padStart(3, '0')}
                  </span>
                  <span style={{ color: dColor, width: 72, flexShrink: 0,
                                 fontWeight: 700, letterSpacing: 1 }}>
                    {(e.drone || '').toUpperCase()}
                  </span>
                  <span style={{ color: 'var(--aegis-amber)', width: 180, flexShrink: 0,
                                 fontSize: 10 }}>
                    {e.action}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', flex: 1,
                                 overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {e.reasoning}
                  </span>
                  <span className="hash-badge">{e.hash}</span>
                  <span className="verified-badge">✓ VERIFIED</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default function MissionCommander() {
  const [directive, setDirective] = useState('');
  const [ghostIdx, setGhostIdx] = useState(0);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [auditEntries, setAuditEntries] = useState([]);
  const [auditVerified, setAuditVerified] = useState(null);

  const { issueCommand, startSimulation, stressTest, loadDemo,
          downloadAuditLog, verifyAuditLog, toggleTwin } = useWorldStore();

  const handleSend = async () => {
    if (!directive.trim()) return;
    await issueCommand(directive);
    setDirective('');
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  const handleAuditLog = async () => {
    const [entries, verified] = await Promise.all([
      downloadAuditLog(),
      verifyAuditLog(),
    ]);
    setAuditEntries(entries || []);
    setAuditVerified(verified);
    setShowAuditModal(true);
  };

  return (
    <div className="commander-panel">
      <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, letterSpacing: 2,
                    color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
        Issue Directive to Swarm
      </div>
      <input
        className="directive-input"
        value={directive}
        onChange={e => setDirective(e.target.value)}
        onKeyDown={handleKey}
        placeholder={GHOST_TEXTS[ghostIdx % GHOST_TEXTS.length]}
        onFocus={() => setGhostIdx(i => i + 1)}
      />
      <div className="cmd-buttons">
        <button className="cmd-btn primary" onClick={handleSend}>
          ▶ ISSUE DIRECTIVE
        </button>
        <button className="cmd-btn" onClick={startSimulation}>
          ▶ START SIM
        </button>
        <button className="cmd-btn" onClick={loadDemo}>
          ⬛ DEMO MODE
        </button>
        <button className="cmd-btn danger" onClick={stressTest}>
          ⚡ STRESS TEST
        </button>
        <button className="cmd-btn" onClick={toggleTwin}>
          ◈ TWIN VIEW
        </button>
        <button className="cmd-btn" onClick={handleAuditLog}>
          ⛓ AUDIT LOG
        </button>
      </div>
      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
                    borderTop: '1px solid var(--border-dim)', paddingTop: 6 }}>
        COMMANDER → Directives assessed for risk. Drones may refuse dangerous orders.
      </div>

      {showAuditModal && (
        <AuditModal
          entries={auditEntries}
          verified={auditVerified}
          onClose={() => setShowAuditModal(false)}
        />
      )}
    </div>
  );
}

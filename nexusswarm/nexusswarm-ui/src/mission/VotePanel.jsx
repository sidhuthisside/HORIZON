import { useWorldStore } from '../store/worldStore';

const DRONE_COLORS = {
  phantom: 'var(--phantom-cyan)',
  aegis:   'var(--aegis-amber)',
  hermes:  'var(--hermes-purple)',
  atlas:   'var(--atlas-green)',
};

export default function VotePanel() {
  const activeVote = useWorldStore(s => s.activeVote);
  const drones = useWorldStore(s => s.drones);

  if (!activeVote) return null;

  const aliveDrones = Object.keys(drones).filter(id => drones[id]?.alive);

  return (
    <div className="vote-overlay">
      <div className="vote-panel">
        <div className="vote-title">⚖ SWARM VOTE ACTIVE</div>
        <div className="vote-question">{activeVote.question}</div>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center', marginBottom: 12 }}>
          Initiated by {activeVote.initiator?.toUpperCase()} · Tick {activeVote.tick}
        </div>
        <div className="vote-rows">
          {aliveDrones.map(id => {
            const voteData = activeVote.votes?.[id];
            const voteVal = voteData && typeof voteData === 'object' ? voteData.vote : voteData;
            const voteReason = voteData && typeof voteData === 'object' ? voteData.reason : null;
            return (
              <div key={id} className="vote-row" title={voteReason || ''}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%',
                                background: DRONE_COLORS[id] }} />
                  <span style={{ fontFamily: 'var(--font-hud)', letterSpacing: 1 }}>
                    {drones[id]?.name}
                  </span>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                    {drones[id]?.role}
                  </span>
                </div>
                <div className={`vote-status ${voteVal || 'pending'}`}>
                  {voteVal || '···'}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 12, padding: '8px', background: 'rgba(0,0,0,0.3)',
                      borderRadius: 'var(--border-radius)', fontSize: '10px',
                      color: 'var(--text-muted)', textAlign: 'center' }}>
          Majority rules · Tie → status quo · 6 second window
        </div>
      </div>
    </div>
  );
}

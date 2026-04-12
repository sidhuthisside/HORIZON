import { useEffect, useRef } from 'react';
import { useWorldStore } from '../store/worldStore';

const DRONE_COLORS = {
  phantom: '#00d4ff',
  aegis:   '#ffaa00',
  hermes:  '#9988ff',
  atlas:   '#00ff88',
};

const DRONE_ORDER = ['phantom', 'aegis', 'hermes', 'atlas'];

export default function VotePanel() {
  const activeVote = useWorldStore(s => s.activeVote);
  const tick = useWorldStore(s => s.tick);
  const drones = useWorldStore(s => s.drones);
  const barRef = useRef(null);

  const VOTE_DURATION = 15; // seconds

  useEffect(() => {
    if (!activeVote || !barRef.current) return;
    // Animate countdown bar
    const startTick = activeVote.start_tick ?? tick;
    const elapsed = tick - startTick;
    const pct = Math.max(0, 100 - (elapsed / activeVote.duration ?? VOTE_DURATION) * 100);
    if (barRef.current) {
      barRef.current.style.width = `${pct}%`;
    }
  }, [activeVote, tick]);

  if (!activeVote) return null;

  const status = activeVote.status;
  const isResolved = status === 'RESOLVED';
  const outcome = activeVote.outcome;

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(2,4,8,0.85)',
      zIndex: 100,
      backdropFilter: 'blur(3px)',
      animation: 'fade-in 0.4s ease-out',
    }}>
      <div style={{
        background: '#0c1420',
        border: `1px solid ${isResolved
          ? (outcome?.includes('UPHELD') ? '#ff4444' : '#00ff88')
          : '#ffaa00'}`,
        borderRadius: 8,
        padding: 24,
        minWidth: 360,
        boxShadow: `0 0 40px ${isResolved ? 'rgba(255,68,68,0.15)' : 'rgba(255,170,0,0.2)'}`,
        transition: 'border-color 0.5s, box-shadow 0.5s',
      }}>
        {/* Title */}
        <div style={{
          fontFamily: 'var(--font-hud)',
          fontSize: 15,
          fontWeight: 700,
          letterSpacing: 3,
          textTransform: 'uppercase',
          color: '#ffaa00',
          textAlign: 'center',
          marginBottom: 8,
        }}>
          ⚖ SWARM VOTE {isResolved ? '— ' + (outcome || 'RESOLVED') : 'ACTIVE'}
        </div>

        {/* Subject */}
        <div style={{ color: 'var(--text-secondary)', textAlign: 'center',
                      marginBottom: 16, fontSize: 12 }}>
          {activeVote.subject || activeVote.question || 'Swarm decision required'}
        </div>

        {/* Countdown bar */}
        {!isResolved && (
          <div style={{ height: 3, background: '#1a2535', borderRadius: 2,
                        marginBottom: 16, overflow: 'hidden' }}>
            <div ref={barRef} style={{
              height: '100%',
              width: '100%',
              background: '#ffaa00',
              borderRadius: 2,
              transition: 'width 1s linear',
            }} />
          </div>
        )}

        {/* Vote rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {DRONE_ORDER.map(id => {
            const d = drones[id];
            if (!d) return null;
            const voteData = activeVote.votes?.[id];
            const voteVal = voteData && typeof voteData === 'object' ? voteData.vote : voteData;
            const voteReason = voteData && typeof voteData === 'object' ? voteData.reason : null;
            const voteColor = voteVal === 'YES' ? '#00ff88'
              : voteVal === 'NO' ? '#ff4444'
              : voteVal === 'ABSTAIN' ? '#7a8fa8'
              : '#3a4a5a';

            return (
              <div key={id} title={voteReason || ''}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  background: 'rgba(0,0,0,0.3)',
                  borderRadius: 4,
                  border: '1px solid #1a2535',
                  animation: voteVal ? 'slide-in 0.3s ease-out' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%',
                                background: DRONE_COLORS[id] }} />
                  <span style={{ fontFamily: 'var(--font-hud)', letterSpacing: 1,
                                 fontSize: 13 }}>
                    {d.name || id}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {d.role}
                  </span>
                </div>
                <div style={{
                  fontWeight: 700,
                  fontSize: 13,
                  letterSpacing: 1,
                  color: voteColor,
                  animation: !voteVal ? 'pulse-text 1s infinite' : 'none',
                }}>
                  {voteVal || '···'}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 12, padding: '8px', background: 'rgba(0,0,0,0.3)',
                      borderRadius: 4, fontSize: 10,
                      color: 'var(--text-muted)', textAlign: 'center' }}>
          Majority rules · Tie → status quo · {VOTE_DURATION}s window
        </div>
      </div>
    </div>
  );
}

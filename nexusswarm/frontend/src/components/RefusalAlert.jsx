import { useEffect, useState } from 'react';
import { useWorldStore } from '../store/worldStore';

export default function RefusalAlert() {
  const activeRefusal = useWorldStore(s => s.activeRefusal);
  const activeVote = useWorldStore(s => s.activeVote);
  const [visible, setVisible] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (activeRefusal && activeRefusal.status === 'ACTIVE') {
      // Screen flash effect
      setFlash(true);
      setTimeout(() => setFlash(false), 700);
      setVisible(true);
    } else if (!activeRefusal || activeRefusal.status !== 'ACTIVE') {
      const t = setTimeout(() => setVisible(false), 500);
      return () => clearTimeout(t);
    }
  }, [activeRefusal]);

  if (!visible) return null;

  const ref = activeRefusal;
  const votes = activeVote?.votes || {};
  const voteCount = Object.keys(votes).length;
  const totalDrones = 4;

  // Vote dots
  const dots = Array.from({ length: totalDrones }).map((_, i) => (
    i < voteCount ? '●' : '○'
  )).join('');

  return (
    <>
      {/* Full-screen flash */}
      {flash && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(255,60,40,0.18)',
          zIndex: 9999,
          pointerEvents: 'none',
          animation: 'refusal-flash 0.7s ease-out forwards',
        }} />
      )}

      {/* Slide-in panel from right */}
      <div style={{
        position: 'fixed',
        top: 80,
        right: 0,
        zIndex: 500,
        width: 380,
        animation: visible ? 'slide-in-right 0.4s cubic-bezier(0.25,0.46,0.45,0.94)' : 'slide-out-right 0.5s ease-in forwards',
      }}>
        <div style={{
          background: '#0c1420',
          border: '1px solid #ff3320',
          borderLeft: '4px solid #ff3320',
          borderRadius: '8px 0 0 8px',
          overflow: 'hidden',
          boxShadow: '0 0 40px rgba(255,51,32,0.2), -4px 0 20px rgba(255,51,32,0.15)',
        }}>
          {/* Header */}
          <div style={{
            background: 'rgba(255,51,32,0.12)',
            padding: '8px 16px',
            borderBottom: '1px solid rgba(255,51,32,0.3)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span style={{
              fontFamily: 'var(--font-hud)',
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 3,
              color: '#ff3320',
              textTransform: 'uppercase',
            }}>
              ✕ DIRECTIVE REJECTED
            </span>
            <span style={{ fontSize: 10, color: '#555', fontFamily: 'var(--font-mono)' }}>
              [{(ref.drone || '').toUpperCase()} · GUARD]
            </span>
          </div>

          <div style={{ padding: '12px 16px' }}>
            {/* Refused directive */}
            <div style={{ fontSize: 10, color: '#7a8fa8', marginBottom: 4,
                          fontFamily: 'var(--font-mono)', textTransform: 'uppercase',
                          letterSpacing: 1 }}>
              Refused:
            </div>
            <div style={{
              fontSize: 12,
              color: '#ff6644',
              fontFamily: 'var(--font-mono)',
              marginBottom: 12,
              padding: '6px 10px',
              background: 'rgba(255,51,32,0.08)',
              borderRadius: 3,
              borderLeft: '2px solid #ff3320',
            }}>
              "{ref.directive}"
            </div>

            {/* Reason */}
            <div style={{ fontSize: 10, color: '#7a8fa8', marginBottom: 4,
                          fontFamily: 'var(--font-mono)', textTransform: 'uppercase',
                          letterSpacing: 1 }}>
              Reason:
            </div>
            <div style={{ fontSize: 11, color: '#aab0c0', lineHeight: 1.6,
                          fontFamily: 'var(--font-mono)', marginBottom: 12 }}>
              {ref.reason}
            </div>

            {/* Alternative */}
            <div style={{ fontSize: 10, color: '#7a8fa8', marginBottom: 4,
                          fontFamily: 'var(--font-mono)', textTransform: 'uppercase',
                          letterSpacing: 1 }}>
              Alternative:
            </div>
            <div style={{ fontSize: 11, color: '#00ff88', lineHeight: 1.6,
                          fontFamily: 'var(--font-mono)', marginBottom: 12,
                          borderLeft: '2px solid #00ff88', paddingLeft: 8 }}>
              {ref.alternative}
            </div>

            {/* Vote status */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 10px',
              background: 'rgba(255,170,0,0.08)',
              border: '1px solid rgba(255,170,0,0.3)',
              borderRadius: 3,
              fontSize: 11,
              fontFamily: 'var(--font-mono)',
            }}>
              <span style={{ color: '#ffaa00', letterSpacing: 1 }}>VOTE TRIGGERED</span>
              <span style={{ color: '#ffaa00', letterSpacing: 2, fontSize: 13 }}>
                {dots}
              </span>
              <span style={{ color: '#555' }}>{voteCount} of {totalDrones} voted</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

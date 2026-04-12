import { useEffect, useRef, useState } from 'react';
import { useWorldStore } from '../store/worldStore';

export default function NegotiationArena() {
  const negotiationState = useWorldStore(s => s.negotiationState);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (negotiationState) {
      setVisible(true);
    } else {
      const t = setTimeout(() => setVisible(false), 600);
      return () => clearTimeout(t);
    }
  }, [negotiationState]);

  if (!visible || !negotiationState) return null;

  const neg = negotiationState;
  const isResolved = neg.status === 'RESOLVED';
  const compromise = neg.compromise;
  const currentRound = neg.rounds?.[neg.rounds.length - 1] || {};
  const roundNum = neg.round || 1;

  const borderColor = isResolved ? '#00ff88' : '#ffaa00';
  const shadowColor = isResolved ? 'rgba(0,255,136,0.2)' : 'rgba(255,170,0,0.15)';

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      marginBottom: 12,
      animation: visible ? 'slide-up 0.4s cubic-bezier(0.25,0.46,0.45,0.94)' : 'none',
    }}>
      <div style={{
        background: '#0c1420',
        border: `1px solid ${borderColor}`,
        borderRadius: 6,
        overflow: 'hidden',
        boxShadow: `0 0 24px ${shadowColor}`,
        transition: 'border-color 0.5s, box-shadow 0.5s',
      }}>
        {/* Header */}
        <div style={{
          background: isResolved ? 'rgba(0,255,136,0.08)' : 'rgba(255,170,0,0.08)',
          padding: '6px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: `1px solid ${borderColor}44`,
        }}>
          <span style={{
            fontFamily: 'var(--font-hud)',
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 2,
            color: borderColor,
            textTransform: 'uppercase',
          }}>
            {isResolved ? '✓ COMPROMISE REACHED' : `NEGOTIATION ACTIVE · Round ${roundNum}/4`}
          </span>
          <span style={{ fontSize: 10, color: '#555', fontFamily: 'var(--font-mono)' }}>
            {neg.subject}
          </span>
        </div>

        {isResolved && compromise ? (
          /* Compromise panel */
          <div style={{ padding: '14px 16px' }}>
            <div style={{ color: '#00ff88', fontSize: 12, lineHeight: 1.6,
                          fontFamily: 'var(--font-mono)', marginBottom: 8,
                          borderLeft: '3px solid #00ff88', paddingLeft: 12 }}>
              "{compromise}"
            </div>
            <div style={{ fontSize: 10, color: '#555', fontFamily: 'var(--font-mono)',
                          fontStyle: 'italic' }}>
              Neither drone's original plan. Emergent consensus.
            </div>
          </div>
        ) : (
          /* Two-column debate */
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
            {/* Phantom */}
            <div style={{
              padding: '10px 12px',
              borderRight: '1px solid #1a2535',
            }}>
              <div style={{ fontSize: 10, color: '#00d4ff', fontFamily: 'var(--font-hud)',
                            letterSpacing: 2, fontWeight: 700, marginBottom: 6 }}>
                PHANTOM
              </div>
              <div style={{ fontSize: 11, color: '#aab0c0', lineHeight: 1.6,
                            fontFamily: 'var(--font-mono)' }}>
                {currentRound.phantom || neg.rounds?.[0]?.phantom || '…'}
              </div>
            </div>

            {/* Atlas */}
            <div style={{ padding: '10px 12px' }}>
              <div style={{ fontSize: 10, color: '#00ff88', fontFamily: 'var(--font-hud)',
                            letterSpacing: 2, fontWeight: 700, marginBottom: 6 }}>
                ATLAS
              </div>
              <div style={{ fontSize: 11, color: '#aab0c0', lineHeight: 1.6,
                            fontFamily: 'var(--font-mono)' }}>
                {currentRound.atlas || neg.rounds?.[0]?.atlas || '…'}
              </div>
            </div>
          </div>
        )}

        {/* Status bar */}
        {!isResolved && (
          <div style={{
            padding: '5px 12px',
            borderTop: '1px solid #1a2535',
            fontSize: 10,
            color: '#ffaa00',
            fontFamily: 'var(--font-mono)',
            animation: 'pulse-text 1.5s infinite',
          }}>
            Status: {neg.status === 'ACTIVE' ? 'Awaiting concessions...' : neg.status}
          </div>
        )}
      </div>
    </div>
  );
}

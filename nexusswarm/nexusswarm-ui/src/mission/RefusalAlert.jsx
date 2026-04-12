import React, { useEffect, useRef } from 'react';
import { useWorldStore } from '../store/worldStore';

export default function RefusalAlert() {
  // Read from correct store field — active_refusal from backend
  const activeRefusal = useWorldStore(s => s.activeRefusal);
  const activeVote    = useWorldStore(s => s.activeVote);
  const panelRef = useRef(null);
  const prevRefusalRef = useRef(null);

  useEffect(() => {
    if (!activeRefusal || activeRefusal.status !== 'ACTIVE') return;
    if (prevRefusalRef.current === activeRefusal.drone) return; // already shown
    prevRefusalRef.current = activeRefusal.drone;

    // Screen flash
    const flash = document.createElement('div');
    flash.style.cssText = 'position:fixed;inset:0;background:rgba(255,51,32,0.18);z-index:9998;pointer-events:none;animation:refusal-flash 0.7s ease-out forwards';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 800);

    // Slide-in panel
    if (panelRef.current) {
      panelRef.current.style.transform = 'translateX(110%)';
      panelRef.current.style.opacity = '0';
      requestAnimationFrame(() => {
        if (panelRef.current) {
          panelRef.current.style.transition = 'transform 0.4s cubic-bezier(0.25,0.46,0.45,0.94), opacity 0.3s';
          panelRef.current.style.transform = 'translateX(0)';
          panelRef.current.style.opacity = '1';
        }
      });
    }
  }, [activeRefusal]);

  if (!activeRefusal || activeRefusal.status !== 'ACTIVE') return null;

  const votes = activeVote?.votes || {};
  const voteCount = Object.keys(votes).length;
  const dots = Array.from({ length: 4 }).map((_, i) => i < voteCount ? '●' : '○').join('');

  return (
    <div ref={panelRef} style={{
      position: 'fixed',
      top: 70,
      right: 0,
      zIndex: 500,
      width: 360,
      opacity: 0,
    }}>
      <div style={{
        background: 'rgba(5, 8, 16, 0.97)',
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
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span style={{ fontFamily: 'var(--font-hud)', fontSize: 12, fontWeight: 700,
                         letterSpacing: 3, color: '#ff3320', textTransform: 'uppercase' }}>
            ✕ DIRECTIVE REJECTED
          </span>
          <span style={{ fontSize: 10, color: '#555', fontFamily: 'var(--font-mono)' }}>
            [{(activeRefusal.drone || '').toUpperCase()} · GUARD]
          </span>
        </div>

        <div style={{ padding: '12px 16px' }}>
          {/* Refused directive */}
          <div style={{ fontSize: 10, color: '#7a8fa8', marginBottom: 4,
                        fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: 1 }}>
            Refused:
          </div>
          <div style={{ fontSize: 11, color: '#ff6644', fontFamily: 'var(--font-mono)',
                        marginBottom: 10, padding: '5px 8px',
                        background: 'rgba(255,51,32,0.08)', borderRadius: 3,
                        borderLeft: '2px solid #ff3320' }}>
            "{activeRefusal.directive}"
          </div>

          {/* Reason */}
          <div style={{ fontSize: 10, color: '#7a8fa8', marginBottom: 4,
                        fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: 1 }}>
            Reason:
          </div>
          <div style={{ fontSize: 11, color: '#aab0c0', lineHeight: 1.6,
                        fontFamily: 'var(--font-mono)', marginBottom: 10 }}>
            {activeRefusal.reason}
          </div>

          {/* Alternative */}
          <div style={{ fontSize: 10, color: '#7a8fa8', marginBottom: 4,
                        fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: 1 }}>
            Alternative:
          </div>
          <div style={{ fontSize: 11, color: '#00ff88', lineHeight: 1.6,
                        fontFamily: 'var(--font-mono)', marginBottom: 10,
                        borderLeft: '2px solid #00ff88', paddingLeft: 8 }}>
            {activeRefusal.alternative}
          </div>

          {/* Vote status */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '5px 8px', background: 'rgba(255,170,0,0.08)',
            border: '1px solid rgba(255,170,0,0.3)', borderRadius: 3,
            fontSize: 11, fontFamily: 'var(--font-mono)',
          }}>
            <span style={{ color: '#ffaa00', letterSpacing: 1 }}>VOTE TRIGGERED</span>
            <span style={{ color: '#ffaa00', letterSpacing: 2, fontSize: 13 }}>{dots}</span>
            <span style={{ color: '#555' }}>{voteCount} of 4 voted</span>
          </div>
        </div>
      </div>
    </div>
  );
}

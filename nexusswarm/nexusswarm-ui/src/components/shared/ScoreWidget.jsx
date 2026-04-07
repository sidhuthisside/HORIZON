import React, { useEffect, useRef, useMemo } from 'react';
import { useUIStore } from '../../store/uiStore';

export default function ScoreWidget() {
  const systemScore = useUIStore(s => s.systemScore);
  const prevScore = useRef(systemScore);
  const delta = systemScore - prevScore.current;

  useEffect(() => {
    prevScore.current = systemScore;
  }, [systemScore]);

  // Ring geometry
  const R = 26, STROKE = 3;
  const circumference = 2 * Math.PI * R;
  const dashOffset = circumference * (1 - systemScore / 100);

  const scoreColor = systemScore > 70 ? 'var(--atlas-green)' : systemScore > 40 ? 'var(--aegis-amber)' : 'var(--red-alert)';

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
      background: 'rgba(5,8,16,0.8)',
      border: '1px solid rgba(0,212,255,0.12)',
      borderRadius: 10, padding: '10px 14px',
      backdropFilter: 'blur(12px)',
    }}>
      <div style={{ fontFamily: 'var(--font-hud)', fontSize: 8, letterSpacing: 2, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
        IQ Score
      </div>

      <div style={{ position: 'relative', width: 60, height: 60 }}>
        <svg width="60" height="60" style={{ transform: 'rotate(-90deg)' }}>
          {/* Track */}
          <circle cx="30" cy="30" r={R} fill="none" stroke="rgba(0,212,255,0.1)" strokeWidth={STROKE} />
          {/* Fill */}
          <circle
            cx="30" cy="30" r={R}
            fill="none"
            stroke={scoreColor}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 1s ease, stroke 0.5s ease', filter: `drop-shadow(0 0 4px ${scoreColor})` }}
          />
        </svg>
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ fontFamily: 'var(--font-hud)', fontSize: 18, fontWeight: 700, color: scoreColor, lineHeight: 1, transition: 'color 0.5s', textShadow: `0 0 8px ${scoreColor}` }}>
            {Math.round(systemScore)}
          </span>
        </div>
      </div>

      {/* Delta indicator */}
      {Math.abs(delta) > 0.1 && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: delta > 0 ? 'var(--atlas-green)' : 'var(--red-alert)' }}>
          {delta > 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}
        </div>
      )}
    </div>
  );
}

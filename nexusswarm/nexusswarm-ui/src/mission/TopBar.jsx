import React from 'react';
import { useWorldStore } from '../store/worldStore';

export default function TopBar() {
  const tick      = useWorldStore(s => s.tick);
  const connected = useWorldStore(s => s.connected);
  const coverage  = useWorldStore(s => s.coverage);
  const drones    = useWorldStore(s => s.drones);
  const threatLevel = useWorldStore(s => s.threatLevel);

  const activeDrones = Object.values(drones || {}).filter(d => d.active !== false).length;
  const avgBattery   = Object.values(drones || {}).length > 0
    ? Math.round(Object.values(drones).reduce((s, d) => s + (d.battery ?? 0), 0) / 4)
    : 0;

  const threatLabel = threatLevel === 0 ? 'NOMINAL' : threatLevel === 1 ? 'ELEVATED' : threatLevel === 2 ? 'HIGH' : 'CRITICAL';
  const threatColor = threatLevel === 0 ? '#00ff88' : threatLevel === 1 ? '#ffaa00' : threatLevel === 2 ? '#ff6622' : '#ff3320';

  return (
    <div style={{
      gridColumn: '1 / -1',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 16px',
      height: 40,
      background: '#050810',
      borderBottom: '1px solid rgba(0,212,255,0.12)',
      flexShrink: 0,
      gap: 24,
    }}>
      {/* Brand */}
      <div style={{
        fontFamily: 'var(--font-hud)', fontWeight: 900, fontSize: 14,
        letterSpacing: 4, color: '#00d4ff', whiteSpace: 'nowrap',
        textShadow: '0 0 12px rgba(0,212,255,0.4)',
      }}>
        NEXUS<span style={{ color: 'rgba(0,212,255,0.4)' }}>SWARM</span>
      </div>

      {/* Metrics strip */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, flex: 1, justifyContent: 'center' }}>
        {/* Tick */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
          <span style={{ fontFamily: 'var(--font-hud)', fontSize: 13, fontWeight: 700,
                         color: '#00d4ff', letterSpacing: 2 }}>
            T-{String(tick).padStart(3, '0')}
          </span>
          <span style={{ fontSize: 8, color: 'rgba(0,212,255,0.4)', letterSpacing: 1 }}>TICK</span>
        </div>

        <div style={{ width: 1, height: 20, background: 'rgba(0,212,255,0.1)' }} />

        {/* Threat */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}
             title={`Threat level: ${threatLabel}`}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: threatColor,
                        boxShadow: `0 0 6px ${threatColor}` }} />
          <span style={{ fontFamily: 'var(--font-hud)', fontSize: 10, color: threatColor, letterSpacing: 1 }}>
            THREAT: {threatLabel}
          </span>
        </div>

        <div style={{ width: 1, height: 20, background: 'rgba(0,212,255,0.1)' }} />

        {/* Active drones */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}
             title="Active drones / total">
          <span style={{ fontSize: 11 }}>🤖</span>
          <span style={{ fontFamily: 'var(--font-hud)', fontSize: 10, color: '#00d4ff', letterSpacing: 1 }}>
            ACTIVE: {activeDrones}/4
          </span>
        </div>

        <div style={{ width: 1, height: 20, background: 'rgba(0,212,255,0.1)' }} />

        {/* Avg battery */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}
             title="Average swarm battery">
          <div style={{ width: 52, height: 4, background: 'rgba(0,212,255,0.1)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${avgBattery}%`,
              background: avgBattery > 50 ? '#00ff88' : avgBattery > 20 ? '#ffaa00' : '#ff4444',
              borderRadius: 2,
              transition: 'width 0.6s ease',
            }} />
          </div>
          <span style={{ fontFamily: 'var(--font-hud)', fontSize: 10,
                         color: avgBattery > 50 ? '#00ff88' : '#ffaa00', letterSpacing: 1 }}>
            ⚡ {avgBattery}%
          </span>
        </div>

        <div style={{ width: 1, height: 20, background: 'rgba(0,212,255,0.1)' }} />

        {/* Coverage */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}
             title="Map search coverage">
          <div style={{ width: 52, height: 4, background: 'rgba(0,212,255,0.1)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              height: '100%', width: `${coverage}%`,
              background: '#00d4ff', borderRadius: 2, transition: 'width 0.5s ease',
            }} />
          </div>
          <span style={{ fontFamily: 'var(--font-hud)', fontSize: 10, color: '#00d4ff', letterSpacing: 1 }}>
            🗺 {coverage}%
          </span>
        </div>
      </div>

      {/* WS status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap',
                    cursor: 'help' }} title="WebSocket connection to World Engine">
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          background: connected ? '#00ff88' : '#ffaa00',
          boxShadow: connected ? '0 0 6px #00ff88' : '0 0 6px #ffaa00',
          animation: connected ? 'pulse-hud 1.5s infinite alternate' : 'none',
        }} />
        <span style={{ fontFamily: 'var(--font-hud)', fontSize: 10, letterSpacing: 2,
                       color: connected ? '#00ff88' : '#ffaa00' }}>
          {connected ? '🌐 WS LIVE' : '◌ CONNECTING...'}
        </span>
      </div>

      <style>{`
        @keyframes pulse-hud {
          from { opacity: 1; }
          to   { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { useWorldStore } from '../store/worldStore';
import { useUIStore } from '../store/uiStore';

function AnimatedNumber({ value, style }) {
  const spring = useSpring(value, { stiffness: 80, damping: 20 });
  const rounded = useTransform(spring, v => Math.round(v));
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    return rounded.on('change', v => setDisplay(v));
  }, [rounded]);

  return <span style={style}>{display}</span>;
}

export default function TopStatusBar() {
  const tick = useWorldStore(s => s.tick);
  const connected = useWorldStore(s => s.connected);
  const threatLevel = useWorldStore(s => s.threatLevel);
  const coverage = useWorldStore(s => s.coverage);
  const drones = useWorldStore(s => s.drones);
  const systemScore = useUIStore(s => s.systemScore);

  const [clock, setClock] = useState('');

  useEffect(() => {
    const fmt = () => {
      const now = new Date();
      setClock(now.toISOString().slice(11, 19) + 'Z');
    };
    fmt();
    const t = setInterval(fmt, 1000);
    return () => clearInterval(t);
  }, []);

  const aliveDrones = Object.values(drones).filter(d => d.alive).length;

  const THREAT_LABELS = ['NOMINAL', 'ELEVATED', 'HIGH', 'CRITICAL'];
  const THREAT_COLORS = ['var(--atlas-green)', 'var(--aegis-amber)', 'var(--red-alert)', '#ff0000'];

  return (
    <div className="top-status-bar">
      {/* Brand */}
      <div style={{ fontFamily: 'var(--font-hud)', fontWeight: 700, fontSize: 11, letterSpacing: 4, color: 'var(--phantom-cyan)', flexShrink: 0, textShadow: '0 0 12px rgba(0,212,255,0.5)' }}>
        NEXUSSWARM
      </div>

      <div style={{ width: 1, height: 18, background: 'rgba(0,212,255,0.15)', flexShrink: 0 }} />

      {/* Mission tick */}
      <div className="status-metric">
        <span style={{ color: 'var(--text-muted)' }}>T=</span>
        <span className="status-metric-value neon-cyan" style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontVariantNumeric: 'tabular-nums' }}>
          {String(tick).padStart(4, '0')}
        </span>
      </div>

      {/* Coverage */}
      <div className="status-metric">
        <span>COV</span>
        <AnimatedNumber value={coverage} style={{ color: 'var(--text-primary)', fontWeight: 700, fontFamily: 'var(--font-mono)' }} />
        <span style={{ color: 'var(--text-muted)' }}>%</span>
      </div>

      {/* Threat */}
      <div className="status-metric">
        <span>THREAT</span>
        <span style={{ color: THREAT_COLORS[Math.min(threatLevel, 3)], fontWeight: 700, fontSize: 10 }}>
          {THREAT_LABELS[Math.min(threatLevel, 3)]}
        </span>
      </div>

      {/* Drones */}
      <div className="status-metric">
        <span>ACTIVE</span>
        <span className="status-metric-value" style={{ color: aliveDrones > 2 ? 'var(--atlas-green)' : 'var(--red-alert)' }}>
          {aliveDrones}/4
        </span>
      </div>

      {/* Intelligence Score */}
      <div className="status-metric">
        <span>IQ</span>
        <AnimatedNumber value={systemScore} style={{ color: 'var(--phantom-cyan)', fontWeight: 700, fontFamily: 'var(--font-mono)' }} />
      </div>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Connection */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <motion.div
          style={{
            width: 6, height: 6, borderRadius: '50%',
            background: connected ? 'var(--atlas-green)' : 'var(--red-alert)',
          }}
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        <span style={{ color: connected ? 'var(--atlas-green)' : 'var(--red-alert)', fontSize: 9, letterSpacing: 2 }}>
          {connected ? 'WS LIVE' : 'OFFLINE'}
        </span>
      </div>

      <div style={{ width: 1, height: 18, background: 'rgba(0,212,255,0.15)' }} />

      {/* Clock */}
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>
        {clock}
      </span>
    </div>
  );
}

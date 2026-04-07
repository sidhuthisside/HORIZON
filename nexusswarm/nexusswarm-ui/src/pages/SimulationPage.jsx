import React, { useState } from 'react';
import { motion } from 'framer-motion';
import TheaterMap from '../components/map/TheaterMap';
import { useWorldStore } from '../store/worldStore';
import { useUIStore } from '../store/uiStore';

const DRONE_COLORS = { phantom: '#00d4ff', aegis: '#ffaa00', hermes: '#9988ff', atlas: '#00ff88' };

export default function SimulationPage() {
  const [showHUD, setShowHUD] = useState(true);
  const drones = useWorldStore(s => s.drones);
  const tick = useWorldStore(s => s.tick);
  const events = useWorldStore(s => s.events || []);
  const setRoute = useUIStore(s => s.setRoute);

  const lastEvent = events[events.length - 1];

  return (
    <div style={{ flex: 1, display: 'flex', position: 'relative', overflow: 'hidden', background: '#020408' }}>
      {/* Full-screen map */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <TheaterMap compact={false} />
      </div>

      {/* Immersive overlay: Top event ticker */}
      <motion.div
        initial={{ y: -40 }}
        animate={{ y: 0 }}
        style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          height: 36, background: 'rgba(2,4,8,0.85)',
          borderBottom: '1px solid rgba(0,212,255,0.08)',
          backdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', gap: 16, padding: '0 16px',
          zIndex: 20,
        }}
      >
        <span style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 3, color: 'var(--phantom-cyan)' }}>
          SIMULATION · T={String(tick).padStart(4, '0')}
        </span>
        {lastEvent && (
          <motion.span
            key={lastEvent.type + tick}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}
          >
            ▷ {lastEvent.type?.toUpperCase()} {lastEvent.position ? `@ [${lastEvent.position.join(',')}]` : ''}
          </motion.span>
        )}
        <div style={{ flex: 1 }} />
        <motion.button
          onClick={() => setRoute('dashboard')}
          whileHover={{ scale: 1.05 }}
          style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', background: 'none', border: '1px solid rgba(0,212,255,0.1)', borderRadius: 4, padding: '3px 10px', cursor: 'pointer' }}
        >
          ← DASHBOARD
        </motion.button>
        <motion.button
          onClick={() => setShowHUD(h => !h)}
          style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          {showHUD ? 'HIDE HUD' : 'SHOW HUD'}
        </motion.button>
      </motion.div>

      {/* Drone status mini HUD (bottom-left) */}
      <motion.div
        animate={{ opacity: showHUD ? 1 : 0, y: showHUD ? 0 : 20 }}
        style={{
          position: 'absolute', bottom: 12, left: 12, zIndex: 20,
          display: 'flex', gap: 8,
        }}
      >
        {Object.entries(drones).map(([id, drone]) => (
          <div key={id} style={{
            background: 'rgba(2,4,8,0.85)', backdropFilter: 'blur(12px)',
            border: `1px solid ${DRONE_COLORS[id]}33`,
            borderRadius: 6, padding: '6px 10px',
            borderTop: `2px solid ${DRONE_COLORS[id]}`,
          }}>
            <div style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: DRONE_COLORS[id], fontWeight: 700 }}>
              {drone.name?.toUpperCase() || id.toUpperCase()}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--text-muted)', marginTop: 2 }}>
              {Math.round(drone.battery ?? 0)}% · {drone.emotional_state || 'IDLE'}
            </div>
          </div>
        ))}
      </motion.div>

      {/* Keyboard hint */}
      <div style={{
        position: 'absolute', bottom: 12, right: 12, zIndex: 20,
        fontFamily: 'var(--font-mono)', fontSize: 8, color: 'rgba(0,212,255,0.25)',
        letterSpacing: 1, lineHeight: 2,
      }}>
        SCROLL=ZOOM · DRAG=PAN · H=TOGGLE HUD
      </div>
    </div>
  );
}

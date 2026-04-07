import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUIStore } from '../store/uiStore';
import { useWorldStore } from '../store/worldStore';
import { staggerContainer, panelReveal } from '../animations/transitions';

const DRONE_COLORS = { phantom: '#00d4ff', aegis: '#ffaa00', hermes: '#9988ff', atlas: '#00ff88' };
const SPEEDS = [0.5, 1, 2, 4];

export default function ReplayPage() {
  const snapshots = useUIStore(s => s.replaySnapshots);
  const replayCursor = useUIStore(s => s.replayCursor);
  const replaySpeed = useUIStore(s => s.replaySpeed);
  const setReplayCursor = useUIStore(s => s.setReplayCursor);
  const setReplaySpeed = useUIStore(s => s.setReplaySpeed);

  const [playing, setPlaying] = useState(false);
  const [cursor, setCursor] = useState(0);
  const rafRef = useRef(null);
  const lastTRef = useRef(null);

  const maxCursor = Math.max(0, snapshots.length - 1);
  const currentSnap = snapshots[Math.round(cursor)] || null;

  useEffect(() => {
    if (playing) {
      const tick = (t) => {
        if (!lastTRef.current) lastTRef.current = t;
        const dt = (t - lastTRef.current) / 1000;
        lastTRef.current = t;
        setCursor(c => {
          const next = c + dt * replaySpeed * 5;
          if (next >= maxCursor) { setPlaying(false); return maxCursor; }
          return next;
        });
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } else {
      lastTRef.current = null;
      cancelAnimationFrame(rafRef.current);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing, replaySpeed, maxCursor]);

  useEffect(() => {
    setReplayCursor(cursor);
  }, [cursor, setReplayCursor]);

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      {/* Header */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(0,212,255,0.08)', flexShrink: 0 }}>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 12, letterSpacing: 4, color: 'var(--phantom-cyan)', textTransform: 'uppercase' }}>
          Mission Replay
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
          {snapshots.length > 0 ? `${snapshots.length} snapshots recorded` : 'No replay data — run a simulation first'}
        </div>
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 320px', gap: 0, overflow: 'hidden' }}>
        {/* Center: snapshot viewer */}
        <motion.div variants={panelReveal} style={{ padding: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {snapshots.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
              <div style={{ fontSize: 48, opacity: 0.2 }}>⏮</div>
              <div style={{ fontFamily: 'var(--font-hud)', fontSize: 11, letterSpacing: 3, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'center' }}>
                No replay data.<br/>Run a simulation to record.
              </div>
            </div>
          ) : (
            <>
              {/* Tick display */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 40, color: 'var(--phantom-cyan)', textShadow: '0 0 20px rgba(0,212,255,0.4)', letterSpacing: 4 }}>
                  T={String(currentSnap?.tick ?? Math.round(cursor)).padStart(4, '0')}
                </div>
                <div style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 3, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Replay cursor: {Math.round(cursor)}/{maxCursor}
                </div>
              </div>

              {/* Drone state at cursor */}
              {currentSnap?.drones && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {Object.entries(currentSnap.drones).map(([id, drone]) => (
                    <div key={id} style={{
                      background: `${DRONE_COLORS[id]}0d`,
                      border: `1px solid ${DRONE_COLORS[id]}33`,
                      borderTop: `2px solid ${DRONE_COLORS[id]}`,
                      borderRadius: 6, padding: 10,
                    }}>
                      <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, color: DRONE_COLORS[id], fontWeight: 700, letterSpacing: 2 }}>
                        {drone.name?.toUpperCase() || id.toUpperCase()}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', marginTop: 4 }}>
                        {Math.round(drone.battery ?? 0)}% · {drone.emotional_state}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Recent events at cursor */}
              {currentSnap?.events?.length > 0 && (
                <div className="glass-panel" style={{ padding: 10, maxHeight: 160, overflowY: 'auto' }}>
                  {currentSnap.events.map((ev, i) => (
                    <div key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)', padding: '3px 0', borderBottom: '1px solid rgba(26,37,53,0.3)' }}>
                      <span style={{ color: 'var(--aegis-amber)', marginRight: 8 }}>{ev.type?.toUpperCase()}</span>
                      {ev.description || ev.message || ''}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </motion.div>

        {/* Side: event log for replay */}
        <motion.div
          variants={panelReveal}
          style={{
            borderLeft: '1px solid rgba(0,212,255,0.08)',
            overflow: 'hidden', display: 'flex', flexDirection: 'column',
          }}
        >
          <div style={{ padding: '10px 12px', borderBottom: '1px solid rgba(0,212,255,0.06)', fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Events at T={Math.round(cursor)}
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 10 }} className="scroll-hidden">
            {snapshots.slice(0, Math.round(cursor) + 1).flatMap(s => s.events || []).slice(-30).reverse().map((ev, i) => (
              <div key={i} style={{ padding: '5px 0', borderBottom: '1px solid rgba(26,37,53,0.3)', fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>
                <span style={{ color: 'var(--aegis-amber)', marginRight: 6 }}>{ev.type}</span>
                {ev.description?.slice(0, 50) || ''}
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Scrubber */}
      <div className="replay-scrubber">
        {/* Playback Controls */}
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => setCursor(0)}
          style={{ background: 'none', border: 'none', color: 'var(--phantom-cyan)', fontSize: 16, cursor: 'pointer' }}>⏮</motion.button>

        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => setPlaying(p => !p)}
          style={{ background: 'none', border: 'none', color: 'var(--phantom-cyan)', fontSize: 18, cursor: 'pointer' }}>
          {playing ? '⏸' : '▶'}
        </motion.button>

        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => setCursor(maxCursor)}
          style={{ background: 'none', border: 'none', color: 'var(--phantom-cyan)', fontSize: 16, cursor: 'pointer' }}>⏭</motion.button>

        {/* Slider */}
        <input
          type="range"
          min={0} max={maxCursor}
          value={Math.round(cursor)}
          onChange={e => { setCursor(Number(e.target.value)); setPlaying(false); }}
          style={{ flex: 1 }}
        />

        {/* Speed */}
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          {SPEEDS.map(s => (
            <motion.button
              key={s}
              onClick={() => setReplaySpeed(s)}
              whileTap={{ scale: 0.9 }}
              style={{
                background: replaySpeed === s ? 'rgba(0,212,255,0.15)' : 'none',
                border: `1px solid ${replaySpeed === s ? 'rgba(0,212,255,0.4)' : 'rgba(0,212,255,0.1)'}`,
                borderRadius: 4,
                color: replaySpeed === s ? 'var(--phantom-cyan)' : 'var(--text-muted)',
                fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 1,
                padding: '2px 8px', cursor: 'pointer',
              }}
            >{s}×</motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

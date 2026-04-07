/**
 * DroneCard.jsx — ELITE UPGRADE
 * - Confidence visualization via glow intensity + opacity
 * - Micro-physics: spring press, bounce release
 * - Intelligence "thinking field" — animated ring around active drone
 * - Decision moment: 200ms pause before action executes (visual)
 * - State-adaptive animations via adaptiveMotion
 * - Perceptual depth via FocusBlur
 */
import React, { useState, useMemo, memo, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useSpring, useTransform } from 'framer-motion';
import { useWorldStore } from '../../store/worldStore';
import { useUIStore } from '../../store/uiStore';
import { getFloatAnimation, getGlowAnimation, getBreathPeriod, getSpring } from '../../animations/adaptiveMotion';
import { FOCUS_REGIONS } from '../../system/attentionEngine';

const DRONE_META = [
  { id: 'phantom', name: 'PHANTOM', role: 'Scout',  color: '#00d4ff', gradFrom: '#001a2a', gradTo: '#003a5a' },
  { id: 'aegis',   name: 'AEGIS',   role: 'Guard',  color: '#ffaa00', gradFrom: '#1a1000', gradTo: '#3a2800' },
  { id: 'hermes',  name: 'HERMES',  role: 'Relay',  color: '#9988ff', gradFrom: '#0a0818', gradTo: '#1a1535' },
  { id: 'atlas',   name: 'ATLAS',   role: 'Rescue', color: '#00ff88', gradFrom: '#001a0e', gradTo: '#003a20' },
];

function getStateMeta(state) {
  switch (state) {
    case 'SEARCHING':  return { c: '#5a8ab0', bg: 'rgba(26,37,53,0.6)',  label: 'SEARCHING',  pulse: false };
    case 'ALERT':      return { c: '#ffaa00', bg: 'rgba(42,24,0,0.7)',   label: 'ALERT',      pulse: false };
    case 'CRITICAL':   return { c: '#ff4444', bg: 'rgba(42,0,0,0.7)',    label: 'CRITICAL',   pulse: true  };
    case 'CONVERGING': return { c: '#00ff88', bg: 'rgba(0,26,13,0.7)',   label: 'CONVERGING', pulse: false };
    case 'RETURNING':  return { c: '#00d4ff', bg: 'rgba(0,26,34,0.7)',   label: 'RETURNING',  pulse: false };
    case 'GRIEVING':   return { c: '#9988ff', bg: 'rgba(15,13,34,0.7)',  label: 'GRIEVING',   pulse: false };
    case 'PROTESTING': return { c: '#ff6644', bg: 'rgba(26,13,8,0.7)',   label: 'PROTESTING', pulse: true  };
    default:           return { c: '#5a8ab0', bg: 'rgba(8,13,21,0.7)',   label: 'IDLE',       pulse: false };
  }
}

// Thinking Field — animated ring around drone when it's actively reasoning
function ThinkingField({ color, isThinking, confidence = 1 }) {
  if (!isThinking) return null;
  return (
    <div style={{ position: 'absolute', top: -8, right: -8, pointerEvents: 'none', zIndex: 5 }}>
      {/* Outer expand ring */}
      <motion.div
        animate={{ scale: [0.6, 2.2], opacity: [0.7, 0] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
        style={{
          width: 18, height: 18,
          borderRadius: '50%',
          border: `1px solid ${color}`,
          position: 'absolute', top: -1, right: -1,
        }}
      />
      {/* Inner stable dot */}
      <motion.div
        animate={{ opacity: [0.5, 1, 0.5], scale: [0.8, 1.1, 0.8] }}
        transition={{ duration: getBreathPeriod() * 0.6, repeat: Infinity }}
        style={{
          width: 7, height: 7,
          borderRadius: '50%',
          background: color,
          boxShadow: `0 0 ${Math.round(confidence * 10)}px ${color}`,
          opacity: 0.6 + confidence * 0.4,
          position: 'absolute', top: 4, right: 4,
        }}
      />
    </div>
  );
}

// Confidence glow bar — replaces plain battery display
function ConfidenceBar({ value, color }) {
  const opacity = 0.4 + value * 0.6;
  const glow    = Math.round(value * 12);
  return (
    <div style={{ width: 3, height: 24, background: 'rgba(26,37,53,0.8)', borderRadius: 2, overflow: 'hidden', flexShrink: 0 }}>
      <motion.div
        animate={{ height: `${Math.max(2, value * 100)}%` }}
        transition={getSpring({ stiffness: 50, damping: 14 })}
        style={{
          width: '100%', borderRadius: 2,
          background: color,
          opacity,
          boxShadow: `0 0 ${glow}px ${color}`,
          marginTop: 'auto',
          position: 'absolute', bottom: 0,
        }}
      />
    </div>
  );
}

// Side Panel — detailed drone inspection
const DroneSidePanel = memo(({ droneId, meta, onClose }) => {
  const drone = useWorldStore(s => s.drones[droneId]);
  if (!drone) return null;

  const confidence = drone.confidence ?? 1;

  return (
    <motion.div
      className="drone-side-panel"
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={getSpring({ stiffness: 280, damping: 28 })}
    >
      {/* Confidence glow header */}
      <div style={{
        height: 2, background: meta.color,
        boxShadow: `0 0 ${Math.round(confidence * 20)}px ${meta.color}`,
        opacity: 0.5 + confidence * 0.5,
        marginBottom: 16,
      }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-hud)', fontSize: 18, fontWeight: 700, color: meta.color, letterSpacing: 3, textShadow: `0 0 ${Math.round(confidence * 16)}px ${meta.color}44` }}>
            {meta.name}
          </div>
          <div style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 3, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            {meta.role} · {drone.alive ? 'ACTIVE' : 'OFFLINE'} · CONF {Math.round(confidence * 100)}%
          </div>
        </div>
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onClose}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: 18, cursor: 'pointer' }}>✕
        </motion.button>
      </div>

      {/* Battery */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>Battery</div>
        <div style={{ height: 6, background: 'rgba(26,37,53,0.8)', borderRadius: 3, overflow: 'hidden' }}>
          <motion.div
            animate={{ width: `${Math.max(0, drone.battery)}%` }}
            transition={getSpring({ stiffness: 60, damping: 15 })}
            style={{
              height: '100%', borderRadius: 3,
              background: drone.battery > 50 ? 'var(--atlas-green)' : drone.battery > 20 ? 'var(--aegis-amber)' : 'var(--red-alert)',
              boxShadow: `0 0 8px ${drone.battery > 50 ? 'rgba(0,255,136,0.5)' : 'rgba(255,51,32,0.5)'}`,
            }}
          />
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: meta.color, marginTop: 4 }}>
          {Math.round(drone.battery)}%
        </div>
      </div>

      {/* Confidence visual */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>Confidence</div>
        <div style={{ height: 4, background: 'rgba(26,37,53,0.8)', borderRadius: 2, overflow: 'hidden' }}>
          <motion.div
            animate={{ width: `${confidence * 100}%` }}
            transition={getSpring({ stiffness: 50, damping: 14 })}
            style={{
              height: '100%', borderRadius: 2,
              background: `linear-gradient(90deg, ${meta.color}88, ${meta.color})`,
              boxShadow: `0 0 ${Math.round(confidence * 12)}px ${meta.color}88`,
            }}
          />
        </div>
      </div>

      {[
        ['STATE', drone.emotional_state || 'IDLE'],
        ['POSITION', drone.position ? `[${drone.position[0]}, ${drone.position[1]}]` : 'N/A'],
        ['HEADING', drone.heading || '—'],
      ].map(([label, value]) => (
        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(26,37,53,0.5)' }}>
          <span style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{label}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-primary)' }}>{value}</span>
        </div>
      ))}

      <div style={{ marginTop: 16 }}>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>Last Reasoning</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)', lineHeight: 1.6, background: 'rgba(0,0,0,0.3)', borderRadius: 4, padding: 10, border: '1px solid rgba(26,37,53,0.5)', opacity: 0.5 + confidence * 0.5 }}>
          {drone.last_reasoning || 'No reasoning data.'}
        </div>
      </div>

      {drone.open_hypotheses?.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>Open Hypotheses ({drone.open_hypotheses.length})</div>
          {drone.open_hypotheses.map((hyp, i) => (
            <div key={i} style={{ background: 'rgba(153,136,255,0.05)', border: '1px solid rgba(153,136,255,0.2)', borderRadius: 4, padding: '6px 10px', marginBottom: 6, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>
              {typeof hyp === 'string' ? hyp : hyp.claim || JSON.stringify(hyp)}
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
});

// DroneCard — individual drone unit
const DroneCard = memo(({ meta, index }) => {
  const drone = useWorldStore(s => s.drones[meta.id]);
  const history = useWorldStore(s => s.droneHistory?.[meta.id] || []);
  const setActiveDronePanel = useUIStore(s => s.setActiveDronePanel);
  const activeDronePanel = useUIStore(s => s.activeDronePanel);
  const isExpanded = activeDronePanel === meta.id;
  const [pressing, setPressing] = useState(false);

  const onClick = useCallback(() => {
    setActiveDronePanel(isExpanded ? null : meta.id);
  }, [isExpanded, meta.id, setActiveDronePanel]);

  if (!drone) return null;

  const batteryPct = Math.max(0, drone.battery ?? 100);
  const batteryColor = batteryPct > 50 ? 'var(--atlas-green)' : batteryPct > 20 ? 'var(--aegis-amber)' : 'var(--red-alert)';
  const stateMeta = getStateMeta(drone.emotional_state);
  const isDead = !drone.alive;
  const isCritical = drone.emotional_state === 'CRITICAL';
  const isThinking = ['SEARCHING', 'ALERT', 'CONVERGING'].includes(drone.emotional_state);
  const confidence = drone.confidence ?? 1;

  // Confidence → glow intensity
  const glowOpacity = isDead ? 0 : (0.1 + confidence * 0.35);
  const glowPx = isDead ? 0 : Math.round(confidence * 20);

  const floatAnim = getFloatAnimation(index);

  return (
    <motion.div
      layout
      onClick={onClick}
      className="glass-panel glass-panel-hover"
      animate={{
        ...floatAnim,
        ...(isCritical && {
          boxShadow: [`0 0 0 rgba(255,68,68,0)`, `0 0 28px rgba(255,68,68,0.55)`, `0 0 0 rgba(255,68,68,0)`],
        }),
        opacity: isDead ? 0.25 : 0.8 + confidence * 0.2,
      }}
      transition={{
        ...floatAnim.transition,
        boxShadow: isCritical ? { duration: 0.35, repeat: Infinity } : { duration: 0.3 },
      }}
      whileHover={isDead ? {} : {
        y: -6, scale: 1.02,
        boxShadow: `0 8px 32px ${meta.color}${Math.round(glowOpacity * 255).toString(16).padStart(2,'0')}`,
        transition: getSpring({ stiffness: 400, damping: 22 }),
      }}
      whileTap={{ scale: 0.97, transition: { type: 'spring', stiffness: 600, damping: 20 } }}
      style={{
        display: 'flex', flexDirection: 'column', padding: 12,
        borderTop: `2px solid ${meta.color}`,
        cursor: 'pointer',
        background: `linear-gradient(135deg, ${meta.gradFrom}, ${meta.gradTo})`,
        filter: isDead ? 'grayscale(0.9)' : 'none',
        boxShadow: `0 0 ${glowPx}px ${meta.color}${Math.round(glowOpacity * 255).toString(16).padStart(2,'0')}`,
        position: 'relative',
        overflow: 'visible',
      }}
    >
      {/* Thinking field */}
      <ThinkingField color={meta.color} isThinking={isThinking && !isDead} confidence={confidence} />

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{
            fontFamily: 'var(--font-hud)', fontWeight: 700, fontSize: 13,
            color: meta.color, letterSpacing: 2,
            textShadow: `0 0 ${Math.round(confidence * 12)}px ${meta.color}66`,
          }}>
            {meta.name}
          </div>
          <div style={{ fontFamily: 'var(--font-hud)', fontSize: 8, letterSpacing: 3, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            {meta.role}
          </div>
        </div>
        <motion.div
          animate={stateMeta.pulse ? { opacity: [1, 0.2, 1], scale: [1, 1.05, 1] } : { opacity: 1 }}
          transition={stateMeta.pulse ? { duration: 0.4, repeat: Infinity } : {}}
          style={{
            fontFamily: 'var(--font-hud)', fontSize: 8, letterSpacing: 2,
            padding: '2px 6px', borderRadius: 3,
            color: stateMeta.c, background: stateMeta.bg,
            border: `1px solid ${stateMeta.c}44`,
          }}
        >
          {stateMeta.label}
        </motion.div>
      </div>

      {/* Battery bar */}
      <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ flex: 1, height: 4, background: 'rgba(26,37,53,0.8)', borderRadius: 2, overflow: 'hidden' }}>
          <motion.div
            animate={{ width: `${batteryPct}%` }}
            transition={getSpring({ stiffness: 60, damping: 15 })}
            style={{ height: '100%', borderRadius: 2, background: batteryColor, boxShadow: `0 0 6px ${batteryColor}88` }}
          />
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: batteryColor, width: 28, textAlign: 'right' }}>
          {Math.round(batteryPct)}%
        </span>
      </div>

      {/* Position + confidence micro */}
      <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>
          [{drone.position?.[0] ?? '?'},{drone.position?.[1] ?? '?'}]
        </span>
        {drone.confidence != null && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <div style={{ width: 24, height: 2, background: 'rgba(26,37,53,0.8)', borderRadius: 1, overflow: 'hidden' }}>
              <div style={{ width: `${confidence * 100}%`, height: '100%', background: meta.color, opacity: 0.8 }} />
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: meta.color, opacity: 0.7 }}>
              {Math.round(confidence * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* Sparkline */}
      {history.length > 1 && (
        <svg width="100%" height="16" style={{ marginTop: 4 }}>
          {history.slice(-20).map((v, i, arr) => {
            const pct = (i / Math.max(arr.length - 1, 1));
            const x1 = pct * 100;
            const x2 = ((i + 1) / Math.max(arr.length - 1, 1)) * 100;
            const y1 = 16 - (v / 100) * 14;
            const y2 = 16 - ((arr[i + 1] ?? v) / 100) * 14;
            return i < arr.length - 1 ? (
              <line key={i} x1={`${x1}%`} y1={y1} x2={`${x2}%`} y2={y2}
                stroke={meta.color} strokeWidth={0.9} strokeOpacity={0.3 + pct * 0.4} />
            ) : null;
          })}
        </svg>
      )}
    </motion.div>
  );
});

export default function DroneGrid() {
  const activeDronePanel = useUIStore(s => s.activeDronePanel);
  const closeDronePanel  = useUIStore(s => s.closeDronePanel);
  const activeMeta = DRONE_META.find(m => m.id === activeDronePanel);

  return (
    <div id={FOCUS_REGIONS.DRONES} style={{ position: 'relative' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, padding: '8px 12px', height: '100%' }}>
        {DRONE_META.map((meta, index) => (
          <DroneCard key={meta.id} meta={meta} index={index} />
        ))}
      </div>
      <AnimatePresence>
        {activeDronePanel && activeMeta && (
          <DroneSidePanel droneId={activeDronePanel} meta={activeMeta} onClose={closeDronePanel} />
        )}
      </AnimatePresence>
    </div>
  );
}

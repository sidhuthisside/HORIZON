import React, { useState, useMemo, memo } from 'react';
import { useWorldStore } from '../store/worldStore';
import { motion, AnimatePresence } from 'framer-motion';
import BatterySparkline from './BatterySparkline';

const DRONE_INFO = [
  { id: 'phantom', name: 'PHANTOM', role: 'Scout', color: '#00d4ff' },
  { id: 'aegis', name: 'AEGIS', role: 'Guard', color: '#ffaa00' },
  { id: 'hermes', name: 'HERMES', role: 'Relay', color: '#9988ff' },
  { id: 'atlas', name: 'ATLAS', role: 'Rescue', color: '#00ff88' },
];

function getStateColors(state, baseColor) {
  switch (state) {
    case 'SEARCHING': return { c: '#888888', bg: '#111111' };
    case 'ALERT': return { c: '#ffaa00', bg: '#2a1800' };
    case 'CRITICAL': return { c: '#ff4444', bg: '#2a0000' };
    case 'CONVERGING': return { c: '#00ff88', bg: '#001a0d' };
    case 'RETURNING': return { c: '#00d4ff', bg: '#001a22' };
    case 'GRIEVING': return { c: '#9988ff', bg: '#0f0d22' };
    case 'PROTESTING': return { c: '#ff6644', bg: '#1a0d08' };
    default: return { c: baseColor, bg: 'transparent' };
  }
}

const DroneCard = memo(({ info, expanded, onExpand }) => {
  const drone = useWorldStore(state => state.drones[info.id]);
  
  if (!drone) return null;

  const batteryColor = useMemo(() => {
    if (drone.battery > 50) return '#00ff88';
    if (drone.battery > 20) return '#ffaa00';
    return '#ff4444';
  }, [drone.battery]);

  const stateUi = getStateColors(drone.emotional_state, info.color);

  return (
    <motion.div
      layout
      className="panel"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      onClick={onExpand}
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: '12px',
        borderColor: info.color,
        borderWidth: '0.5px',
        borderTopWidth: '2px',
        cursor: 'pointer',
        overflow: 'hidden'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ color: info.color, fontWeight: 'bold', fontSize: '14px' }}>{info.name}</div>
          <div style={{ color: '#555', fontSize: '10px', textTransform: 'uppercase' }}>{info.role}</div>
        </div>
        <div style={{
          fontSize: '10px',
          padding: '2px 6px',
          borderRadius: '4px',
          color: stateUi.c,
          backgroundColor: stateUi.bg,
          border: `1px solid ${stateUi.c}44`,
          animation: drone.emotional_state === 'CRITICAL' ? 'pulse-crit 0.3s infinite alternate' : 'none'
        }}>
          {drone.emotional_state || 'IDLE'}
        </div>
      </div>

      <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ flex: 1, height: '4px', background: '#111', borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{ 
            height: '100%', 
            width: `${Math.max(0, drone.battery)}%`, 
            background: batteryColor,
            transition: 'width 0.6s ease, background 0.6s ease'
          }} />
        </div>
        <span style={{ fontSize: '10px', color: batteryColor, width: '30px' }}>
          {Math.round(drone.battery)}%
        </span>
      </div>

      <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div style={{ fontSize: '10px', color: '#888' }}>
          POS: [{drone.x ?? drone.position?.[0] ?? '?'}, {drone.y ?? drone.position?.[1] ?? '?'}]
        </div>
        {drone.gps_status && (
          <div style={{ fontSize: '9px', color: drone.gps_status.gps_status === 'ACTIVE' ? '#00ff88' : '#ffaa00' }}>
            {drone.gps_status.gps_status === 'ACTIVE' ? '● GPS' : `● DR ±${drone.gps_status.error_radius ?? 0}m`}
          </div>
        )}
        <BatterySparkline droneId={info.id} />
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{ marginTop: '12px', borderTop: '0.5px solid rgba(255,255,255,0.1)', paddingTop: '8px' }}
          >
            {/* Expanded logic would show history here */}
            <div style={{ fontSize: '10px', color: '#555' }}>Recent activity tracking enabled.</div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes pulse-crit {
          from { opacity: 1; border-color: #ff4444; }
          to { opacity: 0.6; border-color: transparent; }
        }
      `}</style>
    </motion.div>
  );
});

export default function DronePanel() {
  const [expandedId, setExpandedId] = useState(null);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', padding: '12px' }}>
      {DRONE_INFO.map(info => (
        <DroneCard
          key={info.id}
          info={info}
          expanded={expandedId === info.id}
          onExpand={() => setExpandedId(expandedId === info.id ? null : info.id)}
        />
      ))}
    </div>
  );
}

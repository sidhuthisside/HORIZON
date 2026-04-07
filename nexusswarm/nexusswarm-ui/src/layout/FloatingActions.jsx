import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWorldStore } from '../store/worldStore';
import { useUIStore } from '../store/uiStore';

const FABS = [
  { icon: '▶', label: 'Start Sim', action: 'startSimulation', color: 'var(--atlas-green)' },
  { icon: '⬛', label: 'Demo Mode', action: 'loadDemo', color: 'var(--hermes-purple)' },
  { icon: '⚡', label: 'Stress Test', action: 'stressTest', color: 'var(--red-alert)' },
  { icon: '⏮', label: 'Replay', route: 'replay', color: 'var(--aegis-amber)' },
];

export default function FloatingActions() {
  const [open, setOpen] = useState(false);
  const { startSimulation, loadDemo, stressTest } = useWorldStore();
  const { setRoute, triggerRipple } = useUIStore();

  const handlers = { startSimulation, loadDemo, stressTest };

  const handleFab = (fab) => {
    if (fab.route) {
      setRoute(fab.route);
    } else if (fab.action && handlers[fab.action]) {
      handlers[fab.action]();
      triggerRipple({ x: window.innerWidth - 30, y: window.innerHeight - 30 });
    }
    setOpen(false);
  };

  return (
    <div className="fab-container">
      {/* Main FAB */}
      <motion.button
        className="fab-btn main"
        onClick={() => setOpen(o => !o)}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.92 }}
        animate={{
          rotate: open ? 45 : 0,
          background: open ? 'rgba(0,212,255,0.15)' : 'rgba(5,8,16,0.92)',
          borderColor: open ? 'var(--phantom-cyan)' : 'rgba(0,212,255,0.3)',
          boxShadow: open ? '0 0 28px rgba(0,212,255,0.35)' : '0 0 0 transparent',
        }}
        style={{ border: '1px solid rgba(0,212,255,0.3)', color: 'var(--phantom-cyan)' }}
      >
        ✦
      </motion.button>

      {/* Sub-FABs */}
      <AnimatePresence>
        {open && FABS.map((fab, i) => (
          <motion.div
            key={fab.label}
            initial={{ opacity: 0, scale: 0.5, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { delay: i * 0.07, type: 'spring', stiffness: 400, damping: 22 } }}
            exit={{ opacity: 0, scale: 0.5, y: 20, transition: { delay: (FABS.length - i) * 0.04 } }}
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            {/* Label */}
            <motion.span
              initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
              style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: fab.color, textTransform: 'uppercase', whiteSpace: 'nowrap', background: 'rgba(5,8,16,0.9)', padding: '3px 8px', borderRadius: 4, border: `1px solid ${fab.color}44` }}
            >
              {fab.label}
            </motion.span>

            <motion.button
              className="fab-btn"
              onClick={() => handleFab(fab)}
              whileHover={{ scale: 1.1, boxShadow: `0 0 16px ${fab.color}66` }}
              whileTap={{ scale: 0.9 }}
              style={{ borderColor: `${fab.color}66`, color: fab.color, fontSize: 16 }}
            >
              {fab.icon}
            </motion.button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

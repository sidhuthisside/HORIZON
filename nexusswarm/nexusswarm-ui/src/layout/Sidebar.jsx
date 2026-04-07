import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUIStore } from '../store/uiStore';
import { useWorldStore } from '../store/worldStore';

const NAV_ITEMS = [
  { id: 'dashboard',  icon: '⬡', label: 'Dashboard' },
  { id: 'simulation', icon: '◎', label: 'Simulation' },
  { id: 'analytics',  icon: '◈', label: 'Analytics' },
  { id: 'replay',     icon: '⏮', label: 'Replay' },
  { id: 'settings',   icon: '⚙', label: 'Settings' },
];

export default function Sidebar() {
  const currentRoute = useUIStore(s => s.currentRoute);
  const setRoute = useUIStore(s => s.setRoute);
  const sidebarCollapsed = useUIStore(s => s.sidebarCollapsed);
  const toggleSidebar = useUIStore(s => s.toggleSidebar);
  const connected = useWorldStore(s => s.connected);

  const width = sidebarCollapsed ? 56 : 210;

  return (
    <motion.div
      className="sidebar"
      animate={{ width }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      {/* Logo */}
      <div style={{
        padding: sidebarCollapsed ? '16px 0' : '16px',
        display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: '1px solid rgba(0,212,255,0.08)',
        marginBottom: 8,
        justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
        overflow: 'hidden',
      }}>
        <div style={{
          width: 28, height: 28, flexShrink: 0,
          background: 'linear-gradient(135deg, rgba(0,212,255,0.3), rgba(153,136,255,0.3))',
          border: '1px solid rgba(0,212,255,0.4)',
          borderRadius: 6,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14,
          animation: 'neon-breathe 3s ease-in-out infinite',
        }}>⬡</div>
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
            >
              <div style={{ fontFamily: 'var(--font-hud)', fontSize: 12, fontWeight: 700, letterSpacing: 3, color: 'var(--phantom-cyan)', lineHeight: 1 }}>
                NEXUS
              </div>
              <div style={{ fontFamily: 'var(--font-hud)', fontSize: 8, letterSpacing: 4, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                SWARM
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav Items */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, padding: '4px 0' }}>
        {NAV_ITEMS.map(item => (
          <motion.div
            key={item.id}
            className={`sidebar-nav-item${currentRoute === item.id ? ' active' : ''}`}
            onClick={() => setRoute(item.id)}
            whileHover={{ x: 3 }}
            whileTap={{ scale: 0.97 }}
            style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start', padding: sidebarCollapsed ? '10px 0' : '10px 16px' }}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <AnimatePresence>
              {!sidebarCollapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}
                >
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>

      {/* Bottom: connection status + collapse toggle */}
      <div style={{
        padding: sidebarCollapsed ? '12px 0' : '12px 16px',
        borderTop: '1px solid rgba(0,212,255,0.08)',
        display: 'flex', flexDirection: 'column', gap: 8,
      }}>
        {/* WS Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: connected ? 'var(--atlas-green)' : 'var(--red-alert)',
            boxShadow: connected ? '0 0 6px var(--atlas-green)' : '0 0 6px var(--red-alert)',
            animation: 'pulse-dot 2s infinite',
            flexShrink: 0,
          }} />
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.span
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: connected ? 'var(--atlas-green)' : 'var(--red-alert)', textTransform: 'uppercase' }}
              >
                {connected ? 'Live' : 'Offline'}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Collapse toggle */}
        <motion.div
          style={{ display: 'flex', justifyContent: sidebarCollapsed ? 'center' : 'flex-end', cursor: 'pointer', padding: '2px 0' }}
          whileHover={{ opacity: 0.8 }} onClick={toggleSidebar}
        >
          <span style={{ fontSize: 14, color: 'var(--text-muted)', transform: sidebarCollapsed ? 'scaleX(1)' : 'scaleX(-1)', display: 'inline-block', transition: 'transform 0.3s' }}>›</span>
        </motion.div>
      </div>
    </motion.div>
  );
}

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useUIStore } from '../store/uiStore';
import { staggerContainer, panelReveal } from '../animations/transitions';

function ToggleRow({ label, desc, value, onChange }) {
  return (
    <div className="settings-row">
      <div>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 11, color: 'var(--text-primary)', letterSpacing: 1 }}>{label}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</div>
      </div>
      <div className={`toggle-switch${value ? ' on' : ''}`} onClick={onChange} />
    </div>
  );
}

export default function SettingsPage() {
  const fxToggles = useUIStore(s => s.fxToggles);
  const toggleFX = useUIStore(s => s.toggleFX);
  const [backendUrl, setBackendUrl] = useState('http://localhost:8000');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      style={{ flex: 1, overflow: 'auto', maxWidth: 640, margin: '0 auto', padding: '16px 0' }}
    >
      {/* Header */}
      <div style={{ padding: '4px 24px 16px', borderBottom: '1px solid var(--border-dim)', marginBottom: 0 }}>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 14, letterSpacing: 4, color: 'var(--phantom-cyan)', textTransform: 'uppercase', textShadow: '0 0 12px rgba(0,212,255,0.4)' }}>
          System Configuration
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
          NexusSwarm v1.0 · Mission Control Interface
        </div>
      </div>

      {/* Backend */}
      <motion.div variants={panelReveal} className="settings-section">
        <div className="settings-label">Backend Connection</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            className="neon-input"
            value={backendUrl}
            onChange={e => setBackendUrl(e.target.value)}
            placeholder="http://localhost:8000"
            style={{ flex: 1 }}
          />
          <motion.button
            className={`btn-neon${saved ? ' btn-success' : ''}`}
            onClick={handleSave}
            whileTap={{ scale: 0.95 }}
          >
            {saved ? '✓ Saved' : 'Save'}
          </motion.button>
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', marginTop: 8 }}>
          WebSocket: {backendUrl.replace('http', 'ws')}/ws
        </div>
      </motion.div>

      {/* Visual FX */}
      <motion.div variants={panelReveal} className="settings-section">
        <div className="settings-label">Visual Effects</div>
        <ToggleRow label="Particle Field" desc="Background floating particles with mouse repel" value={fxToggles.particles} onChange={() => toggleFX('particles')} />
        <ToggleRow label="Scanlines" desc="CRT scanline overlay effect" value={fxToggles.scanlines} onChange={() => toggleFX('scanlines')} />
        <ToggleRow label="Parallax" desc="Depth layers on scroll" value={fxToggles.parallax} onChange={() => toggleFX('parallax')} />
        <ToggleRow label="Bloom FX" desc="Glow and neon bloom on UI elements" value={fxToggles.bloom} onChange={() => toggleFX('bloom')} />
      </motion.div>

      {/* Demo Scenarios */}
      <motion.div variants={panelReveal} className="settings-section">
        <div className="settings-label">Demo Scenarios</div>
        {['scenario_90s.json', 'scenario_flood.json', 'scenario_fire.json'].map(s => (
          <div key={s} className="settings-row">
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>{s}</div>
            <motion.button
              className="btn-neon"
              style={{ padding: '4px 10px', fontSize: 9 }}
              whileTap={{ scale: 0.95 }}
            >
              Load
            </motion.button>
          </div>
        ))}
      </motion.div>

      {/* System info */}
      <motion.div variants={panelReveal} className="settings-section">
        <div className="settings-label">System Info</div>
        {[
          ['Interface Version', 'NexusSwarm UI v2.0'],
          ['React', '19.x + Vite 8.x'],
          ['Rendering', 'Pixi.js v8 WebGL + D3 v7'],
          ['State', 'Zustand v5'],
          ['Animation', 'Framer Motion v12'],
        ].map(([k, v]) => (
          <div key={k} className="settings-row">
            <span style={{ fontFamily: 'var(--font-hud)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1 }}>{k}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>{v}</span>
          </div>
        ))}
      </motion.div>

      {/* Danger zone */}
      <motion.div variants={panelReveal} className="settings-section">
        <div className="settings-label" style={{ color: 'var(--red-alert)' }}>Danger Zone</div>
        <div className="settings-row">
          <div>
            <div style={{ fontFamily: 'var(--font-hud)', fontSize: 11, color: 'var(--text-primary)' }}>Reset All Data</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>Clears analytics, heatmap, and event log</div>
          </div>
          <motion.button className="btn-neon btn-danger" style={{ padding: '5px 12px', fontSize: 9 }} whileTap={{ scale: 0.95 }}>
            Reset
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

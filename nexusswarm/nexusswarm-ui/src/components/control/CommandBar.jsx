import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWorldStore } from '../../store/worldStore';
import { useUIStore } from '../../store/uiStore';
import { pressSink } from '../../animations/microInteractions';

const GHOST_TEXTS = [
  'Send Phantom to northern sector...',
  'All drones converge on grid [40, 20]...',
  'Scout the eastern perimeter...',
  'Prioritize survivor at quadrant B4...',
  'Recall Hermes to base for repairs...',
  'Establish comms relay at [60, 30]...',
];

const SUGGESTIONS = [
  'Send Phantom to northern edge',
  'All drones converge on sector 7',
  'Prioritize survivor rescue',
  'Recall Hermes to base',
  'Scout sector 5 perimeter',
  'Establish comms relay',
];

export default function CommandBar() {
  const [directive, setDirective] = useState('');
  const [ghostIdx, setGhostIdx] = useState(0);
  const [showSugs, setShowSugs] = useState(false);
  const [rippling, setRippling] = useState(false);
  const [ripplePos, setRipplePos] = useState({ x: 0, y: 0 });
  const inputRef = useRef(null);

  const { issueCommand, startSimulation, loadDemo, stressTest, downloadAuditLog } = useWorldStore();
  const { triggerFX, triggerRipple, setRoute } = useUIStore();

  const filteredSugs = directive.length > 0
    ? SUGGESTIONS.filter(s => s.toLowerCase().includes(directive.toLowerCase()))
    : [];

  useEffect(() => {
    if (!directive) {
      const t = setInterval(() => setGhostIdx(i => i + 1), 3500);
      return () => clearInterval(t);
    }
  }, [directive]);

  const handleSend = useCallback(async (e) => {
    if (!directive.trim()) return;
    const rect = e?.currentTarget?.getBoundingClientRect();
    if (rect) {
      setRipplePos({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    }
    setRippling(true);
    setTimeout(() => setRippling(false), 700);
    triggerRipple({ x: window.innerWidth / 2, y: window.innerHeight });
    await issueCommand(directive);
    setDirective('');
    setShowSugs(false);
  }, [directive, issueCommand, triggerRipple]);

  const handleKey = (e) => {
    if (e.key === 'Enter') handleSend(e);
    if (e.key === 'Escape') { setShowSugs(false); setDirective(''); }
  };

  return (
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8, height: '100%', position: 'relative' }}>
      {/* Label */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
        <div style={{ width: 6, height: 6, background: 'var(--phantom-cyan)', borderRadius: '50%', boxShadow: '0 0 8px var(--phantom-cyan)' }} />
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, letterSpacing: 2, color: 'var(--phantom-cyan)', textTransform: 'uppercase', fontWeight: 700 }}>
          COMMAND UPLINK
        </div>
      </div>

      {/* Input row */}
      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          className="neon-input"
          value={directive}
          onChange={e => { setDirective(e.target.value); setShowSugs(true); }}
          onKeyDown={handleKey}
          onFocus={() => { setGhostIdx(i => i + 1); setShowSugs(true); }}
          onBlur={() => setTimeout(() => setShowSugs(false), 200)}
          placeholder={directive ? "" : `TYPE: ${GHOST_TEXTS[ghostIdx % GHOST_TEXTS.length]}`}
          style={{ 
            padding: '14px 44px 14px 16px', 
            fontSize: 13, 
            background: 'rgba(0, 30, 50, 0.4)',
            border: '1px solid rgba(0, 212, 255, 0.5)',
            boxShadow: 'inset 0 0 16px rgba(0,212,255,0.05)',
            cursor: 'text'
          }}
        />
        {/* Send arrow button */}
        <motion.button
          onClick={handleSend}
          whileTap={pressSink}
          whileHover={{ backgroundColor: 'rgba(0,212,255,0.3)', scale: 1.05 }}
          style={{
            position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
            background: 'rgba(0,212,255,0.15)', border: '1px solid rgba(0,212,255,0.5)',
            borderRadius: 4, color: '#fff',
            width: 32, height: 32, cursor: 'pointer', fontSize: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 10px rgba(0,212,255,0.2)'
          }}
        >SEND</motion.button>

        {/* Suggestions dropdown */}
        <AnimatePresence>
          {showSugs && filteredSugs.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              style={{
                position: 'absolute', bottom: '100%', left: 0, right: 0,
                background: 'rgba(5,8,16,0.98)', border: '1px solid rgba(0,212,255,0.2)',
                borderRadius: 6, overflow: 'hidden', zIndex: 100, marginBottom: 8,
                boxShadow: '0 -8px 32px rgba(0,0,0,0.6)',
              }}
            >
              {filteredSugs.slice(0, 4).map((s, i) => (
                <motion.div
                  key={i}
                  onMouseDown={() => { setDirective(s); setShowSugs(false); inputRef.current?.focus(); }}
                  whileHover={{ backgroundColor: 'rgba(0,212,255,0.08)' }}
                  style={{
                    padding: '8px 12px', fontFamily: 'var(--font-mono)', fontSize: 11,
                    color: 'var(--text-secondary)', cursor: 'pointer', borderBottom: '1px solid rgba(0,212,255,0.05)',
                  }}
                >
                  {s}
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Button grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        <motion.button
          className="btn-neon"
          onClick={handleSend}
          whileTap={pressSink}
          whileHover={{ scale: 1.02 }}
          animate={rippling ? { boxShadow: ['0 0 0 rgba(0,212,255,0)', '0 0 30px rgba(0,212,255,0.6)', '0 0 0 rgba(0,212,255,0)'] } : {}}
          style={{ gridColumn: '1 / -1', padding: '10px', background: 'rgba(0,212,255,0.1)' }}
        >
          FORCE PUSH DIRECTIVE
        </motion.button>

        <motion.button className="btn-neon" onClick={startSimulation} whileTap={pressSink} style={{ fontSize: 9 }}>
          ▶ START SIM
        </motion.button>
        <motion.button className="btn-neon" onClick={loadDemo} whileTap={pressSink} style={{ fontSize: 9 }}>
          ⬛ DEMO
        </motion.button>
        <motion.button className="btn-neon btn-danger" onClick={stressTest} whileTap={pressSink} style={{ fontSize: 9 }}>
          ⚡ STRESS
        </motion.button>
        <motion.button
          className="btn-neon"
          onClick={() => setRoute('replay')}
          whileTap={pressSink}
          style={{ fontSize: 9 }}
        >
          ⏮ REPLAY
        </motion.button>
      </div>

      {/* Footer note */}
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--text-muted)', lineHeight: 1.4, borderTop: '1px solid rgba(26,37,53,0.5)', paddingTop: 6 }}>
        CMDR → Directives assessed for risk. Drones may refuse.
      </div>
    </div>
  );
}

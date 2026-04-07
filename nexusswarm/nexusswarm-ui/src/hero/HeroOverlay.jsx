import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const STATUS_MSGS = [
  "SWARM INITIALIZING...",
  "DEPLOYING RECONNAISSANCE AGENTS...",
  "MAPPING UNKNOWN TERRAIN...",
  "COGNITIVE MESH ACTIVE...",
  "CROSS-REFERENCING SECTOR DATA...",
  "ALL 24 AGENTS OPERATIONAL...",
  "AWAITING COMMANDER AUTHORIZATION..."
];

function TypewriterText({ text, speed = 40, delay = 0, style }) {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    let cancelled = false;
    let i = 0;
    setDisplayed('');

    const startTimer = setTimeout(() => {
      const interval = setInterval(() => {
        if (cancelled) return;
        setDisplayed(text.substring(0, i + 1));
        i++;
        if (i >= text.length) clearInterval(interval);
      }, speed);
      return () => clearInterval(interval);
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
    };
  }, [text, speed, delay]);

  return <span style={style}>{displayed}</span>;
}

export default function HeroOverlay({ seq, coverage, engine, onEnter, onTitleHover, exiting }) {
  const [statusIdx, setStatusIdx] = useState(0);

  useEffect(() => {
    if (!seq.showStatus || exiting) return;
    const int = setInterval(() => {
      setStatusIdx(prev => (prev + 1) % STATUS_MSGS.length);
    }, 4000);
    return () => clearInterval(int);
  }, [seq.showStatus, exiting]);

  if (exiting) {
     return null; // Let the pulse cover everything
  }

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}>
      
      {/* SCANLINE */}
      {seq.showScanline && (
        <motion.div
           initial={{ top: '-5%' }}
           animate={{ top: '105%' }}
           transition={{ duration: 1.5, ease: 'linear' }}
           style={{
             position: 'absolute', left: 0, right: 0, height: '2px',
             background: 'rgba(0, 212, 255, 0.4)',
             boxShadow: '0 0 10px rgba(0, 212, 255, 0.5)'
           }}
        />
      )}

      {/* TOP BAR */}
      <AnimatePresence>
        {seq.isComplete && (
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            style={{
              position: 'absolute', top: 0, left: 0, right: 0,
              padding: '10px 20px',
              display: 'flex', justifyContent: 'space-between',
              fontFamily: 'var(--font-mono)', fontSize: '10px',
              letterSpacing: '0.3em', color: 'rgba(0, 212, 255, 0.5)',
              borderBottom: '1px solid rgba(0, 212, 255, 0.1)'
            }}
          >
            <span>NEXUSSWARM</span>
            <span style={{ color: '#fff' }}>T-0000 · HERO PHASE · PRE-MISSION</span>
            <span>DISTRIBUTED COGNITIVE SWARM INTELLIGENCE SYSTEM</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TITLES (Center/Left) */}
      <div 
        style={{
          position: 'absolute', top: '45%', left: '15%', transform: 'translateY(-50%)',
          display: 'flex', flexDirection: 'column', // pointerEvents block for hover
          pointerEvents: 'auto'
        }}
        onMouseEnter={() => onTitleHover?.(true)}
        onMouseLeave={() => onTitleHover?.(false)}
      >
         {seq.showTitle && (
            <div style={{
              fontFamily: 'var(--font-mono)', fontWeight: 'bold', fontSize: '56px',
              color: '#ffffff', letterSpacing: '0.18em',
              textShadow: '0 0 40px rgba(0,212,255,0.5)',
              marginBottom: '4px'
            }}>
              <TypewriterText text="NEXUSSWARM" speed={50} delay={0} />
            </div>
         )}
         {seq.showSubtitle && (
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(0,212,255,0.65)',
              letterSpacing: '0.4em', marginBottom: '12px'
            }}>
              <TypewriterText text="DISTRIBUTED COGNITIVE SWARM INTELLIGENCE" speed={30} delay={200} />
            </div>
         )}
         {seq.showDesc && (
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255,255,255,0.35)',
              letterSpacing: '0.15em', marginBottom: '32px'
            }}>
              <TypewriterText text="24 AUTONOMOUS AGENTS · 0 CENTRAL CONTROLLERS" speed={25} delay={400} />
            </div>
         )}
         {seq.showButton && (
            <div style={{ display: 'flex', gap: '16px' }}>
              <motion.button
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                whileHover={{ 
                    backgroundColor: 'rgba(0, 212, 255, 0.05)', 
                    borderColor: 'rgba(0, 212, 255, 0.8)',
                    boxShadow: '0 0 25px rgba(0, 212, 255, 0.2)' 
                }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onEnter?.()}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(0, 212, 255, 0.5)',
                  color: '#fff',
                  fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.4em',
                  padding: '14px', width: '220px', cursor: 'pointer', outline: 'none',
                  position: 'relative', overflow: 'hidden'
                }}
              >
                ▶ ENTER MISSION
                <span className="btn-glow" />
              </motion.button>
              
              <motion.button
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
                onClick={() => onEnter?.()}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: 'rgba(255,255,255,0.4)',
                  fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.2em',
                  padding: '14px', width: '120px', cursor: 'pointer', outline: 'none',
                }}
              >
                SKIP INTRO
              </motion.button>
            </div>
         )}
      </div>

      {/* STATUS MESAAGES (Bottom-Left) */}
      <AnimatePresence mode="wait">
         {seq.showStatus && (
           <motion.div
              layout
              key={statusIdx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              style={{ position: 'absolute', bottom: '30px', left: '30px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#00d4ff' }}
           >
              {">> "}<TypewriterText text={STATUS_MSGS[statusIdx]} speed={30} delay={0} />
           </motion.div>
         )}
      </AnimatePresence>

      {/* FULL SECTOR MAPPED (Bottom-Left slightly above) */}
      {seq.isComplete && (
         <motion.div
           initial={{ opacity: 0 }}
           animate={{ opacity: [0, 1, 0, 1] }}
           transition={{ duration: 1.2 }}
           style={{ position: 'absolute', bottom: '50px', left: '30px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#00ff88', letterSpacing: '0.15em' }}
         >
           FULL SECTOR MAPPED
         </motion.div>
      )}

      {/* DRONE COUNTER (Bottom-Right) */}
      {seq.showCounter && (
         <motion.div
           initial={{ opacity: 0 }}
           animate={{ opacity: 1 }}
           style={{ position: 'absolute', bottom: '30px', right: '30px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#555', letterSpacing: '0.15em', textAlign: 'right' }}
         >
           <div style={{ color: '#fff', fontSize: '14px', marginBottom: '2px' }}>{coverage}%</div>
           COVERAGE
         </motion.div>
      )}

      {/* ROLES (Corners) */}
      {seq.showRoles && (
         <>
           <RoleLabel role="SCOUT" color="#00d4ff" top="60px" left="30px" engine={engine} />
           <RoleLabel role="GUARD" color="#ffaa00" top="60px" right="30px" engine={engine} />
           <RoleLabel role="RELAY" color="#9988ff" bottom="90px" left="30px" engine={engine} />
           <RoleLabel role="RESCUE" color="#00ff88" bottom="90px" right="30px" engine={engine} />
         </>
      )}

      <style>{`
        .btn-glow {
          position: absolute;
          top: 0; left: -100%; width: 50%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(0,212,255,0.4), transparent);
          animation: sweep 3s infinite linear;
        }
        @keyframes sweep {
          0% { left: -100%; }
          100% { left: 200%; }
        }
      `}</style>
    </div>
  );
}

// Draw label and connect it to nearest drone matching that role using an SVG overlay
function RoleLabel({ role, color, top, left, bottom, right, engine }) {
   const [pos, setPos] = useState(null);

   useEffect(() => {
      let rAF;
      const update = () => {
         // Performance optimization: Read from ref instead of React state
         if (engine && engine.dronePositionsRef) {
             const drones = engine.dronePositionsRef.current || [];
             let closest = null;
             let cDist = Infinity;
             
             // Calculate our screen origin
             let ox = left ? 30 : window.innerWidth - 30;
             let oy = top ? 60 : window.innerHeight - 90;

             for (let d of drones) {
                 if (d.rx.role === role && d.active) {
                     const dToMe = Math.hypot(d.x - ox, d.y - oy);
                     if (dToMe < cDist) { cDist = dToMe; closest = d; }
                 }
             }
             if (closest) setPos({ x: closest.x, y: closest.y, ox, oy });
         }
         rAF = requestAnimationFrame(update);
      };
      rAF = requestAnimationFrame(update);
      return () => cancelAnimationFrame(rAF);
   }, [engine, role, top, left, bottom, right]);

   return (
      <div style={{ position: 'absolute', top, left, bottom, right, pointerEvents: 'none' }}>
         <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color, letterSpacing: '0.2em' }}>
            {role}
         </motion.div>
         {pos && (
            <svg style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', overflow: 'visible', zIndex: -1 }}>
               <line x1={pos.ox} y1={pos.oy + 15} x2={pos.x} y2={pos.y} stroke={color} strokeWidth="0.5" strokeDasharray="2 4" strokeOpacity="0.4" />
            </svg>
         )}
      </div>
   );
}

import React, { useEffect, useRef, useState } from 'react';
import { useWorldStore } from '../store/worldStore';

// Typewriter hook
function useTypewriter(text, msPerChar = 20, enabled = true) {
  const [length, setLength] = useState(enabled ? 0 : (text?.length ?? 0));

  useEffect(() => {
    if (!enabled || !text) {
      setLength(text?.length ?? 0);
      return;
    }
    let current = 0;
    let lastTime = performance.now();
    let frameId;

    const tick = (now) => {
      const delta = now - lastTime;
      if (delta >= msPerChar) {
        const add = Math.floor(delta / msPerChar);
        current = Math.min(text.length, current + add);
        setLength(current);
        lastTime = now - (delta % msPerChar);
      }
      if (current < text.length) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [text, enabled, msPerChar]);

  return text ? text.substring(0, length) : '';
}

function HypothesisRow({ hyp, index, animate }) {
  const claim = useTypewriter(hyp.claim || '', 20, animate);

  return (
    <div style={{
      marginBottom: 12,
      padding: '8px 12px',
      background: 'rgba(153,136,255,0.07)',
      borderLeft: '2px solid #9988ff',
      borderRadius: 4,
      animation: animate ? 'slide-in 0.3s ease-out' : 'none',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ color: '#9988ff', fontSize: 10, fontFamily:'var(--font-hud)',
                       letterSpacing: 2, fontWeight: 700 }}>
          HYPOTHESIS {String(index + 1).padStart(2, '0')} → {(hyp.assigned_to || '').toUpperCase()}
        </span>
        <span style={{ color: '#555', fontSize: 10 }}>
          conf: {hyp.confidence?.toFixed(2) ?? '?.??'}
        </span>
      </div>
      <div style={{ color: '#aab0c0', fontSize: 12, lineHeight: 1.6, fontFamily: 'var(--font-mono)' }}>
        "{animate ? claim : (hyp.claim || '')}"
      </div>
    </div>
  );
}

export default function LastBreathModal() {
  const showLastBreath = useWorldStore(s => s.showLastBreath);
  const lastBreathEvent = useWorldStore(s => s.lastBreathEvent);
  const lastBreathDrone = useWorldStore(s => s.lastBreathDrone);
  const drones = useWorldStore(s => s.drones);

  const [visible, setVisible] = useState(false);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (showLastBreath) {
      setVisible(true);
      setAnimating(true);
    } else {
      // Slide down before hiding
      setTimeout(() => setVisible(false), 600);
      setAnimating(false);
    }
  }, [showLastBreath]);

  if (!visible || !lastBreathEvent) return null;

  const droneId = lastBreathDrone || lastBreathEvent.drone || 'hermes';
  const droneName = droneId.charAt(0).toUpperCase() + droneId.slice(1);
  const hypotheses = lastBreathEvent.hypotheses || [];
  const farewell = lastBreathEvent.farewell || `The swarm must continue. — ${droneName}`;
  const tick = lastBreathEvent.tick ?? 0;
  const drone = drones[droneId];
  const battery = drone?.battery ?? 0;

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      background: 'rgba(1,2,5,0.92)',
      zIndex: 300,
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center',
      paddingBottom: 32,
      animation: animating ? 'fade-in 0.5s ease-out' : 'none',
    }}>
      <div style={{
        background: '#0c1420',
        border: '2px solid #9988ff',
        borderRadius: 8,
        padding: 28,
        maxWidth: 520,
        width: '92%',
        boxShadow: '0 0 80px rgba(153,136,255,0.25), 0 0 20px rgba(153,136,255,0.1)',
        animation: animating ? 'slide-up 0.5s cubic-bezier(0.25,0.46,0.45,0.94)' : 'none',
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 4,
                        color: '#9988ff', fontFamily: 'var(--font-hud)',
                        textTransform: 'uppercase', marginBottom: 4 }}>
            {droneName} · FINAL BROADCAST
          </div>
          <div style={{ fontSize: 10, color: '#555', letterSpacing: 2 }}>
            T={String(tick).padStart(3, '0')} · COGNITIVE MEMORY TRANSFER
          </div>
        </div>

        {/* Battery bar */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between',
                        fontSize: 10, color: '#ff4444', marginBottom: 4,
                        fontFamily: 'var(--font-mono)' }}>
            <span>Battery: {Math.round(battery)}%</span>
            <span style={{ animation: 'blink 0.5s infinite' }}>⚠ CRITICAL</span>
          </div>
          <div style={{ height: 4, background: '#111', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${battery}%`,
              background: '#ff4444',
              borderRadius: 2,
              transition: 'width 1s ease',
            }} />
          </div>
        </div>

        {/* Transmitting status */}
        <div style={{ textAlign: 'center', fontSize: 11, color: '#9988ff',
                      letterSpacing: 3, marginBottom: 20, fontFamily: 'var(--font-mono)',
                      animation: 'pulse-text 1s infinite' }}>
          TRANSMITTING COGNITIVE MEMORY...
        </div>

        {/* Hypotheses */}
        {hypotheses.map((hyp, i) => (
          <HypothesisRow key={i} hyp={hyp} index={i} animate={animating} />
        ))}

        {/* Farewell — slowest typewriter */}
        <FarewellLine text={farewell} animate={animating} />

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 10,
                      color: '#3a4a5a', letterSpacing: 2, fontFamily: 'var(--font-mono)',
                      borderTop: '1px solid #1a2535', paddingTop: 12 }}>
          ── SIGNING OFF ────────────────── T={String(tick).padStart(3,'0')} ──
        </div>
        <div style={{ textAlign: 'center', marginTop: 8, fontSize: 10,
                      color: '#555', fontFamily: 'var(--font-mono)' }}>
          SWARM INHERITING MEMORY · AUTO-CLOSING IN 8s
        </div>
      </div>
    </div>
  );
}

function FarewellLine({ text, animate }) {
  const displayed = useTypewriter(text, 8, animate);  // 8ms/char — slowest

  return (
    <div style={{
      marginTop: 16,
      padding: '12px 16px',
      borderTop: '1px solid #1a2535',
      fontStyle: 'italic',
      color: '#7a8fa8',
      fontSize: 12,
      lineHeight: 1.7,
      fontFamily: 'var(--font-mono)',
    }}>
      "{animate ? displayed : text}"
    </div>
  );
}

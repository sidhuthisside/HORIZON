import React, { useEffect } from 'react';
import { useWorldStore } from '../store/worldStore';
import gsap from 'gsap';

export default function AmbientIntelligence() {
  const threatLevel = useWorldStore(s => s.threatLevel);
  const votes = useWorldStore(s => s.votes) || [];
  const tick = useWorldStore(s => s.tick);

  // 1. CSS variable color temperature shift based on threat
  useEffect(() => {
    const hue = threatLevel === 0 ? '#00d4ff' :
                threatLevel === 1 ? '#00ddaa' :
                threatLevel === 2 ? '#ffaa00' : '#ff4444';
    document.documentElement.style.setProperty('--cyan', hue);
  }, [threatLevel]);

  // 2. Screen pulse on refusal
  useEffect(() => {
    const activeRefusal = votes.find(v => v.type === 'refusal' && v.active);
    if (activeRefusal) {
      gsap.fromTo(document.body,
        { filter: 'brightness(1)' },
        { filter: 'brightness(1.4)', duration: 0.1, yoyo: true, repeat: 3 }
      );
    }
  }, [votes]);

  // 3. Heartbeat — subtle brightness pulse synced to tick
  useEffect(() => {
    gsap.fromTo('#root',
      { filter: 'brightness(1)' },
      { filter: 'brightness(1.03)', duration: 0.15, yoyo: true, repeat: 1, ease: 'power1.inOut' }
    );
  }, [tick]);

  return null; // no DOM output
}

export function ScanlineOverlay() {
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 9999,
      background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0, 0, 0, 0.03) 2px, rgba(0, 0, 0, 0.03) 4px)'
    }} />
  );
}

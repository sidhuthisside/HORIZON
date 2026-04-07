import React, { useEffect } from 'react';
import { useWorldStore } from '../store/worldStore';
import gsap from 'gsap';

export default function RefusalAlert() {
  const votes = useWorldStore(state => state.votes) || [];
  const activeRefusal = votes.find(v => v.type === 'refusal' && v.active);

  useEffect(() => {
    if (activeRefusal) {
      const tl = gsap.timeline();
      tl.fromTo('.refusal-alert',
        { x: 300, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.35, ease: 'back.out' }
      );
      
      // Border pulses 3 times
      tl.to('.refusal-alert', { 
        borderColor: '#ff4444', 
        boxShadow: '0 0 20px rgba(255, 68, 68, 0.5)',
        duration: 0.2, 
        yoyo: true, 
        repeat: 5 
      }, "+=0.1");

      const hideTimer = setTimeout(() => {
        gsap.to('.refusal-alert', { x: 300, opacity: 0, duration: 0.4, ease: 'power2.in' });
      }, 12000);

      return () => {
        clearTimeout(hideTimer);
        gsap.killTweensOf('.refusal-alert');
      };
    }
  }, [activeRefusal]);

  if (!activeRefusal) return null;

  return (
    <div className="refusal-alert" style={{
      position: 'fixed',
      top: '60px',
      right: '20px',
      width: '320px',
      background: 'rgba(5, 8, 16, 0.95)',
      border: '1px solid rgba(255, 68, 68, 0.3)',
      borderRadius: '6px',
      padding: '16px',
      zIndex: 9999,
      pointerEvents: 'none'
    }}>
      <div style={{ color: '#ff4444', fontSize: '11px', letterSpacing: '0.2em', fontWeight: 'bold' }}>
        ▲ DIRECTIVE REFUSED
      </div>
      <div style={{ marginTop: '8px', fontSize: '12px', color: '#ccc' }}>
        The swarm has engaged veto protocols on the recent directive due to extreme risk profile.
      </div>
    </div>
  );
}

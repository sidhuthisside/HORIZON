import React, { useEffect, useRef } from 'react';
import { useWorldStore } from '../store/worldStore';

const DRONE_COLORS = {
  phantom: '#00d4ff',
  aegis:   '#ffaa00',
  hermes:  '#9988ff',
  atlas:   '#00ff88',
};

export default function MapOverlays() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let cancelled = false;

    function renderLoop() {
      if (cancelled) return;
      
      const state = useWorldStore.getState();
      const drones = state.drones || {};
      const votes = state.votes || [];
      const grid = state.grid || [];
      const tick = state.tick;
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const time = Date.now() / 1000;

      // 1. Inter-Drone Resonance Lines (Relay connectivity)
      const droneIds = Object.keys(drones);
      for (let i = 0; i < droneIds.length; i++) {
        for (let j = i + 1; j < droneIds.length; j++) {
          const d1 = drones[droneIds[i]];
          const d2 = drones[droneIds[j]];
          if (!d1.position || !d2.position || !d1.alive || !d2.alive) continue;
          
          const x1 = d1.position[0] * 8 + 4;
          const y1 = d1.position[1] * 8 + 4;
          const x2 = d2.position[0] * 8 + 4;
          const y2 = d2.position[1] * 8 + 4;
          
          const dist = Math.sqrt((x1-x2)**2 + (y1-y2)**2);
          if (dist < 120) { // Comm range
            ctx.beginPath();
            const grad = ctx.createLinearGradient(x1, y1, x2, y2);
            grad.addColorStop(0, DRONE_COLORS[droneIds[i]]);
            grad.addColorStop(1, DRONE_COLORS[droneIds[j]]);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 0.5 + Math.sin(time * 3) * 0.2;
            ctx.globalAlpha = 0.2 * (1 - dist / 120);
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      }

      // 2. Neural Pulse Scan (Replaces static dashed circles)
      Object.keys(drones).forEach(id => {
        const drone = drones[id];
        if (!drone.position || !drone.alive) return;
        const x = drone.position[0] * 8 + 4;
        const y = drone.position[1] * 8 + 4;
        
        // Multi-stage pulse
        const pulseCount = 2;
        for (let p = 0; p < pulseCount; p++) {
          const progress = ((time * 0.6) + (p / pulseCount)) % 1;
          const radius = progress * 48; // Max range 48px (~6 cells)
          
          ctx.beginPath();
          ctx.strokeStyle = DRONE_COLORS[id];
          ctx.lineWidth = 1;
          ctx.globalAlpha = (1 - progress) * 0.4;
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Static core range (faint)
        ctx.beginPath();
        ctx.strokeStyle = DRONE_COLORS[id];
        ctx.lineWidth = 0.5;
        ctx.globalAlpha = 0.1;
        ctx.arc(x, y, 40, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1.0;

      // 2. Vote zone indicator (example logic: draw over entire map or specific sectors if applicable)
      const activeVote = votes.find(v => v.active);
      if (activeVote) {
        ctx.fillStyle = 'rgba(255, 170, 0, 0.05)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // 3 & 4. Threat halos & Confirmed survivor stars
      if (grid.length === 80) {
        for (let y = 0; y < 80; y++) {
          for (let x = 0; x < 80; x++) {
            const cell = grid[y][x];
            const px = x * 8 + 4;
            const py = y * 8 + 4;

            if (cell.threat) {
              const pulse = (Math.sin(time * 5 + x) + 1) / 2;
              ctx.beginPath();
              ctx.strokeStyle = `rgba(255, 68, 68, ${0.2 + pulse * 0.4})`;
              ctx.lineWidth = 2;
              ctx.arc(px, py, 12, 0, Math.PI * 2);
              ctx.stroke();
            }

            if (cell.survivor?.confirmed) {
              // Draw star
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(time);
              ctx.beginPath();
              for (let i = 0; i < 5; i++) {
                ctx.lineTo(Math.cos((18 + i * 72) * Math.PI / 180) * 6,
                           -Math.sin((18 + i * 72) * Math.PI / 180) * 6);
                ctx.lineTo(Math.cos((54 + i * 72) * Math.PI / 180) * 2.5,
                           -Math.sin((54 + i * 72) * Math.PI / 180) * 2.5);
              }
              ctx.closePath();
              ctx.fillStyle = '#00ff88';
              ctx.shadowColor = '#00ff88';
              ctx.shadowBlur = 10;
              ctx.fill();
              ctx.restore();
            }
          }
        }
      }

      requestAnimationFrame(renderLoop);
    }
    
    renderLoop();

    return () => { cancelled = true; };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      width={640} 
      height={640} 
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 10
      }} 
    />
  );
}

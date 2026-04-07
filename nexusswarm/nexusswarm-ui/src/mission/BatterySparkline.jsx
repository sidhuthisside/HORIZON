import React, { useEffect, useRef } from 'react';
import { useWorldStore } from '../store/worldStore';

export default function BatterySparkline({ droneId }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let cancelled = false;

    function render() {
      if (cancelled) return;
      
      const history = useWorldStore.getState().droneHistory[droneId] || [];
      if (history.length === 0) {
        requestAnimationFrame(render);
        return;
      }
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const w = canvas.width;
      const h = canvas.height;
      const lastVal = history[history.length - 1];
      
      let color = '#00ff88';
      if (lastVal <= 50) color = '#ffaa00';
      if (lastVal <= 20) color = '#ff4444';
      
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      
      const step = w / 30; // 30 history points
      history.forEach((val, i) => {
        const x = i * step;
        const _y = h - (val / 100) * h;
        const y = Math.max(1, Math.min(h - 1, _y)); // padding
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      
      ctx.stroke();

      // Only update roughly every 500ms since battery is slow data
      // but we use rAF to schedule it smoothly rather than intervals to ensure cleanup and sync
      setTimeout(() => {
        requestAnimationFrame(render);
      }, 500);
    }
    
    requestAnimationFrame(render);

    return () => { cancelled = true; };
  }, [droneId]);

  return <canvas ref={canvasRef} width={80} height={20} style={{ width: 80, height: 20 }} />;
}

import { useEffect, useRef, useCallback } from 'react';
import { useWorldStore } from '../store/worldStore';

const CELL_SIZE = 8;
const GRID_W = 80;
const GRID_H = 80;
const W = GRID_W * CELL_SIZE;
const H = GRID_H * CELL_SIZE;

const DRONE_COLORS = {
  phantom: '#00d4ff',
  aegis:   '#ffaa00',
  hermes:  '#9988ff',
  atlas:   '#00ff88',
};

function hexToRgb(hex, alpha = 1) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function lerpHex(h1, h2, t) {
  const r1=parseInt(h1.slice(1,3),16), g1=parseInt(h1.slice(3,5),16), b1=parseInt(h1.slice(5,7),16);
  const r2=parseInt(h2.slice(1,3),16), g2=parseInt(h2.slice(3,5),16), b2=parseInt(h2.slice(5,7),16);
  const r=Math.round(r1+(r2-r1)*t).toString(16).padStart(2,'0');
  const g=Math.round(g1+(g2-g1)*t).toString(16).padStart(2,'0');
  const b=Math.round(b1+(b2-b1)*t).toString(16).padStart(2,'0');
  return `#${r}${g}${b}`;
}

const CELL_COLORS = {
  unknown:   '#050508',
  open:      '#0d1520',
  road:      '#1a2535',
  rubble:    '#2a2018',
  building:  '#1a2540',
  flood:     '#0a2040',
  fire:      '#6a1a05',
  void:      '#020305',
  collapsed: '#1a1008',
};

export default function TheaterMap() {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const stateRef = useRef({ grid: {}, drones: {}, t: 0, trails: {phantom:[],aegis:[],hermes:[],atlas:[]}, showLastBreath: false });

  const { grid, drones, showLastBreath } = useWorldStore();

  // Sync state into ref for animation loop
  useEffect(() => {
    stateRef.current.grid = grid?.cells || {};
    stateRef.current.drones = drones || {};
    stateRef.current.showLastBreath = showLastBreath;
  }, [grid, drones, showLastBreath]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { grid: cells, drones: drs, t, trails } = stateRef.current;

    // Background
    ctx.fillStyle = '#020408';
    ctx.fillRect(0, 0, W, H);

    // Draw cells
    for (const [key, cell] of Object.entries(cells)) {
      const [x, y] = key.split(',').map(Number);
      const px = x * CELL_SIZE, py = y * CELL_SIZE;
      const fi = cell.fire || 0;
      const fd = cell.flood || 0;

      let color = CELL_COLORS[cell.type] || CELL_COLORS.open;

      if (fi > 0.1) {
        const ft = (Math.sin(t * 5 + x * 0.4 + y * 0.3) + 1) / 2;
        color = lerpHex('#6a1a05', '#c04010', fi * ft);
      } else if (fd > 0) {
        const ft = (Math.sin(t * 1.5 + x * 0.1) + 1) / 2;
        color = lerpHex('#0a2040', '#1a3560', ft);
      }

      ctx.fillStyle = color;
      ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);

      // Smoke overlay
      if (cell.smoke) {
        ctx.fillStyle = 'rgba(10,10,14,0.55)';
        ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
      }

      // Disputed amber border
      if (cell.disputed) {
        ctx.strokeStyle = `rgba(255,170,0,${0.4 + 0.4 * Math.abs(Math.sin(t*2))})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(px+0.5, py+0.5, CELL_SIZE-1, CELL_SIZE-1);
      }

      // Survivor glow
      const sv = cell.survivor;
      if (sv) {
        const alpha = sv.confirmed ? 0.9 : 0.3 + 0.6 * Math.abs(Math.sin(t*2.5 + x + y));
        const r = sv.confirmed ? 3.5 : 2.5;
        const grd = ctx.createRadialGradient(px+4, py+4, 0, px+4, py+4, r*2);
        grd.addColorStop(0, `rgba(0,255,136,${alpha})`);
        grd.addColorStop(1, 'rgba(0,255,136,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(px-r, py-r, CELL_SIZE+r*2, CELL_SIZE+r*2);
        ctx.fillStyle = `rgba(0,255,136,${alpha})`;
        ctx.beginPath();
        ctx.arc(px+4, py+4, r, 0, Math.PI*2);
        ctx.fill();
      }

      // Threat X
      if (cell.threat) {
        ctx.strokeStyle = 'rgba(255,51,32,0.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px+1, py+1); ctx.lineTo(px+CELL_SIZE-1, py+CELL_SIZE-1);
        ctx.moveTo(px+CELL_SIZE-1, py+1); ctx.lineTo(px+1, py+CELL_SIZE-1);
        ctx.stroke();
      }
    }

    // Draw drone trails + icons
    for (const [id, drone] of Object.entries(drs)) {
      if (!drone?.position) continue;
      const color = DRONE_COLORS[id];
      const px = drone.position[0] * CELL_SIZE + CELL_SIZE/2;
      const py = drone.position[1] * CELL_SIZE + CELL_SIZE/2;

      // Update trail
      const trail = trails[id];
      const last = trail[trail.length-1];
      if (!last || Math.abs(last[0]-px) > 0.1 || Math.abs(last[1]-py) > 0.1) {
        trail.push([px, py]);
        if (trail.length > 10) trail.shift();
      }

      // Draw trail
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const alpha = (i / trail.length) * 0.35;
          ctx.strokeStyle = hexToRgb(color, alpha);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(trail[i-1][0], trail[i-1][1]);
          ctx.lineTo(trail[i][0], trail[i][1]);
          ctx.stroke();
        }
      }

      if (!drone.alive) {
        ctx.globalAlpha = 0.1;
      }

      // Drone-specific decorations
      if (id === 'hermes') {
        const pr = 8 + 2*Math.sin(t*2);
        ctx.strokeStyle = hexToRgb(color, 0.3);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI*2); ctx.stroke();
      }
      if (id === 'aegis' && drone.emotional_state === 'PROTESTING') {
        ctx.strokeStyle = hexToRgb(color, 0.8);
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI*2); ctx.stroke();
      }

      // Thinking ring
      const ringProgress = (t * 0.8) % 1;
      ctx.strokeStyle = hexToRgb(color, 1 - ringProgress);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(px, py, 5 + ringProgress * 10, 0, Math.PI*2); ctx.stroke();

      // Triangle icon
      const angle = headingToAngle(drone.heading || 'N');
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(4, 5);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();

      // Atlas crosshair
      if (id === 'atlas' && drone.emotional_state === 'CONVERGING') {
        ctx.strokeStyle = hexToRgb(color, 0.7);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px-9,py); ctx.lineTo(px+9,py);
        ctx.moveTo(px,py-9); ctx.lineTo(px,py+9);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
    }

    // Last-breath dim overlay
    if (stateRef.current.showLastBreath) {
      ctx.fillStyle = 'rgba(1,2,5,0.5)';
      ctx.fillRect(0, 0, W, H);
    }

    stateRef.current.t += 0.016;
    animRef.current = requestAnimationFrame(draw);
  }, []);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      style={{ display: 'block', imageRendering: 'pixelated' }}
    />
  );
}

function headingToAngle(h) {
  const map = { N:0, NE:Math.PI/4, E:Math.PI/2, SE:3*Math.PI/4,
                S:Math.PI, SW:5*Math.PI/4, W:3*Math.PI/2, NW:7*Math.PI/4 };
  return map[h] || 0;
}

import { useEffect, useRef, useCallback } from 'react';
import { useWorldStore } from '../store/worldStore';

const CELL_SIZE = 8;   // 8px per cell
const GRID_W = 80;
const GRID_H = 80;
const W = GRID_W * CELL_SIZE;  // 640px
const H = GRID_H * CELL_SIZE;  // 640px

const DRONE_COLORS = {
  phantom: '#00d4ff',
  aegis:   '#ffaa00',
  hermes:  '#9988ff',
  atlas:   '#00ff88',
};

// Exact cell colors per spec
const CELL_COLORS = {
  undiscovered: '#050810',
  road:         '#1a2535',
  rubble:       '#2a2018',
  fire:         '#8a2a05',
  flood:        '#0a2040',
  building:     '#1e1a2e',
  open:         '#152015',
  collapsed:    '#1a1008',
  void:         '#020305',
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

function headingToAngle(h) {
  const map = { N:0, NE:Math.PI/4, E:Math.PI/2, SE:3*Math.PI/4,
                S:Math.PI, SW:5*Math.PI/4, W:3*Math.PI/2, NW:7*Math.PI/4 };
  return map[h] || 0;
}

export default function TheaterMap() {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  // Smooth sprite positions per drone (for interpolation)
  const spritePos = useRef({
    phantom: { x: 39 * CELL_SIZE, y: 39 * CELL_SIZE },
    aegis:   { x: 40 * CELL_SIZE, y: 39 * CELL_SIZE },
    hermes:  { x: 39 * CELL_SIZE, y: 40 * CELL_SIZE },
    atlas:   { x: 40 * CELL_SIZE, y: 40 * CELL_SIZE },
  });

  const stateRef = useRef({
    grid: {},
    drones: {},
    t: 0,
    trails: { phantom:[], aegis:[], hermes:[], atlas:[] },
    showLastBreath: false,
    lastBreathDrone: null,
  });

  const grid = useWorldStore(s => s.grid);
  const drones = useWorldStore(s => s.drones);
  const showLastBreath = useWorldStore(s => s.showLastBreath);
  const lastBreathDrone = useWorldStore(s => s.lastBreathDrone);

  // Sync latest state into ref — animation loop reads from ref to avoid stale closures
  useEffect(() => {
    stateRef.current.grid = grid || {};
    stateRef.current.drones = drones || {};
    stateRef.current.showLastBreath = showLastBreath;
    stateRef.current.lastBreathDrone = lastBreathDrone;
  }, [grid, drones, showLastBreath, lastBreathDrone]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { grid: cells, drones: drs, t, trails } = stateRef.current;

    // ── Background ────────────────────────────────────────────
    ctx.fillStyle = '#020408';
    ctx.fillRect(0, 0, W, H);

    // ── Draw ALL cells unconditionally (Step 3: no dirty flags) ─
    // First draw the undiscovered base for entire grid
    ctx.fillStyle = CELL_COLORS.undiscovered;
    ctx.fillRect(0, 0, W, H);

    // Then overlay each cell we have data for
    for (const [key, cell] of Object.entries(cells)) {
      const [x, y] = key.split(',').map(Number);
      if (x < 0 || x >= GRID_W || y < 0 || y >= GRID_H) continue;
      const px = x * CELL_SIZE;
      const py = y * CELL_SIZE;

      // Determine cell color
      let color;
      if (!cell.discovered) {
        color = CELL_COLORS.undiscovered;  // #050810 — near black
      } else {
        const fi = cell.fire_intensity || 0;
        const fd = cell.flood_depth || 0;
        const type = cell.type || 'open';

        if (fi > 0.1) {
          const ft = (Math.sin(t * 5 + x * 0.4 + y * 0.3) + 1) / 2;
          color = lerpHex('#8a2a05', '#cc4010', Math.min(1, fi * ft + 0.3));
        } else if (fd > 0) {
          const ft = (Math.sin(t * 1.5 + x * 0.1) + 1) / 2;
          color = lerpHex('#0a2040', '#1a3560', 0.3 + ft * 0.4);
        } else {
          color = CELL_COLORS[type] || CELL_COLORS.open;
        }
      }

      ctx.fillStyle = color;
      ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);

      if (!cell.discovered) continue;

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
    }

    // ── Draw drone trails + icons ──────────────────────────────
    for (const [id, drone] of Object.entries(drs)) {
      if (!drone) continue;
      const color = DRONE_COLORS[id] || '#ffffff';

      // Get target position: drone.x/y from backend (normalized in store)
      const targetX = (drone.x ?? 39) * CELL_SIZE;
      const targetY = (drone.y ?? 39) * CELL_SIZE;

      // Smooth interpolation (Step 4)
      if (!spritePos.current[id]) {
        spritePos.current[id] = { x: targetX, y: targetY };
      }
      const sp = spritePos.current[id];
      sp.x += (targetX - sp.x) * 0.15;
      sp.y += (targetY - sp.y) * 0.15;

      const px = sp.x + CELL_SIZE / 2;
      const py = sp.y + CELL_SIZE / 2;

      // Update trail
      const trail = trails[id] || (trails[id] = []);
      const last = trail[trail.length-1];
      if (!last || Math.abs(last[0]-px) > 0.1 || Math.abs(last[1]-py) > 0.1) {
        trail.push([px, py]);
        if (trail.length > 12) trail.shift();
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

      const isAlive = drone.alive !== false && drone.active !== false;
      if (!isAlive) {
        ctx.globalAlpha = 0.15;
      }

      // Hermes relay ring
      if (id === 'hermes') {
        const pr = 8 + 2*Math.sin(t*2);
        ctx.strokeStyle = hexToRgb(color, 0.3);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI*2); ctx.stroke();
      }
      // Aegis protest ring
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

      // Triangle drone icon (Step 5: each drone different color)
      const angle = headingToAngle(drone.heading || 'N');
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(4, 5);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();

      // Atlas convergence crosshair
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

    // ── Last-breath dim overlay ────────────────────────────────
    if (stateRef.current.showLastBreath) {
      ctx.fillStyle = 'rgba(1,2,5,0.65)';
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

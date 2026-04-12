import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Application, Container, Graphics, Sprite } from 'pixi.js';
import { useWorldStore } from '../../store/worldStore';

const DRONE_COLORS = {
  phantom: 0x00d4ff,
  aegis:   0xffaa00,
  hermes:  0x9988ff,
  atlas:   0x00ff88,
};

const LEGEND_ITEMS = [
  { label: 'ROAD', color: '#1a2535' },
  { label: 'RUBBLE', color: '#2a2018' },
  { label: 'BUILDING', color: '#1e1a2e' },
  { label: 'OPEN', color: '#152015' },
  { label: 'FLOOD', color: '#0a2040' },
  { label: 'FIRE', color: '#8a2a05' },
];

function lerp(a, b, t) { return (1 - t) * a + t * b; }

function createDroneTexture(app, color) {
  const g = new Graphics();
  g.moveTo(8, 0);
  g.lineTo(0, 16);
  g.lineTo(8, 12);
  g.lineTo(16, 16);
  g.closePath();
  g.fill(color);
  return app.renderer.generateTexture(g);
}

export default function TheaterMap({ compact = false }) {
  const containerRef = useRef(null);
  const appRef = useRef(null);
  const cellsRef = useRef([]);
  const dronesRef = useRef({});
  const fireCellsRef = useRef([]);
  const floodCellsRef = useRef([]);
  
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1, targetX: 0, targetY: 0, targetZoom: 1 });
  const eventZoomRef = useRef(null);
  const [scale, setScale] = useState(1);
  const wrapRef = useRef(null);

  // Auto-focus state
  const [autoFocus, setAutoFocus] = useState(true);

  // Resize observer
  useEffect(() => {
    if (!wrapRef.current) return;
    const obs = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      const s = Math.min(width / 640, height / 640);
      setScale(s > 0 ? s : 1);
    });
    obs.observe(wrapRef.current);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const SIZE = 640;
    let app = new Application();

    app.init({
      width: SIZE,
      height: SIZE,
      backgroundColor: 0x020408,
      antialias: false,
      resolution: 1,
    }).then(() => {
      if (!containerRef.current) { app.destroy(true); return; }
      containerRef.current.appendChild(app.canvas);
      appRef.current = app;

      cameraRef.current = { x: 0, y: 0, zoom: 1, targetX: 0, targetY: 0, targetZoom: 1 };

      const world = new Container();
      app.stage.addChild(world);

      const cellContainer = new Container();
      world.addChild(cellContainer);
      const cells = [];
      for (let i = 0; i < 80 * 80; i++) {
        const g = new Graphics();
        g.x = (i % 80) * 8;
        g.y = Math.floor(i / 80) * 8;
        cellContainer.addChild(g);
        cells.push(g);
      }
      cellsRef.current = cells;

      const droneContainer = new Container();
      world.addChild(droneContainer);
      const dRefs = {};
      Object.keys(DRONE_COLORS).forEach(id => {
        const tex = createDroneTexture(app, DRONE_COLORS[id]);
        const sprite = new Sprite(tex);
        sprite.anchor.set(0.5, 0.75);
        sprite.scale.set(1.5); // Make drones larger
        droneContainer.addChild(sprite);

        // Name text
        import('pixi.js').then(PIXI => {
          const text = new PIXI.Text({
            text: id.toUpperCase(),
            style: { fontFamily: 'Courier New', fontSize: 10, fill: DRONE_COLORS[id], fontWeight: 'bold' }
          });
          text.anchor.set(0.5, 1);
          droneContainer.addChild(text);
          dRefs[id].text = text;
        });

        dRefs[id] = { sprite, targetX: 0, targetY: 0, trail: [] };
      });
      dronesRef.current = dRefs;

      app.ticker.add((ticker) => {
        const state = useWorldStore.getState();
        const grid = state.grid;
        const cam = cameraRef.current;
        const SIZE = 640;

        // Auto-follow
        if (!eventZoomRef.current && state.autoFocusEnabled !== false) {
          const drones = Object.values(state.drones || {}).filter(d => d.active !== false);
          if (drones.length > 0) {
            const cx = drones.reduce((s, d) => s + (d.x ?? d.position?.[0] ?? 39), 0) / drones.length;
            const cy = drones.reduce((s, d) => s + (d.y ?? d.position?.[1] ?? 39), 0) / drones.length;
            cam.targetX = SIZE / 2 - cx * 8 * cam.zoom;
            cam.targetY = SIZE / 2 - cy * 8 * cam.zoom;
          }
        }

        cam.x = lerp(cam.x, cam.targetX, 0.04);
        cam.y = lerp(cam.y, cam.targetY, 0.04);
        cam.zoom = lerp(cam.zoom, cam.targetZoom, 0.04);
        world.x = cam.x;
        world.y = cam.y;
        world.scale.set(cam.zoom);

        if (eventZoomRef.current) {
          const { tx, ty, elapsed } = eventZoomRef.current;
          eventZoomRef.current.elapsed = (elapsed || 0) + ticker.deltaMS;
          if (eventZoomRef.current.elapsed > 4000) {
            eventZoomRef.current = null;
            cam.targetZoom = 1;
          } else if (eventZoomRef.current.elapsed < 300) {
            cam.targetX = tx; cam.targetY = ty; cam.targetZoom = 2;
          }
        }

        if (grid) {
          const isArray = Array.isArray(grid);
          const isFlat = isArray && grid.length === 6400;
          const is2D = isArray && grid.length === 80;
          const isObj = !isArray && grid.cells;
          
          if (!isFlat && !is2D && !isObj) return;

          const newFire = [], newFlood = [];
          for (let y = 0; y < 80; y++) {
            for (let x = 0; x < 80; x++) {
              let cellData = null;
              if (isFlat) cellData = grid[y * 80 + x];
              else if (is2D) cellData = grid[y]?.[x];
              else if (isObj) cellData = grid.cells[`${x},${y}`];

              if (!cellData) continue;

              const idx = y * 80 + x;
              const g = cells[idx];

              if (cellData.type === 'fire')  newFire.push({ g, intensity: cellData.fire || 1, x });
              if (cellData.type === 'flood') newFlood.push({ g, x, y });

              g.clear();

              let color = 0x050810, alpha = 1.0;
              
              // Force visibility of ALL terrain types for demonstration
              switch (cellData.type) {
                case 'road':     color = 0x1a2535; break;
                case 'rubble':   color = 0x2a2018; break;
                case 'building': color = 0x1e1a2e; break;
                case 'open':     color = 0x152015; break;
                case 'flood':    color = 0x0a2040; break;
                case 'fire':     color = 0x8a2a05; break;
                default:         color = 0x152015;
              }

              // Dim undiscovered slightly to differentiate, but still make it fully visible
              if (!cellData.discovered) {
                alpha = 0.4;
              }

              g.roundRect(0, 0, 7, 7, cellData.discovered ? 1 : 0);
              g.fill({ color, alpha });

              if (cellData.disputed) {
                g.rect(0, 0, 7, 7);
                g.stroke({ width: 1, color: 0xffaa00, alpha: 0.8 });
              }
              if (cellData.survivor?.detected && !cellData.survivor.confirmed) {
                g.circle(3.5, 3.5, 3);
                g.fill({ color: 0x00ff88, alpha: 0.45 });
              }
            }
          }
          fireCellsRef.current  = newFire;
          floodCellsRef.current = newFlood;
        }

        const tSec = Date.now() / 1000;
        fireCellsRef.current.forEach(({ g, intensity, x }) => {
          const pulse = (Math.sin(tSec * 8 + x) + 1) / 2;
          const r = Math.floor(lerp(0x6a, 0xcc, pulse * intensity));
          const gr = Math.floor(lerp(0x1a, 0x44, pulse * intensity * 0.5));
          g.clear();
          g.rect(0, 0, 8, 8);
          g.fill((r << 16) | (gr << 8) | 0x05);
        });

        floodCellsRef.current.forEach(({ g, x, y }) => {
          const wave = (Math.sin(tSec * 2 + x * 0.3 + y * 0.2) + 1) / 2;
          const b = Math.floor(lerp(0x20, 0x60, wave));
          g.clear();
          g.rect(0, 0, 8, 8);
          g.fill({ color: (0x0a << 16) | (0x20 << 8) | b, alpha: 0.85 });
        });

        const dronesState = state.drones || {};
        Object.keys(dRefs).forEach(id => {
          const dRef = dRefs[id];
          const ds = dronesState[id];
          if (!ds) return;

          const droneX = ds.x ?? ds.position?.[0] ?? 0;
          const droneY = ds.y ?? ds.position?.[1] ?? 0;
          const targetX = droneX * 8;
          const targetY = droneY * 8;

          if (dRef.sprite.x === 0 && dRef.sprite.y === 0) {
            dRef.sprite.x = targetX;
            dRef.sprite.y = targetY;
          }

          dRef.sprite.x += (targetX - dRef.sprite.x) * 0.15;
          dRef.sprite.y += (targetY - dRef.sprite.y) * 0.15;

          // Record trail
          if (!dRef.lastSave || Date.now() - dRef.lastSave > 500) {
              dRef.trail.push({ x: dRef.sprite.x, y: dRef.sprite.y });
              if (dRef.trail.length > 15) dRef.trail.shift();
              dRef.lastSave = Date.now();
          }

          const ddx = targetX - dRef.sprite.x;
          const ddy = targetY - dRef.sprite.y;
          if (Math.abs(ddx) > 0.5 || Math.abs(ddy) > 0.5) {
            dRef.sprite.rotation = Math.atan2(ddy, ddx) + Math.PI / 2;
          }

          dRef.sprite.alpha = ds.active !== false ? 1 : 0.15;
          if (dRef.text) {
              dRef.text.x = dRef.sprite.x;
              dRef.text.y = dRef.sprite.y - 12; // Above drone
              dRef.text.alpha = dRef.sprite.alpha;
          }

          if (!dRef.ring) {
            const ring = new Graphics();
            droneContainer.addChildAt(ring, 0); // behind drones
            dRef.ring = ring;
          }
          dRef.ring.clear();

          // Draw trail
          if (dRef.trail.length > 1) {
              dRef.ring.moveTo(dRef.trail[0].x, dRef.trail[0].y);
              for (let i = 1; i < dRef.trail.length; i++) {
                  dRef.ring.lineTo(dRef.trail[i].x, dRef.trail[i].y);
              }
              dRef.ring.lineTo(dRef.sprite.x, dRef.sprite.y);
              dRef.ring.stroke({ width: 2, color: DRONE_COLORS[id], alpha: 0.3 });
          }

          if (ds.emotional_state === 'SEARCHING' || ds.emotional_state === 'CONVERGING') {
            const pulse = (Math.sin(Date.now() * 0.003 * (1 + Object.keys(dRefs).indexOf(id) * 0.3)) + 1) / 2;
            dRef.ring.circle(dRef.sprite.x, dRef.sprite.y, 16 + pulse * 12);
            dRef.ring.stroke({ width: 1, color: DRONE_COLORS[id], alpha: 0.4 + pulse * 0.3 });
          }
        });
      });

      const onWheel = (e) => {
        e.preventDefault();
        const cam = cameraRef.current;
        const factor = e.deltaY > 0 ? 0.9 : 1.1;
        cam.targetZoom = Math.max(0.3, Math.min(5, cam.targetZoom * factor));
        setAutoFocus(false);
        useWorldStore.setState({ autoFocusEnabled: false });
      };

      let dragging = false, lastMX = 0, lastMY = 0;
      const onDown = (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; };
      const onUp = () => { dragging = false; };
      const onMove = (e) => {
        if (!dragging) return;
        setAutoFocus(false);
        useWorldStore.setState({ autoFocusEnabled: false });
        cameraRef.current.targetX += (e.clientX - lastMX);
        cameraRef.current.targetY += (e.clientY - lastMY);
        lastMX = e.clientX; lastMY = e.clientY;
      };

      const canvas = app.canvas;
      canvas.addEventListener('wheel', onWheel, { passive: false });
      canvas.addEventListener('mousedown', onDown);
      window.addEventListener('mouseup', onUp);
      window.addEventListener('mousemove', onMove);

      const unsub = useWorldStore.subscribe((state, prev) => {
        const newEvents = state.events || [];
        const prevEvents = prev.events || [];
        if (newEvents.length > prevEvents.length) {
          const latest = newEvents[newEvents.length - 1];
          const zoomTypes = ['COLLAPSE', 'SURVIVOR_CONFIRMED', 'SURVIVOR_DETECTED', 'LAST_BREATH', 'fire'];
          if (latest?.position && zoomTypes.includes(latest.type)) {
            const [ex, ey] = latest.position;
            const zoom = 2.5;
            eventZoomRef.current = {
              tx: 640 / 2 - ex * 8 * zoom,
              ty: 640 / 2 - ey * 8 * zoom,
              elapsed: 0,
            };
            cameraRef.current.targetZoom = zoom;
          }
        }
      });

      return () => {
        canvas.removeEventListener('wheel', onWheel);
        canvas.removeEventListener('mousedown', onDown);
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('mousemove', onMove);
        unsub();
      };
    });

    return () => {
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
    };
  }, []);

  const handleZoom = (factor) => {
    if (cameraRef.current) {
      cameraRef.current.targetZoom = Math.max(0.3, Math.min(5, cameraRef.current.targetZoom * factor));
      setAutoFocus(false);
      useWorldStore.setState({ autoFocusEnabled: false });
    }
  };

  const handleRecenter = () => {
    setAutoFocus(true);
    useWorldStore.setState({ autoFocusEnabled: true });
    cameraRef.current.targetZoom = 1;
  };

  return (
    <div
      ref={wrapRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#020408',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Pixi Canvas */}
      <div
        ref={containerRef}
        style={{
          width: 640,
          height: 640,
          flexShrink: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      />

      {/* Terrain Legend HUD */}
      <div style={{
        position: 'absolute', top: 12, left: 12,
        background: 'rgba(5, 8, 16, 0.85)',
        border: '1px solid rgba(0,212,255,0.2)',
        borderRadius: 8, padding: '8px 12px',
        backdropFilter: 'blur(8px)',
        pointerEvents: 'none',
        display: 'flex', flexWrap: 'wrap', gap: '8px 16px',
        maxWidth: 240, zIndex: 10,
      }}>
        <div style={{
          width: '100%', fontFamily: 'var(--font-hud)', fontSize: 9, 
          letterSpacing: 2, color: '#00d4ff', marginBottom: 4, textTransform: 'uppercase'
        }}>Terrain Legend</div>
        {LEGEND_ITEMS.map((item) => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 10, height: 10, background: item.color, borderRadius: 2, border: '1px solid rgba(255,255,255,0.1)' }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-secondary)' }}>{item.label}</span>
          </div>
        ))}
      </div>

      {/* Navigation Controls HUD */}
      <div style={{
        position: 'absolute', top: 12, right: 12,
        display: 'flex', flexDirection: 'column', gap: 8,
        zIndex: 10,
      }}>
        <button className="btn-neon" onClick={() => handleZoom(1.5)} style={{ padding: '8px', minWidth: 32, textAlign: 'center', fontSize: 16 }}>+</button>
        <button className="btn-neon" onClick={() => handleZoom(0.66)} style={{ padding: '8px', minWidth: 32, textAlign: 'center', fontSize: 16 }}>-</button>
        <button className={`btn-neon ${autoFocus ? 'btn-success' : ''}`} onClick={handleRecenter} style={{ padding: '8px', fontSize: 10 }}>
          {autoFocus ? '⦿ AUTO-FOLLOW' : '⌖ RECENTER'}
        </button>
      </div>

      {/* Smoke / atmosphere overlay */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at 60% 40%, rgba(80,60,30,0.04), transparent 70%)',
      }} />

      {/* Grid instruction HUD */}
      <div style={{ 
        position: 'absolute', bottom: 6, right: 8, 
        fontFamily: 'var(--font-mono)', fontSize: 9, 
        color: 'rgba(0,212,255,0.4)', letterSpacing: 1, pointerEvents: 'none' 
      }}>
        80×80 GRID · SCROLL=ZOOM · DRAG=PAN
      </div>
    </div>
  );
}

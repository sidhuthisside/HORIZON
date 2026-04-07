import React, { useEffect, useRef, useState } from 'react';
import { Application, Container, Graphics, Sprite, Ticker } from 'pixi.js';
import { useWorldStore } from '../../store/worldStore';
import { useUIStore } from '../../store/uiStore';

const DRONE_COLORS = {
  phantom: 0x00d4ff,
  aegis:   0xffaa00,
  hermes:  0x9988ff,
  atlas:   0x00ff88,
};

const DRONE_HEX = {
  phantom: '#00d4ff',
  aegis:   '#ffaa00',
  hermes:  '#9988ff',
  atlas:   '#00ff88',
};

function lerp(a, b, t) { return (1 - t) * a + t * b; }

function createDroneTexture(app, color) {
  const g = new Graphics();
  g.beginFill(color);
  g.moveTo(8, 0);
  g.lineTo(0, 16);
  g.lineTo(8, 12);
  g.lineTo(16, 16);
  g.closePath();
  g.endFill();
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

  const [smokeVisible, setSmokeVisible] = useState(false);
  const [smokePos, setSmokePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const SIZE = compact ? 400 : 640;
    let app = new Application();

    app.init({
      width: SIZE,
      height: SIZE,
      backgroundColor: 0x020408,
      antialias: false,
      resolution: window.devicePixelRatio,
    }).then(() => {
      if (!containerRef.current) { app.destroy(true); return; }
      containerRef.current.appendChild(app.canvas);
      appRef.current = app;

      // Master container for camera transforms
      const world = new Container();
      app.stage.addChild(world);

      // Cell layer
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

      // Removed Drone Layer, now managed in 3D by R3F SimulationCanvas

      // Ticker
      app.ticker.add((ticker) => {
        const state = useWorldStore.getState();
        const grid = state.grid;
        const cam = cameraRef.current;

        // Camera smooth follow
        cam.x = lerp(cam.x, cam.targetX, 0.06);
        cam.y = lerp(cam.y, cam.targetY, 0.06);
        cam.zoom = lerp(cam.zoom, cam.targetZoom, 0.04);
        world.x = cam.x;
        world.y = cam.y;
        world.scale.set(cam.zoom);

        // Auto event-zoom
        if (eventZoomRef.current) {
          const { tx, ty, elapsed } = eventZoomRef.current;
          eventZoomRef.current.elapsed = (elapsed || 0) + ticker.deltaMS;
          if (eventZoomRef.current.elapsed > 4000) {
            eventZoomRef.current = null;
            cam.targetX = 0; cam.targetY = 0; cam.targetZoom = 1;
          } else if (eventZoomRef.current.elapsed < 300) {
            cam.targetX = tx; cam.targetY = ty; cam.targetZoom = 2;
          }
        }

        // Grid rendering
        if (grid) {
          if (!window._didLogGrid) {
            console.log('Raw grid directly from worldStore:', grid);
            window._didLogGrid = true;
          }
          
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

              // Removed dirty optimization check: force redraw every frame for debugging
              // if (!cellData._dirty && g.drawnOnce) continue;
              // cellData._dirty = false;
              // g.drawnOnce = true;
              
              g.clear();

              let color = 0x020408, alpha = 0.3;
              if (cellData.discovered) {
                alpha = 0.85;
                switch (cellData.type) {
                  case 'road':     color = 0x1a2535; break;
                  case 'rubble':   color = 0x2a2018; break;
                  case 'building': color = 0x1e1a2e; alpha = 0.95; break;
                  case 'open':     color = 0x152015; break;
                  case 'flood':    color = 0x0a2040; break;
                  case 'fire':     color = 0x6a1a05; break;
                  default:         color = 0x0d1520;
                }
              }

              g.beginFill(color, alpha);
              g.drawRoundedRect(0, 0, 7, 7, cellData.discovered ? 1 : 0);
              g.endFill();

              if (cellData.disputed) {
                g.lineStyle(1, 0xffaa00, 0.8);
                g.drawRect(0, 0, 7, 7);
              }
              if (cellData.survivor?.detected && !cellData.survivor.confirmed) {
                g.beginFill(0x00ff88, 0.45);
                g.drawCircle(3.5, 3.5, 3);
                g.endFill();
              }
            }
          }
          fireCellsRef.current  = newFire;
          floodCellsRef.current = newFlood;
        }

        // Fire flicker
        const tSec = Date.now() / 1000;
        fireCellsRef.current.forEach(({ g, intensity, x }) => {
          const pulse = (Math.sin(tSec * 8 + x) + 1) / 2;
          const r = Math.floor(lerp(0x6a, 0xcc, pulse * intensity));
          const gr = Math.floor(lerp(0x1a, 0x44, pulse * intensity * 0.5));
          g.clear();
          g.beginFill((r << 16) | (gr << 8) | 0x05);
          g.drawRect(0, 0, 8, 8);
          g.endFill();
        });

        // Flood wave
        floodCellsRef.current.forEach(({ g, x, y }) => {
          const wave = (Math.sin(tSec * 2 + x * 0.3 + y * 0.2) + 1) / 2;
          const b = Math.floor(lerp(0x20, 0x60, wave));
          g.clear();
          g.beginFill((0x0a << 16) | (0x20 << 8) | b, 0.85);
          g.drawRect(0, 0, 8, 8);
          g.endFill();
        });

        // Drone logic removed for 3D overlay
      });

      // Mouse wheel zoom
      const onWheel = (e) => {
        e.preventDefault();
        const cam = cameraRef.current;
        const factor = e.deltaY > 0 ? 0.9 : 1.1;
        cam.targetZoom = Math.max(0.5, Math.min(4, cam.targetZoom * factor));
      };

      // Mouse drag pan
      let dragging = false, lastMX = 0, lastMY = 0;
      const onDown = (e) => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; };
      const onUp = () => { dragging = false; };
      const onMove = (e) => {
        if (!dragging) return;
        cameraRef.current.targetX += (e.clientX - lastMX);
        cameraRef.current.targetY += (e.clientY - lastMY);
        lastMX = e.clientX; lastMY = e.clientY;
      };

      const canvas = app.canvas;
      canvas.addEventListener('wheel', onWheel, { passive: false });
      canvas.addEventListener('mousedown', onDown);
      window.addEventListener('mouseup', onUp);
      window.addEventListener('mousemove', onMove);

      // Auto-zoom on major events
      const unsub = useWorldStore.subscribe((state, prev) => {
        const newEvents = state.events || [];
        const prevEvents = prev.events || [];
        if (newEvents.length > prevEvents.length) {
          const latest = newEvents[newEvents.length - 1];
          if (latest?.position && (latest.type === 'collapse' || latest.type === 'fire' || latest.type === 'last_breath')) {
            const [ex, ey] = latest.position;
            const cx = ex * 8 * 2;
            const cy = ey * 8 * 2;
            const SIZE = compact ? 400 : 640;
            eventZoomRef.current = {
              tx: SIZE / 2 - cx,
              ty: SIZE / 2 - cy,
              elapsed: 0,
            };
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

  const SIZE = compact ? 400 : 640;

  return (
    <div style={{ position: 'relative', width: SIZE, height: SIZE, flexShrink: 0 }}>
      <div ref={containerRef} style={{ width: SIZE, height: SIZE }} />

      {/* Smoke overlay for fire zones */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at 60% 40%, rgba(80,60,30,0.04), transparent 70%)',
      }} />

      {/* Corner coordinates */}
      <div style={{ position: 'absolute', bottom: 6, right: 8, fontFamily: 'var(--font-mono)', fontSize: 9, color: 'rgba(0,212,255,0.3)', letterSpacing: 1 }}>
        80×80 GRID
      </div>

      {/* Instructions hint */}
      <div style={{ position: 'absolute', bottom: 6, left: 8, fontFamily: 'var(--font-mono)', fontSize: 8, color: 'rgba(0,212,255,0.2)', letterSpacing: 1 }}>
        SCROLL=ZOOM · DRAG=PAN
      </div>
    </div>
  );
}

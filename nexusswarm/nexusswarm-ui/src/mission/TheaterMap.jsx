import React, { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Sprite, Ticker } from 'pixi.js';
import { useWorldStore } from '../store/worldStore';

const DRONE_COLORS = {
  phantom: 0x00d4ff,
  aegis:   0xffaa00,
  hermes:  0x9988ff,
  atlas:   0x00ff88,
};

function createDroneTexture(app, color) {
  const g = new Graphics();
  // Pixi v8: shape-first, then fill
  g.moveTo(8, 0);   
  g.lineTo(0, 16);  
  g.lineTo(8, 12);  
  g.lineTo(16, 16); 
  g.closePath();
  g.fill(color);
  return app.renderer.generateTexture(g);
}

function lerp(start, end, amt) {
  return (1 - amt) * start + amt * end;
}

export default function TheaterMap() {
  const containerRef = useRef(null);
  const appRef = useRef(null);
  const cellsRef = useRef([]);
  const dronesRef = useRef({});
  const fireCellsRef = useRef([]);

  // Subscribe to store updates directly bypassing React render cycle for performance
  useEffect(() => {
    let app = new Application();
    
    // Pixi.js v8 init
    app.init({
      width: 640,
      height: 640,
      backgroundColor: 0x050810,
      antialias: false,
      resolution: window.devicePixelRatio
    }).then(() => {
      if (!containerRef.current) {
        app.destroy(true);
        return;
      }
      containerRef.current.appendChild(app.canvas);
      appRef.current = app;

      const cellContainer = new Container();
      app.stage.addChild(cellContainer);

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
      app.stage.addChild(droneContainer);

      const dRefs = {};
      Object.keys(DRONE_COLORS).forEach(id => {
        const tex = createDroneTexture(app, DRONE_COLORS[id]);
        
        const trailLayer = new Container();
        droneContainer.addChild(trailLayer);

        const corona = new Graphics();
        // Pixi v8: shape + fill + stroke
        corona.circle(0, 0, 8);
        corona.fill({ color: DRONE_COLORS[id], alpha: 0.2 });
        corona.stroke({ width: 1, color: DRONE_COLORS[id], alpha: 0.8 });
        corona.alpha = 0;
        droneContainer.addChild(corona);

        const sprite = new Sprite(tex);
        sprite.anchor.set(0.5, 0.75); // anchor on the center tail
        droneContainer.addChild(sprite);

        dRefs[id] = {
          sprite,
          trailLayer,
          corona,
          targetX: 0,
          targetY: 0,
          history: [],
          thinking: false,
          coronaProgress: 0,
        };
      });
      dronesRef.current = dRefs;

      // Map Update Loop
      app.ticker.add((ticker) => {
        const state = useWorldStore.getState();
        const grid = state.grid;
        
        if (grid && Array.isArray(grid) && grid.length === 80) {
          let newFireCells = [];
          
          for (let y = 0; y < 80; y++) {
            for (let x = 0; x < 80; x++) {
              const cellData = grid[y][x];
              const idx = y * 80 + x;
              const g = cells[idx];
              
              if (cellData.type === 'fire') {
                newFireCells.push({ graphics: g, intensity: cellData.fire || 1, x, y });
              }

              // Force all cells to redraw every frame (no dirty flag optimization)
              g.clear();
              
              let color = 0x050810; // UNKNOWN
              let alpha = 0.3;
              if (cellData.discovered) {
                alpha = 0.8;
                switch(cellData.type) {
                  case 'road':     color = 0x1a2535; break;
                  case 'rubble':   color = 0x2a2018; break;
                  case 'building': color = 0x1e1a2e; alpha = 0.95; break;
                  case 'open':     color = 0x152015; break;
                  case 'flood':    color = 0x0a2040; break;
                  case 'fire':     color = 0x8a2a05; break;
                }
              }
              
              const radius = cellData.discovered ? 1 : 0;
              // Pixi v8: shape-first, then fill
              g.roundRect(0, 0, 7, 7, radius); // 7x7 for thin grid gap
              g.fill({ color, alpha });
              
              if (cellData.discovered && (cellData.type === 'building' || cellData.type === 'fire')) {
                // Subtle scanline pattern for buildings/hazard
                g.rect(0, 2, 7, 1);
                g.fill({ color: 0xffffff, alpha: 0.03 });
              }
              
              if (cellData.disputed) {
                g.rect(0, 0, 8, 8);
                g.stroke({ width: 1, color: 0xffaa00, alpha: 0.8 });
              }
              
              if (cellData.survivor?.detected && !cellData.survivor.confirmed) {
                g.circle(4, 4, 3.5);
                g.fill({ color: 0x00ff88, alpha: 0.4 });
              }
            }
          }
          fireCellsRef.current = newFireCells;
        }

        // Fire animation
        const tSec = Date.now() / 1000;
        fireCellsRef.current.forEach(({ graphics, intensity, x }) => {
          const pulse = (Math.sin(tSec * 8 + x) + 1) / 2;
          const r = Math.floor(lerp(0x6a, 0xc0, pulse * intensity));
          const gVal = Math.floor(lerp(0x1a, 0x40, pulse * intensity * 0.5));
          const color = (r << 16) | (gVal << 8) | 0x05;
          
          graphics.clear();
          graphics.rect(0, 0, 8, 8);
          graphics.fill(color);
        });

        // Drone Update Loop
        const dronesState = state.drones || {};
        Object.keys(dRefs).forEach(id => {
          const dRef = dRefs[id];
          const ds = dronesState[id];
          if (!ds) return;
          
          // Backend sends x,y directly; fallback to position array
          const rawX = ds.x ?? ds.position?.[0] ?? 0;
          const rawY = ds.y ?? ds.position?.[1] ?? 0;
          const targetX = rawX * 8 + 4;
          const targetY = rawY * 8 + 4;
          
          // Initial snap
          if (dRef.sprite.x === 0 && dRef.sprite.y === 0) {
            dRef.sprite.x = targetX;
            dRef.sprite.y = targetY;
          }

          // Lerp movement
          dRef.sprite.x = lerp(dRef.sprite.x, targetX, 0.12);
          dRef.sprite.y = lerp(dRef.sprite.y, targetY, 0.12);
          
          // Direction
          const dx = targetX - dRef.sprite.x;
          const dy = targetY - dRef.sprite.y;
          if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
            dRef.sprite.rotation = Math.atan2(dy, dx) + Math.PI / 2;
          }

          // Trails (Pixi v8 API)
          if (Math.random() < 0.2) { // record history occasionally
            dRef.history.push({ x: dRef.sprite.x, y: dRef.sprite.y });
            if (dRef.history.length > 12) dRef.history.shift();
            
            dRef.trailLayer.removeChildren();
            dRef.history.forEach((pos, i) => {
              const tg = new Graphics();
              tg.circle(pos.x, pos.y, 2);
              tg.fill({ color: DRONE_COLORS[id], alpha: (i / 12) * 0.5 });
              dRef.trailLayer.addChild(tg);
            });
          }

          // Corona (Thinking)
          dRef.corona.x = dRef.sprite.x;
          dRef.corona.y = dRef.sprite.y;
          if (ds.emotional_state === 'SEARCHING' || ds.emotional_state === 'PROTESTING') {
            dRef.coronaProgress += ticker.deltaTime * 0.05;
            if (dRef.coronaProgress > 1) dRef.coronaProgress = 0;
            
            dRef.corona.scale.set(1 + dRef.coronaProgress * 1.5);
            dRef.corona.alpha = Math.max(0, 0.8 - dRef.coronaProgress * 0.8);
          } else {
            dRef.corona.alpha = 0;
            dRef.coronaProgress = 0;
          }
        });
      });
    });

    return () => {
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
    };
  }, []);

  return <div ref={containerRef} style={{ width: 640, height: 640, gridRow: '2 / span 3', gridColumn: '1' }} />;
}

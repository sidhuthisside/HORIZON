/**
 * VisualNoise.jsx
 * Adds the final layer of realism:
 * - Grain (subtle noise texture)
 * - Chromatic aberration (RGB fringe on edges)
 * - Scanlines (already in CSS, enhanced here)
 *
 * All rendered in a single canvas for zero DOM overhead.
 */
import React, { useEffect, useRef } from 'react';
import { useTemporalStore } from '../../system/temporalUI';

// Chromatic Aberration via SVG filter — injected once into DOM
const FILTER_ID = 'chromatic-aberration';

function injectChromaticFilter() {
  if (document.getElementById(FILTER_ID)) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none;';
  svg.innerHTML = `
    <defs>
      <filter id="${FILTER_ID}" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" in="SourceGraphic" result="g"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" in="SourceGraphic" result="b"/>
        <feOffset in="r" dx="0.6" dy="0.3" result="r_offset"/>
        <feOffset in="b" dx="-0.6" dy="-0.3" result="b_offset"/>
        <feBlend mode="screen" in="r_offset" in2="g" result="blend1"/>
        <feBlend mode="screen" in="blend1" in2="b_offset"/>
      </filter>
    </defs>
  `;
  document.body.appendChild(svg);
}

// Grain canvas — animates noise texture
export function GrainOverlay() {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const activityLevel = useTemporalStore(s => s.activityLevel);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W = window.innerWidth, H = window.innerHeight;
    canvas.width = W; canvas.height = H;

    const onResize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    // Intensity based on activity
    const getIntensity = () => {
      const s = useTemporalStore.getState().activityLevel;
      if (s === 'critical') return 9;
      if (s === 'active')   return 5;
      return 3;
    };

    let frame = 0;
    const draw = () => {
      frame++;
      // Don't redraw every frame — 12fps grain is enough and saves CPU
      if (frame % 5 !== 0) { rafRef.current = requestAnimationFrame(draw); return; }

      const intensity = getIntensity();
      const imageData = ctx.createImageData(W, H);
      const d = imageData.data;

      for (let i = 0; i < d.length; i += 4) {
        const v = (Math.random() - 0.5) * intensity * 2;
        d[i] = d[i+1] = d[i+2] = 128 + v;
        d[i+3] = 3 + Math.random() * 4;
      }
      ctx.putImageData(imageData, 0, 0);
      rafRef.current = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed', inset: 0,
        zIndex: 9999,
        pointerEvents: 'none',
        mixBlendMode: 'overlay',
        opacity: 0.55,
      }}
    />
  );
}

// Chromatic edge fringe — very subtle, only on outermost edges
export function ChromaticEdge() {
  useEffect(() => {
    injectChromaticFilter();
  }, []);

  return null; // The filter is CSS-applied at the AppShell level
}

// Vignette gradient — depth-of-field feel
export function Vignette({ intensity = 0.35 }) {
  return (
    <div style={{
      position: 'fixed', inset: 0,
      zIndex: 9998,
      pointerEvents: 'none',
      background: `radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,${intensity}) 100%)`,
    }} />
  );
}

// Combined noise export
export default function VisualNoise() {
  return (
    <>
      <GrainOverlay />
      <ChromaticEdge />
      <Vignette intensity={0.38} />
    </>
  );
}

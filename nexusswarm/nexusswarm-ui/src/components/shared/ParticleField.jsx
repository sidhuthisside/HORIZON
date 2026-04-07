/**
 * ParticleField.jsx — ELITE UPGRADE
 * - 3 depth layers: bg (slow), mid (medium), fg (fine + bright)
 * - Particle speed responds to temporal activity level
 * - Mouse repel with inertia (smooth physics)
 * - Depth-aware blur per layer
 */
import React, { useEffect, useRef } from 'react';
import { useTemporalStore } from '../../system/temporalUI';
import { getParticleSpeedMultiplier } from '../../animations/adaptiveMotion';

const LAYERS = [
  // Background: large, slow, very dim — deep layer
  { count: 18, minR: 1.5, maxR: 3.2, minVY: -0.04, maxVY: -0.012, alpha: 0.12, color: '0, 212, 255', driftScale: 0.1, blur: 2, repelStrength: 0.3 },
  // Mid: medium particles — the "world" layer
  { count: 32, minR: 0.9, maxR: 1.8, minVY: -0.12, maxVY: -0.05, alpha: 0.35, color: '0, 212, 255', driftScale: 0.18, blur: 0, repelStrength: 0.7 },
  // Foreground: tiny, fast — accents closest to viewer
  { count: 20, minR: 0.4, maxR: 0.9, minVY: -0.22, maxVY: -0.14, alpha: 0.55, color: '153, 200, 255', driftScale: 0.28, blur: 0, repelStrength: 1.2 },
];

function rnd(a, b) { return a + Math.random() * (b - a); }

export default function ParticleField() {
  const canvasRef = useRef(null);
  const rafRef    = useRef(null);
  const mouseRef  = useRef({ x: -9999, y: -9999, vx: 0, vy: 0 });
  const particlesRef = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext('2d');
    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;

    // Init particles from all layers
    const particles = [];
    LAYERS.forEach((layer, li) => {
      for (let i = 0; i < layer.count; i++) {
        particles.push({
          x: rnd(0, W), y: rnd(0, H),
          vx: rnd(-0.1, 0.1), vy: rnd(layer.minVY, layer.maxVY),
          radius: rnd(layer.minR, layer.maxR),
          alpha: rnd(layer.alpha * 0.5, layer.alpha),
          phase: rnd(0, Math.PI * 2),
          drift: rnd(0.3, 0.8),
          layerIdx: li,
          layer,
        });
      }
    });
    particlesRef.current = particles;

    const onResize = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    const onMouseMove = (e) => { mouseRef.current.x = e.clientX; mouseRef.current.y = e.clientY; };
    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    let t = 0;
    const loop = () => {
      t += 0.006;
      ctx.clearRect(0, 0, W, H);

      const speedMult = getParticleSpeedMultiplier();

      // Draw connections (mid layer only)
      for (let i = 0; i < particles.length; i++) {
        if (particles[i].layerIdx !== 1) continue;
        for (let j = i + 1; j < particles.length; j++) {
          if (particles[j].layerIdx !== 1) continue;
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 100) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(0,212,255,${0.055 * (1 - d / 100)})`;
            ctx.lineWidth = 0.4;
            ctx.stroke();
          }
        }
      }

      // Draw particles per layer
      for (const p of particles) {
        const layer = p.layer;
        const speed = speedMult * (1 - p.layerIdx * 0.18); // bg moves slower than fg

        // Mouse repel with inertia
        const dx = p.x - mouseRef.current.x;
        const dy = p.y - mouseRef.current.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const repelR = 70 + p.layerIdx * 20;
        if (dist < repelR && dist > 0) {
          const force = ((repelR - dist) / repelR) * layer.repelStrength;
          p.vx += (dx / dist) * force * 0.4;
          p.vy += (dy / dist) * force * 0.4;
        }

        // Velocity damping
        p.vx *= 0.95;
        p.vy = p.vy * 0.98 + rnd(layer.minVY, layer.maxVY) * 0.02 * speed;

        // Gentle sinusoidal drift
        p.x += p.vx * speed + Math.sin(t * p.drift + p.phase) * layer.driftScale;
        p.y += p.vy * speed;

        // Wrap
        if (p.y < -8) { p.y = H + 8; p.x = rnd(0, W); }
        if (p.x < -8) p.x = W + 8;
        if (p.x > W + 8) p.x = -8;

        // Alpha pulse
        const alpha = p.alpha * (0.65 + 0.35 * Math.sin(t * 1.1 + p.phase));

        // Blur per layer (background particles are blurred to simulate depth)
        if (layer.blur > 0) {
          ctx.filter = `blur(${layer.blur}px)`;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${layer.color},${alpha.toFixed(3)})`;
        ctx.fill();

        if (layer.blur > 0) ctx.filter = 'none';
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed', inset: 0,
        zIndex: 0, pointerEvents: 'none',
        opacity: 0.85,
      }}
    />
  );
}

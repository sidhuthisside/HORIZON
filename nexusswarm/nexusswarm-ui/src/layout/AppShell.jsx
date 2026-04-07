/**
 * AppShell.jsx — ELITE UPGRADE
 * Wires: FocusProvider, TemporalUI, AttentionEngine scan, VisualNoise, Parallax layers
 * Cinematic FX: edge glow on refusal, brightness surge on consensus, silence moment on drone loss
 */
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUIStore } from '../store/uiStore';
import { useWorldStore } from '../store/worldStore';
import { pageVariants } from '../animations/transitions';
import { useTemporalStore, applyTemporalCSS } from '../system/temporalUI';
import { scanWorldForAttention } from '../system/attentionEngine';
import { FocusProvider } from '../components/shared/FocusBlur';
import VisualNoise from '../components/shared/VisualNoise';
import Sidebar from './Sidebar';
import SimulationCanvas from '../components/map/SimulationCanvas';
import TopStatusBar from './TopStatusBar';
import FloatingActions from './FloatingActions';
import DashboardPage from '../pages/DashboardPage';
import SimulationPage from '../pages/SimulationPage';
import AnalyticsPage from '../pages/AnalyticsPage';
import ReplayPage from '../pages/ReplayPage';
import SettingsPage from '../pages/SettingsPage';
import ParticleField from '../components/shared/ParticleField';

const PAGES = {
  dashboard:  DashboardPage,
  simulation: SimulationPage,
  analytics:  AnalyticsPage,
  replay:     ReplayPage,
  settings:   SettingsPage,
};

// ── Cinematic Edge FX ─────────────────────────────────────────────────────────
function EdgeGlow({ color, opacity }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 9993, pointerEvents: 'none',
        boxShadow: `inset 0 0 80px 20px ${color}`,
      }}
    />
  );
}

// ── Silence moment overlay (300ms pause after drone loss) ─────────────────────
function SilenceMoment({ active }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="silence"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.07 }}
          exit={{ opacity: 0, transition: { duration: 0.8 } }}
          style={{ position: 'fixed', inset: 0, background: '#000', zIndex: 9989, pointerEvents: 'none' }}
        />
      )}
    </AnimatePresence>
  );
}

// ── Brightness surge on consensus ─────────────────────────────────────────────
function BrightnessSurge({ active }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="surge"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.06, 0] }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,255,136,0.15)', zIndex: 9988, pointerEvents: 'none' }}
        />
      )}
    </AnimatePresence>
  );
}

// ── Main Shell ─────────────────────────────────────────────────────────────────
export default function AppShell() {
  const currentRoute  = useUIStore(s => s.currentRoute);
  const screenFX      = useUIStore(s => s.screenFX);
  const fxToggles     = useUIStore(s => s.fxToggles);
  const activityLevel = useTemporalStore(s => s.activityLevel);
  const recordActivity = useTemporalStore(s => s.recordActivity);
  const decay          = useTemporalStore(s => s.decay);

  // Drone loss silence moment
  const [silenceActive, setSilenceActive] = useState(false);
  const [brightSurge, setBrightSurge] = useState(false);
  const [showConsensusRing, setConsensusRing] = useState(false);
  const prevLogLen = useRef(0);

  const PageComponent = PAGES[currentRoute] || DashboardPage;

  // ── Wire TemporalUI: track event frequency ───────────────────────────────
  useEffect(() => {
    const unsub = useWorldStore.subscribe((state, prev) => {
      const logDelta = (state.missionLog?.length || 0) - (prev.missionLog?.length || 0);
      if (logDelta > 0) recordActivity(logDelta);

      // Attention engine scan
      scanWorldForAttention(state);
    });

    // Decay timer — lets activity level drop when events stop
    const decayTimer = setInterval(decay, 1500);

    return () => { unsub(); clearInterval(decayTimer); };
  }, []);

  // ── Apply CSS vars whenever activity changes ──────────────────────────────
  useEffect(() => {
    applyTemporalCSS(activityLevel);
  }, [activityLevel]);

  // ── Cinematic events: drone loss → silence, consensus → brightness ────────
  useEffect(() => {
    const unsub = useWorldStore.subscribe((state, prev) => {
      const prevDrones = prev.drones || {};
      for (const [id, drone] of Object.entries(state.drones || {})) {
        if (drone.alive === false && prevDrones[id]?.alive !== false) {
          setSilenceActive(true);
          setTimeout(() => setSilenceActive(false), 2800);
        }
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = useUIStore.subscribe((state, prev) => {
      if (state.screenFX.consensusWave && !prev.screenFX?.consensusWave) {
        setBrightSurge(true);
        setTimeout(() => setBrightSurge(false), 1000);
      }
    });
    return unsub;
  }, []);

  // ── Shell background scale — very subtle zoom-in under pressure ───────────
  const shellScale = activityLevel === 'critical' ? 1.005 : 1;

  return (
    <FocusProvider>
      <motion.div
        className="app-shell"
        animate={{
          scale: shellScale,
          animation: screenFX.refusalShake ? 'refusal-shake 0.55s ease-in-out' : undefined,
        }}
        transition={{ type: 'spring', stiffness: 80, damping: 20 }}
        style={{
          transformOrigin: 'center center',
          // Chromatic filter applied globally when critical
          filter: activityLevel === 'critical' ? 'url(#chromatic-aberration)' : 'none',
        }}
      >
        {/* ── Background Layer (z=0) ── */}
        {fxToggles.particles && <ParticleField />}

        {/* ── Scanlines + Vignette ── */}
        {fxToggles.scanlines && <div className="scanline-overlay" />}

        {/* ── Visual Noise (grain + aberration + vignette) ── */}
        <VisualNoise />

        {/* ── Screen FX overlays ── */}
        <SilenceMoment active={silenceActive} />
        <BrightnessSurge active={brightSurge} />

        <AnimatePresence>
          {screenFX.dronelossDim && (
            <motion.div key="droness-dim" initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }} exit={{ opacity: 0, transition: { duration: 1.5 } }}
              style={{ position: 'fixed', inset: 0, background: '#000', zIndex: 9990, pointerEvents: 'none' }} />
          )}
          {screenFX.consensusWave && (
            <motion.div key="consensus-wave"
              initial={{ scale: 0.5, opacity: 0.9 }}
              animate={{ scale: 5, opacity: 0 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              style={{
                position: 'fixed', top: '50%', left: '50%',
                width: 200, height: 200, marginLeft: -100, marginTop: -100,
                borderRadius: '50%', border: '2px solid rgba(0,255,136,0.6)',
                pointerEvents: 'none', zIndex: 9991,
              }} />
          )}
          {screenFX.redFlash && (
            <motion.div key="red-flash"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.18, 0, 0.1, 0] }}
              transition={{ duration: 0.5 }}
              style={{ position: 'fixed', inset: 0, background: '#ff3320', pointerEvents: 'none', zIndex: 9992 }} />
          )}
          {/* Red edge glow on refusal */}
          {screenFX.refusalShake && (
            <EdgeGlow key="refusal-edge" color="rgba(255,51,32,0.7)" opacity={0.35} />
          )}
        </AnimatePresence>

        {/* ── Sidebar (deep layer) ── */}
        <Sidebar />

        {/* ── Main Content (mid layer) ── */}
        <div className="page-content" style={{ position: 'relative' }}>
          <SimulationCanvas />
          <TopStatusBar />

          <AnimatePresence mode="wait">
            <motion.div
              key={currentRoute}
              initial={pageVariants.fadeSlideUp.initial}
              animate={pageVariants.fadeSlideUp.animate}
              exit={pageVariants.fadeSlideUp.exit}
              transition={pageVariants.fadeSlideUp.transition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%' }}
            >
              <PageComponent />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── FAB ── */}
        <FloatingActions />
      </motion.div>

      <style>{`
        @keyframes refusal-shake {
          0%   { transform: scale(1.005) translateX(0); }
          15%  { transform: scale(1.005) translateX(-9px); }
          30%  { transform: scale(1.005) translateX(9px); }
          45%  { transform: scale(1.005) translateX(-7px); }
          60%  { transform: scale(1.005) translateX(7px); }
          75%  { transform: scale(1.005) translateX(-3px); }
          90%  { transform: scale(1.005) translateX(3px); }
          100% { transform: scale(1.005) translateX(0); }
        }
      `}</style>
    </FocusProvider>
  );
}

import React from 'react';
import { motion } from 'framer-motion';
import { staggerContainer, panelReveal } from '../animations/transitions';
import TheaterMap from '../components/map/TheaterMap';
import DigitalTwin from '../components/twin/DigitalTwin';
import DroneGrid from '../components/drones/DroneCard';
import ReasoningStream from '../components/feed/ReasoningStream';
import CommandBar from '../components/control/CommandBar';
import ScoreWidget from '../components/shared/ScoreWidget';
import RelationshipGraph from '../components/shared/RelationshipGraph';
import MapOverlays from '../mission/MapOverlays';
import HypothesisTracker from '../mission/HypothesisTracker';
import { FocusLayer, ParallaxLayer } from '../components/shared/FocusBlur';
import { FOCUS_REGIONS } from '../system/attentionEngine';

export default function DashboardPage() {
  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      style={{
        display: 'grid',
        gridTemplateColumns: '640px 1fr',
        gridTemplateRows: '1fr 120px 220px 120px',
        flex: 1,
        gap: 0,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* ── SECTION 1: THEATER MAP (rows 1-3, col 1) ──────────── */}
      <motion.div
        variants={panelReveal}
        style={{ gridRow: '1 / span 3', gridColumn: 1, position: 'relative', overflow: 'hidden' }}
      >
        <FocusLayer regionId={FOCUS_REGIONS.MAP} style={{ height: '100%' }}>
          <TheaterMap />
          <MapOverlays />
        </FocusLayer>
      </motion.div>

      {/* ── SECTION 2: DIGITAL TWIN (row 1, col 2) ─────────────── */}
      <motion.div variants={panelReveal} style={{ gridRow: 1, gridColumn: 2, margin: '4px 4px 2px 2px' }}>
        <ParallaxLayer depth={0.6} style={{ height: '100%' }}>
          <FocusLayer regionId={FOCUS_REGIONS.TWIN} className="glass-panel" style={{ height: '100%', overflow: 'hidden' }}>
            <DigitalTwin />
          </FocusLayer>
        </ParallaxLayer>
      </motion.div>

      {/* ── SECTION 3: DRONE GRID (row 2, col 2) ───────────────── */}
      <motion.div variants={panelReveal} style={{ gridRow: 2, gridColumn: 2, margin: '2px 4px' }}>
        <ParallaxLayer depth={0.8} style={{ height: '100%' }}>
          <FocusLayer regionId={FOCUS_REGIONS.DRONES} className="glass-panel" style={{ height: '100%', overflow: 'hidden' }}>
            <DroneGrid />
          </FocusLayer>
        </ParallaxLayer>
      </motion.div>

      {/* ── SECTION 4: REASONING STREAM (row 3, col 2) ─────────── */}
      <motion.div variants={panelReveal} style={{ gridRow: 3, gridColumn: 2, margin: '2px 4px' }}>
        <ParallaxLayer depth={0.7} style={{ height: '100%' }}>
          <FocusLayer regionId={FOCUS_REGIONS.FEED} className="glass-panel" style={{ height: '100%', overflow: 'hidden' }}>
            <ReasoningStream />
          </FocusLayer>
        </ParallaxLayer>
      </motion.div>

      {/* ── SECTION 5: COMMAND + HYPOTHESIS (row 4) ─────────────── */}
      <motion.div variants={panelReveal} style={{ gridRow: 4, gridColumn: 1, margin: '2px 2px 4px 4px' }}>
        <ParallaxLayer depth={1.0} style={{ height: '100%' }}>
          <div className="glass-panel" style={{ height: '100%', overflow: 'hidden' }}>
            <HypothesisTracker />
          </div>
        </ParallaxLayer>
      </motion.div>

      <motion.div variants={panelReveal} style={{ gridRow: 4, gridColumn: 2, margin: '2px 4px 4px 2px' }}>
        <ParallaxLayer depth={1.2} style={{ height: '100%' }}>
          <FocusLayer regionId={FOCUS_REGIONS.COMMAND} className="glass-panel" style={{ height: '100%', overflow: 'hidden' }}>
            <CommandBar />
          </FocusLayer>
        </ParallaxLayer>
      </motion.div>

      {/* Score + Relationship widgets (floating, top-right of map) */}
      <div style={{
        position: 'absolute',
        top: 8, right: 8,
        display: 'flex', flexDirection: 'column', gap: 8,
        zIndex: 10, pointerEvents: 'none',
      }}>
        <ScoreWidget />
        <RelationshipGraph />
      </div>
    </motion.div>
  );
}

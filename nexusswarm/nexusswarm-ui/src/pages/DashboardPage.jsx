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
        display: 'flex',
        flex: 1,
        minHeight: 0,
        gap: 8,
        padding: '8px 12px 12px 12px',
        overflow: 'hidden',
        background: 'var(--bg-void)',
      }}
    >
      {/* ── LEFT COLUMN: Map & Analytics ─────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
        
        {/* Map Area */}
        <motion.div
          variants={panelReveal}
          className="glass-panel"
          style={{
            flex: 1,
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <FocusLayer regionId={FOCUS_REGIONS.MAP} style={{ flex: 1 }}>
            <TheaterMap />
            <MapOverlays />
          </FocusLayer>
        </motion.div>

        {/* Analytics Bottom Bar (Score, Network, Hypotheses) */}
        <motion.div
          variants={panelReveal}
          style={{
            height: '110px',
            display: 'flex',
            gap: 8,
            flexShrink: 0
          }}
        >
          {/* IQ Score wrapper */}
          <div className="glass-panel" style={{ width: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ScoreWidget />
          </div>
          
          {/* Relationship Graph wrapper */}
          <div className="glass-panel" style={{ width: 180, overflow: 'hidden', position: 'relative', padding: 4 }}>
            <RelationshipGraph />
          </div>
          
          {/* Hypothesis Tracker */}
          <div className="glass-panel" style={{ flex: 1, overflow: 'hidden' }}>
            <HypothesisTracker />
          </div>
        </motion.div>
      </div>


      {/* ── RIGHT COLUMN: Control & Telemetry ────────────────────────── */}
      <div className="right-panel-scroll" style={{ width: '380px', display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0, overflowY: 'auto', overflowX: 'hidden', paddingRight: '4px' }}>
        
        {/* Digital Twin */}
        <motion.div variants={panelReveal} className="glass-panel" style={{ minHeight: '120px', flexShrink: 0, overflow: 'hidden' }}>
          <ParallaxLayer depth={0.6} style={{ height: '100%' }}>
            <FocusLayer regionId={FOCUS_REGIONS.TWIN} style={{ height: '100%' }}>
              <DigitalTwin />
            </FocusLayer>
          </ParallaxLayer>
        </motion.div>

        {/* Drone Telemetry (2x2 Grid enforced internally) */}
        <motion.div variants={panelReveal} className="glass-panel" style={{ minHeight: '200px', flexShrink: 0, overflow: 'visible', zIndex: 10 }}>
          <ParallaxLayer depth={0.8} style={{ height: '100%' }}>
            <FocusLayer regionId={FOCUS_REGIONS.DRONES} style={{ height: '100%' }}>
              <DroneGrid />
            </FocusLayer>
          </ParallaxLayer>
        </motion.div>

        {/* Reasoning Stream */}
        <motion.div variants={panelReveal} className="glass-panel" style={{ flex: 1, minHeight: '120px', flexShrink: 0, overflow: 'hidden', zIndex: 5 }}>
          <ParallaxLayer depth={0.7} style={{ height: '100%' }}>
            <FocusLayer regionId={FOCUS_REGIONS.FEED} style={{ height: '100%' }}>
              <ReasoningStream />
            </FocusLayer>
          </ParallaxLayer>
        </motion.div>

        {/* Command Bar */}
        <motion.div variants={panelReveal} className="glass-panel" style={{ minHeight: '130px', flexShrink: 0, overflow: 'visible', zIndex: 50 }}>
          <ParallaxLayer depth={1.2} style={{ height: '100%' }}>
            <FocusLayer regionId={FOCUS_REGIONS.COMMAND} style={{ height: '100%' }}>
              <CommandBar />
            </FocusLayer>
          </ParallaxLayer>
        </motion.div>

      </div>
    </motion.div>
  );
}

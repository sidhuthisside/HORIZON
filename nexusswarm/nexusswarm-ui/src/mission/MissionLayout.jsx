import React from 'react';
import TheaterMap from './TheaterMap';
import MapOverlays from './MapOverlays';
import DronePanel from './DronePanel';
import BatterySparkline from './BatterySparkline';
import ReasoningFeed from './ReasoningFeed';
import TwinTimeline from './TwinTimeline';
import HypothesisTracker from './HypothesisTracker';
import MissionCommander from './MissionCommander';
import TopBar from './TopBar';
import LastBreathModal from './LastBreathModal';
import VotePanel from './VotePanel';
import RefusalAlert from './RefusalAlert';

export default function MissionLayout() {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '640px 1fr',
      gridTemplateRows: '48px 1fr 120px 180px 120px',
      width: '100vw',
      height: '100vh',
      gap: '0',
      background: 'var(--void)',
      position: 'relative'
    }}>
      <TopBar />

      <div style={{ gridRow: '2 / span 3', gridColumn: '1', position: 'relative' }}>
        <TheaterMap />
        <MapOverlays />
      </div>

      <div style={{ gridRow: '2', gridColumn: '2', overflow: 'hidden' }}>
        <TwinTimeline />
      </div>

      <div style={{ gridRow: '3', gridColumn: '2', overflow: 'hidden' }}>
        <DronePanel />
      </div>

      <div style={{ gridRow: '4', gridColumn: '2', overflow: 'hidden' }}>
        <ReasoningFeed />
      </div>

      <div style={{ gridRow: '5', gridColumn: '1', overflow: 'hidden' }}>
        <HypothesisTracker />
      </div>

      <div style={{ gridRow: '5', gridColumn: '2', overflow: 'hidden' }}>
        <MissionCommander />
      </div>

      <LastBreathModal />
      <VotePanel />
      <RefusalAlert />
    </div>
  );
}

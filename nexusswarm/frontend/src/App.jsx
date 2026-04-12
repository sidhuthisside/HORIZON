import { useEffect } from 'react';
import './styles/theme.css';
import { useWorldStore } from './store/worldStore';
import TheaterMap from './components/TheaterMap';
import DroneTelemetry from './components/DroneTelemetry';
import ReasoningFeed from './components/ReasoningFeed';
import TwinTimeline from './components/TwinTimeline';
import VotePanel from './components/VotePanel';
import LastBreathModal from './components/LastBreathModal';
import MissionCommander from './components/MissionCommander';
import HypothesisTracker from './components/HypothesisTracker';
import NegotiationArena from './components/NegotiationArena';
import RefusalAlert from './components/RefusalAlert';

export default function App() {
  const { connect, tick, connected, banner, activeVote, showLastBreath, negotiationState, activeRefusal } = useWorldStore();

  useEffect(() => {
    connect();
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', background: 'var(--bg-void)',
                  display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* Top bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '4px 12px', background: 'rgba(0,0,0,0.6)',
        borderBottom: '1px solid var(--border-dim)', flexShrink: 0
      }}>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 13, fontWeight: 900,
                      letterSpacing: 4, color: 'var(--phantom-cyan)' }}>
          NEXUS<span style={{ color: 'var(--text-muted)' }}>SWARM</span>
        </div>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <span className="tick-counter">T={String(tick).padStart(3,'0')}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6,
                        fontFamily: 'var(--font-mono)', fontSize: 10,
                        color: connected ? 'var(--atlas-green)' : 'var(--red-alert)' }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%',
                          background: connected ? 'var(--atlas-green)' : 'var(--red-alert)',
                          animation: 'pulse-dot 1.5s infinite' }} />
            {connected ? 'WORLD ENGINE LIVE' : 'DISCONNECTED'}
          </div>
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
          DISTRIBUTED COGNITIVE WARFARE INTELLIGENCE SYSTEM
        </div>
      </div>

      {/* Main layout */}
      <div className="nexus-layout" style={{ flex: 1, minHeight: 0 }}>

        {/* LEFT: Theater Map */}
        <div className="panel" style={{ gridRow: '1 / span 2', position: 'relative',
                                        display: 'flex', flexDirection: 'column' }}>
          <div className="panel-header">
            <div className="dot" />
            THEATER MAP · 80×80
            <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10 }}>
              CANVAS · 640px
            </span>
          </div>
          <div style={{ flex: 1, overflow: 'hidden', display: 'flex',
                        alignItems: 'center', justifyContent: 'center',
                        background: '#020408', position: 'relative' }}>
            <TheaterMap />
            {activeVote && <VotePanel />}
            {showLastBreath && <LastBreathModal />}
          </div>
        </div>

        {/* RIGHT TOP: Twin Timeline */}
        <div className="panel">
          <div className="panel-header">
            <div className="dot" style={{ background: 'var(--hermes-purple)' }} />
            DIGITAL TWIN — 3 FUTURES
          </div>
          <TwinTimeline />
        </div>

        {/* RIGHT MIDDLE: Drone Telemetry */}
        <div className="panel">
          <div className="panel-header">
            <div className="dot" style={{ background: 'var(--aegis-amber)' }} />
            DRONE TELEMETRY
          </div>
          <DroneTelemetry />
        </div>

        {/* RIGHT BOTTOM: Reasoning Feed + Negotiation Arena */}
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-header">
            <div className="dot" style={{ background: 'var(--phantom-cyan)' }} />
            REASONING FEED
            {negotiationState && (
              <span style={{ marginLeft: 'auto', fontSize: 9, color: '#ffaa00',
                             letterSpacing: 1, animation: 'pulse-text 1.5s infinite' }}>
                ● NEGOTIATING
              </span>
            )}
          </div>
          <div style={{ height: 'calc(100% - 28px)', overflow: 'hidden',
                        display: 'flex', flexDirection: 'column' }}>
            {negotiationState && (
              <div style={{ padding: '8px 8px 0', flexShrink: 0 }}>
                <NegotiationArena />
              </div>
            )}
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <ReasoningFeed />
            </div>
          </div>
        </div>

        {/* BOTTOM LEFT: Hypothesis Tracker */}
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-header">
            <div className="dot" style={{ background: 'var(--hermes-purple)' }} />
            HYPOTHESIS TRACKER
          </div>
          <div style={{ height: 'calc(100% - 28px)', overflow: 'hidden' }}>
            <HypothesisTracker />
          </div>
        </div>

        {/* BOTTOM RIGHT: Mission Commander */}
        <div className="panel">
          <div className="panel-header">
            <div className="dot" style={{ background: 'var(--aegis-amber)' }} />
            MISSION COMMANDER
          </div>
          <MissionCommander />
        </div>
      </div>

      {/* WOW MOMENT 2 — Refusal Alert (global, fixed position) */}
      {activeRefusal && <RefusalAlert />}

      {/* Mission Banner */}
      {banner && (
        <div className="mission-banner">{banner}</div>
      )}
    </div>
  );
}

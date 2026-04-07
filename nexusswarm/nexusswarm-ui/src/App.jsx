import React, { useEffect } from 'react';
import { useWorldStore } from './store/worldStore';
import { useEventStore } from './store/eventStore';
import { useUIStore } from './store/uiStore';
import HeroCanvas from './hero/HeroCanvas';
import AppShell from './layout/AppShell';
import './index.css';

// Bridge: sync worldStore updates → eventStore & uiStore
function StoreSync() {
  useEffect(() => {
    const unsub = useWorldStore.subscribe((state, prev) => {
      // Push events to eventStore
      if (state.events !== prev.events || state.tick !== prev.tick) {
        useEventStore.getState().pushEvents(
          state.events,
          state.tick,
          state.coverage,
          state.threatLevel,
          state.drones,
        );
      }

      // Add replay snapshot
      if (state.tick !== prev.tick) {
        useUIStore.getState().addSnapshot({
          tick: state.tick,
          drones: state.drones,
          events: state.events,
          coverage: state.coverage,
        });
      }

      // Derive system intelligence score
      const drones = Object.values(state.drones || {});
      const alive = drones.filter(d => d.alive).length;
      const avgBattery = alive > 0
        ? drones.filter(d => d.alive).reduce((s, d) => s + (d.battery || 0), 0) / alive
        : 0;
      const coverage = state.coverage || 0;
      const threatPenalty = (state.threatLevel || 0) * 10;
      const score = Math.max(0, Math.min(100,
        alive * 15 + avgBattery * 0.3 + coverage * 0.4 - threatPenalty
      ));
      if (Math.abs(score - useUIStore.getState().systemScore) > 0.5) {
        useUIStore.getState().setSystemScore(score);
      }

      // Trigger cinematic FX on events
      const newEvents = state.events || [];
      const prevEvents = prev.events || [];
      if (newEvents.length > prevEvents.length) {
        const latest = newEvents[newEvents.length - 1];
        if (latest?.type === 'refusal' || newEvents.some(e => e.message?.includes('REJECTED'))) {
          useUIStore.getState().triggerFX('refusalShake', 600);
          useUIStore.getState().triggerFX('redFlash', 500);
        }
        if (latest?.type === 'consensus') {
          useUIStore.getState().triggerFX('consensusWave', 1200);
        }
      }

      // Drone loss FX
      const prevDrones = prev.drones || {};
      for (const [id, drone] of Object.entries(state.drones || {})) {
        if (drone.alive === false && prevDrones[id]?.alive !== false) {
          useUIStore.getState().triggerFX('dronelossDim', 3000);
        }
      }
    });

    return unsub;
  }, []);

  return null;
}

export default function App() {
  const { connect, heroComplete } = useWorldStore();

  useEffect(() => {
    connect();
  }, [connect]);

  return (
    <>
      <StoreSync />

      {!heroComplete && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1, backgroundColor: '#020408' }}>
          <HeroCanvas />
        </div>
      )}

      {heroComplete && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2 }}>
          <AppShell />
        </div>
      )}
    </>
  );
}

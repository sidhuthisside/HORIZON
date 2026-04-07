import React from 'react';
import { useWorldStore } from '../store/worldStore';

export default function TopBar() {
  const tick = useWorldStore(s => s.tick);
  const connected = useWorldStore(s => s.connected);
  const coverage = useWorldStore(s => s.coverage);

  return (
    <div style={{
      gridColumn: '1 / -1',
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      padding: '0 20px',
      background: '#050810',
      borderBottom: '1px solid rgba(0, 212, 255, 0.15)'
    }}>
      <div style={{ 
        fontFamily: 'var(--font-mono)', 
        fontWeight: 'bold', 
        fontSize: '14px', 
        letterSpacing: '0.3em' 
      }}>
        NEXUSSWARM
      </div>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
          <span style={{ fontSize: '12px', fontWeight: 'bold' }}>T-{String(tick).padStart(3, '0')}</span>
          <span style={{ fontSize: '9px', color: 'rgba(0, 212, 255, 0.4)' }}>MISSION TICK</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', width: '100px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', marginBottom: '2px' }}>
            <span>SEARCH INTEGRITY</span>
            <span style={{ color: '#00d4ff' }}>{coverage}%</span>
          </div>
          <div style={{ height: '3px', background: 'rgba(0, 212, 255, 0.1)', borderRadius: '1.5px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${coverage}%`, background: '#00d4ff', transition: 'width 0.5s ease' }} />
          </div>
        </div>

        <span style={{ fontSize: '10px', color: connected ? '#00ff88' : '#ffaa00' }}>
          <span style={{ 
            display: 'inline-block',
            width: '8px', 
            height: '8px', 
            borderRadius: '50%',
            background: connected ? '#00ff88' : '#ffaa00',
            marginRight: '8px',
            animation: connected ? 'pulse 1s infinite alternate' : 'none'
          }} />
          {connected ? 'WORLD ENGINE LIVE' : 'CONNECTING...'}
        </span>
      </div>

      <div style={{ 
        fontFamily: 'var(--font-mono)', 
        fontSize: '10px', 
        letterSpacing: '0.15em', 
        color: 'rgba(0, 212, 255, 0.5)' 
      }}>
        DISTRIBUTED COGNITIVE SWARM INTELLIGENCE SYSTEM
      </div>
      
      <style>{`
        @keyframes pulse {
          from { opacity: 1; }
          to { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
}

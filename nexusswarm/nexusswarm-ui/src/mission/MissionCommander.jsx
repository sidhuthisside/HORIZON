import { useState } from 'react';
import { useWorldStore } from '../store/worldStore';

const GHOST_TEXTS = [
  'Send Phantom to northern edge...',
  'All drones converge on sector 7...',
  'Prioritize survivor at [24, 31]...',
  'Recall Hermes to base...',
  'Scout sector 5 perimeter first...',
];

export default function MissionCommander() {
  const [directive, setDirective] = useState('');
  const [ghostIdx, setGhostIdx] = useState(0);
  const [demoCountdown, setDemoCountdown] = useState(null);
  const { issueCommand, startSimulation, stressTest, loadDemo, downloadAuditLog, toggleTwin } = useWorldStore();

  const handleDemoMode = () => {
    setDemoCountdown(3);
    
    let cnt = 3;
    const interval = setInterval(() => {
      cnt -= 1;
      if (cnt > 0) {
        setDemoCountdown(cnt);
      } else {
        clearInterval(interval);
        setDemoCountdown(null);
        loadDemo();
      }
    }, 1000);
  };

  const handleSend = async () => {
    if (!directive.trim()) return;
    await issueCommand(directive);
    setDirective('');
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  return (
    <div className="commander-panel">
      <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, letterSpacing: 2,
                    color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
        Issue Directive to Swarm
      </div>
      <input
        className="directive-input"
        value={directive}
        onChange={e => setDirective(e.target.value)}
        onKeyDown={handleKey}
        placeholder={GHOST_TEXTS[ghostIdx % GHOST_TEXTS.length]}
        onFocus={() => setGhostIdx(i => i + 1)}
      />
      <div className="cmd-buttons">
        <button className="cmd-btn primary" onClick={handleSend}>
          ▶ ISSUE DIRECTIVE
        </button>
        <button className="cmd-btn" onClick={startSimulation}>
          ▶ START SIM
        </button>
        <button className="cmd-btn" onClick={handleDemoMode} disabled={demoCountdown !== null}>
          {demoCountdown !== null ? `DEMO STARTING IN ${demoCountdown}...` : '⬛ DEMO MODE'}
        </button>
        <button className="cmd-btn danger" onClick={stressTest}>
          ⚡ STRESS TEST
        </button>
        <button className="cmd-btn" onClick={toggleTwin}>
          ◈ TWIN VIEW
        </button>
        <button className="cmd-btn" onClick={downloadAuditLog}>
          ↓ AUDIT LOG
        </button>
      </div>
      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
                    borderTop: '1px solid var(--border-dim)', paddingTop: 6 }}>
        COMMANDER → Directives are assessed for risk before reaching drones. Drones may refuse.
      </div>
    </div>
  );
}

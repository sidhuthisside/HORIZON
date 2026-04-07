import { useEffect, useRef } from 'react';
import { useWorldStore } from '../store/worldStore';

const DRONE_CLASS = {
  phantom: 'feed-drone-phantom',
  aegis:   'feed-drone-aegis',
  hermes:  'feed-drone-hermes',
  atlas:   'feed-drone-atlas',
};

export default function ReasoningFeed() {
  const missionLog = useWorldStore(s => s.missionLog);
  const tick = useWorldStore(s => s.tick);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [missionLog.length]);

  return (
    <div className="reasoning-feed">
      {missionLog.map((entry, i) => {
        const msg = entry.message || '';
        const droneId = ['phantom','aegis','hermes','atlas'].find(d =>
          msg.toLowerCase().includes(d)
        );

        // Refusal card
        if (msg.includes('DIRECTIVE REJECTED') || msg.includes('─ DIRECTIVE REJECTED')) {
          return (
            <div key={i} className="feed-card refusal">
              <div className="card-title refusal">▣ DIRECTIVE REJECTED</div>
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: '11px', color: 'var(--text-secondary)' }}>
                {msg.replace(/[┌─│└]/g, '').trim()}
              </pre>
            </div>
          );
        }

        // Negotiation card
        if (msg.includes('NEGOTIATION') && (msg.includes('ACTIVE') || msg.includes('STARTED'))) {
          return (
            <div key={i} className="feed-card negotiation">
              <div className="card-title negotiation">⚔ NEGOTIATION ACTIVE</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>{msg}</div>
            </div>
          );
        }

        // Last breath card
        if (msg.includes('LAST BREATH') || msg.includes('⚡')) {
          return (
            <div key={i} className="feed-card last-breath">
              <div className="card-title last-breath">⚡ LAST BREATH PROTOCOL</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>{msg}</div>
            </div>
          );
        }

        // Hypothesis card
        if (msg.includes('HYPOTHESIS') || msg.includes('⬡')) {
          return (
            <div key={i} className="feed-card hypothesis">
              <div className="card-title hypothesis">⬡ HYPOTHESIS REGISTERED</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>{msg}</div>
            </div>
          );
        }

        // Adversary event
        if (msg.includes('ADVERSARY') || msg.includes('⚠')) {
          return (
            <div key={i} className="feed-card adversary">
              <div className="card-title adversary">⚠ ADVERSARY EVENT</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>{msg}</div>
            </div>
          );
        }

        // Standard entry
        return (
          <div key={i} className="feed-entry">
            <span className="feed-tick">[T={String(entry.tick ?? '?').padStart(3, '0')}] </span>
            {droneId && (
              <span className={DRONE_CLASS[droneId]}>
                [{droneId.toUpperCase()}·{msg.match(/SEARCHING|ALERT|CRITICAL|CONVERGING|RETURNING|GRIEVING|PROTESTING/)?.[0] || '—'}] {' '}
              </span>
            )}
            <span className="feed-text">{msg}</span>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}

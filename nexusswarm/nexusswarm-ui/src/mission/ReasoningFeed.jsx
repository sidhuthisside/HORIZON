import React, { useEffect, useRef, useState } from 'react';
import { useWorldStore } from '../store/worldStore';

function TypewriterEntry({ entry, animate, onUpdate }) {
  const [length, setLength] = useState(animate ? 0 : (entry.text ? entry.text.length : 0));

  useEffect(() => {
    if (!animate || !entry.text) {
      setLength(entry.text ? entry.text.length : 0);
      return;
    }
    
    let lastTime = window.performance.now();
    let frameId;
    let currentLength = 0;
    
    const tick = (now) => {
      const delta = now - lastTime;
      if (delta >= 20) {
        const charsToAdd = Math.floor(delta / 20);
        currentLength = Math.min(entry.text.length, currentLength + charsToAdd);
        setLength(currentLength);
        lastTime = now - (delta % 20); // carry over residual time
        if (onUpdate) onUpdate();
      }
      
      if (currentLength < entry.text.length) {
        frameId = requestAnimationFrame(tick);
      }
    };
    
    frameId = requestAnimationFrame(tick);
    
    return () => cancelAnimationFrame(frameId);
  }, [animate, entry.text, onUpdate]);

  if (!entry || !entry.text) return null;

  return (
    <div style={{
      borderLeft: `2px solid ${entry.color}`,
      paddingLeft: 12,
      marginBottom: 8
    }}>
      <span style={{color:'#555', fontSize:11}}>
        [T={String(entry.tick).padStart(3,'0')}]
      </span>
      <span style={{color: entry.color, fontSize:11, marginLeft:6}}>
        [{(entry.drone || '').toUpperCase()} · {entry.role || 'Drone'} · {entry.state || 'UNKNOWN'}]
      </span>
      <div style={{color:'#aab0c0', fontSize:12, marginTop:3, lineHeight:1.6}}>
        {entry.text.substring(0, length)}
      </div>
    </div>
  );
}

export default function ReasoningFeed() {
  const reasoningLog = useWorldStore(s => s.reasoningLog) || [];
  const feedRef = useRef(null);
  const prevLengthRef = useRef(reasoningLog.length);

  // We capture the "new" entries by checking against prevLength
  const [renderedLog, setRenderedLog] = useState([]);

  useEffect(() => {
    // When log changes, we want to know which ones are new
    const isInitialLoad = prevLengthRef.current === 0 && reasoningLog.length > 0;
    
    setRenderedLog(reasoningLog.map((entry, i) => ({
      ...entry,
      isNew: !isInitialLoad && i >= prevLengthRef.current
    })));

    prevLengthRef.current = reasoningLog.length;
  }, [reasoningLog]);

  const scrollToBottom = () => {
    feedRef.current?.scrollTo({
      top: feedRef.current.scrollHeight,
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    scrollToBottom();
  }, [renderedLog]);

  return (
    <div className="reasoning-feed" style={{ overflowY: 'auto', height: '100%', padding: '10px' }} ref={feedRef}>
      {renderedLog.map((entry, i) => (
        <TypewriterEntry 
          key={`${entry.tick}-${entry.drone}-${i}`} 
          entry={entry} 
          animate={entry.isNew} 
          onUpdate={scrollToBottom}
        />
      ))}
    </div>
  );
}

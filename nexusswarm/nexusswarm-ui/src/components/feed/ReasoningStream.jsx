/**
 * ReasoningStream.jsx — ELITE UPGRADE
 * - Thinking anticipation dots before every message
 * - Variable typing speed (slower for complex thoughts, faster under pressure)
 * - 200ms decision delay illusion
 * - Confidence-based opacity on entries
 * - Temporal activity awareness
 */
import React, { useEffect, useRef, useState, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWorldStore } from '../../store/worldStore';
import { useUIStore } from '../../store/uiStore';
import { useTemporalStore } from '../../system/temporalUI';
import { getStreamingSpeed } from '../../animations/adaptiveMotion';
import LastBreathModal from '../../mission/LastBreathModal';
import VotePanel from '../../mission/VotePanel';
import RefusalAlert from '../../mission/RefusalAlert';

const DRONE_COLORS = {
  phantom: '#00d4ff',
  aegis:   '#ffaa00',
  hermes:  '#9988ff',
  atlas:   '#00ff88',
};

const DRONE_IDS = ['phantom', 'aegis', 'hermes', 'atlas'];

const KEYWORDS = {
  CRITICAL:    'var(--red-alert)',
  REFUSAL:     'var(--red-alert)',
  SEARCHING:   'var(--phantom-cyan)',
  HYPOTHESIS:  'var(--hermes-purple)',
  NEGOTIATION: 'var(--aegis-amber)',
  ALERT:       'var(--aegis-amber)',
  CONSENSUS:   'var(--atlas-green)',
  CONVERGING:  'var(--atlas-green)',
  SURVIVOR:    'var(--atlas-green)',
  LAST:        'var(--atlas-green)',
};

function highlightText(text) {
  if (!text) return '';
  const parts = text.split(/(\b(?:CRITICAL|REFUSAL|SEARCHING|HYPOTHESIS|NEGOTIATION|ALERT|CONSENSUS|CONVERGING|SURVIVOR|LAST)\b)/);
  return parts.map((part, i) =>
    KEYWORDS[part]
      ? <span key={i} style={{ color: KEYWORDS[part], fontWeight: 700, textShadow: `0 0 8px ${KEYWORDS[part]}99` }}>{part}</span>
      : part
  );
}

// Thinking dots — animates before the message appears
function ThinkingDots() {
  return (
    <motion.span
      style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 4 }}
      animate={{ opacity: [0.3, 1, 0.3] }}
      transition={{ duration: 0.7, repeat: Infinity }}
    >
      ···
    </motion.span>
  );
}

// Token stream with variable speed + decision delay
function StreamingText({ text, speed, delayMs = 0, onComplete }) {
  const [displayed, setDisplayed] = useState('');
  const [thinking, setThinking]   = useState(true);
  const fullRef = useRef(text);
  const timerRef = useRef(null);

  useEffect(() => {
    fullRef.current = text;
    setDisplayed('');
    setThinking(true);

    // Decision delay — 150-300ms pause before output (thinking illusion)
    const delay = delayMs + Math.random() * 150;
    const thinkTimeout = setTimeout(() => {
      setThinking(false);
      let i = 0;

      // Variable speed: complex sentences get slower mid-way
      const getSpeed = () => {
        const adaptiveSpeed = getStreamingSpeed();
        const complexity = text.length > 120 ? 1.4 : 1.0;
        const midSlowdown = i > text.length * 0.4 && i < text.length * 0.6 ? 1.3 : 1.0;
        return adaptiveSpeed * complexity * midSlowdown;
      };

      const step = () => {
        i += 2; // 2 chars per tick for smoother feel
        setDisplayed(fullRef.current.slice(0, i));
        if (i < fullRef.current.length) {
          timerRef.current = setTimeout(step, getSpeed());
        } else {
          onComplete?.();
        }
      };
      step();
    }, delay);

    return () => {
      clearTimeout(thinkTimeout);
      clearTimeout(timerRef.current);
    };
  }, [text]);

  if (thinking) return <ThinkingDots />;
  return <span>{highlightText(displayed)}</span>;
}

// Card types ──────────────────────────────────────────────────────────────────

const RefusalCard = memo(({ entry }) => (
  <motion.div
    initial={{ opacity: 0, x: -20, scaleX: 0.96 }}
    animate={{ opacity: 1, x: 0, scaleX: 1 }}
    transition={{ type: 'spring', stiffness: 400, damping: 28 }}
    className="feed-card-refusal"
    style={{ marginBottom: 10, transformOrigin: 'left center' }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
      <motion.div
        animate={{ opacity: [1, 0.2, 1] }}
        transition={{ duration: 0.4, repeat: 3 }}
        style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--red-alert)', boxShadow: '0 0 8px var(--red-alert)' }}
      />
      <span style={{ fontFamily: 'var(--font-hud)', fontSize: 10, fontWeight: 700, letterSpacing: 2, color: 'var(--red-alert)', textTransform: 'uppercase' }}>
        DIRECTIVE REJECTED
      </span>
    </div>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
      <StreamingText text={entry.message?.replace(/[┌─│└]/g, '').trim() || ''} delayMs={80} />
    </div>
  </motion.div>
));

const NegotiationCard = memo(({ entry }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ type: 'spring', stiffness: 300, damping: 25 }}
    className="feed-card-negotiation"
    style={{ marginBottom: 10 }}
  >
    <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, fontWeight: 700, letterSpacing: 2, color: 'var(--aegis-amber)', marginBottom: 4, textTransform: 'uppercase' }}>
      ⚔ NEGOTIATION ACTIVE
    </div>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
      <StreamingText text={entry.message || ''} delayMs={60} />
    </div>
  </motion.div>
));

const LastBreathCard = memo(({ entry }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.92 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ type: 'spring', stiffness: 250, damping: 18 }}
    className="feed-card-lastbreath"
    style={{ marginBottom: 10 }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
      <motion.div
        animate={{ scale: [1, 1.6, 1], opacity: [1, 0.4, 1] }}
        transition={{ duration: 0.8, repeat: 2 }}
        style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--atlas-green)', boxShadow: '0 0 10px var(--atlas-green)' }}
      />
      <span style={{ fontFamily: 'var(--font-hud)', fontSize: 10, fontWeight: 700, letterSpacing: 2, color: 'var(--atlas-green)', textTransform: 'uppercase' }}>
        LAST BREATH PROTOCOL
      </span>
    </div>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
      <StreamingText text={entry.message || ''} delayMs={200} />
    </div>
  </motion.div>
));

const HypothesisCard = memo(({ entry }) => (
  <motion.div
    initial={{ opacity: 0, x: -12 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ type: 'spring', stiffness: 280, damping: 24 }}
    style={{
      marginBottom: 8,
      borderLeft: '2px solid var(--hermes-purple)',
      background: 'rgba(153,136,255,0.04)',
      borderRadius: '0 4px 4px 0',
      padding: '6px 8px',
    }}
  >
    <div style={{ fontFamily: 'var(--font-hud)', fontSize: 9, color: 'var(--hermes-purple)', letterSpacing: 2, marginBottom: 2, textTransform: 'uppercase' }}>⬡ HYPOTHESIS</div>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>
      <StreamingText text={entry.message || ''} delayMs={120} />
    </div>
  </motion.div>
));

const StandardEntry = memo(({ entry, isNew }) => {
  const msg = entry.message || '';
  const droneId = DRONE_IDS.find(d => msg.toLowerCase().includes(d));
  const droneColor = droneId ? DRONE_COLORS[droneId] : 'var(--text-secondary)';
  const confidence = entry.confidence ?? 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, x: isNew ? -4 : 0 }}
      animate={{ opacity: confidence * 0.6 + 0.4, y: 0, x: 0 }}
      transition={{ type: 'spring', stiffness: 350, damping: 28 }}
      style={{ marginBottom: 8 }}
    >
      <div style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', flexShrink: 0 }}>
          T={String(entry.tick ?? '?').padStart(3, '0')}
        </span>
        {droneId && (
          <span style={{ fontFamily: 'var(--font-hud)', fontSize: 9, color: droneColor, fontWeight: 700, letterSpacing: 2 }}>
            [{droneId.toUpperCase()}]
          </span>
        )}
        {/* Confidence bar — micro indicator */}
        {entry.confidence != null && (
          <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
            <div style={{ width: 28, height: 2, background: 'rgba(26,37,53,0.8)', borderRadius: 1, overflow: 'hidden' }}>
              <div style={{ width: `${confidence * 100}%`, height: '100%', background: droneColor, opacity: 0.7 }} />
            </div>
          </div>
        )}
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-primary)', lineHeight: 1.55, marginTop: 2 }}>
        {isNew
          ? <StreamingText text={msg} delayMs={50} speed={getStreamingSpeed()} />
          : highlightText(msg)
        }
      </div>
    </motion.div>
  );
});

const ReasoningEntry = memo(({ entry, isNew }) => {
  const droneColor = DRONE_COLORS[entry.drone_id] || 'var(--text-secondary)';
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, x: isNew ? -4 : 0 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      transition={{ type: 'spring', stiffness: 350, damping: 28 }}
      style={{ marginBottom: 8 }}
    >
      <div style={{ display: 'flex', gap: 6, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>
          [T={String(entry.tick ?? '?').padStart(3, '0')}]
        </span>
        <span style={{ fontFamily: 'var(--font-hud)', fontSize: 9, fontWeight: 700, letterSpacing: 1 }}>
          <span style={{ color: droneColor }}>{entry.drone?.toUpperCase() || entry.drone_id?.toUpperCase()}</span>
          <span style={{ color: 'var(--text-muted)', margin: '0 4px' }}>·</span>
          <span style={{ color: 'var(--text-primary)' }}>{entry.role?.toUpperCase()}</span>
          <span style={{ color: 'var(--text-muted)', margin: '0 4px' }}>·</span>
          <span style={{ color: KEYWORDS[entry.state] || 'var(--text-muted)' }}>{entry.state?.toUpperCase()}</span>
        </span>
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-primary)', lineHeight: 1.55, marginTop: 4 }}>
        {isNew
          ? <StreamingText text={`"${entry.text}"`} delayMs={50} speed={getStreamingSpeed()} />
          : highlightText(`"${entry.text}"`)
        }
      </div>
    </motion.div>
  );
});

function FeedEntry({ entry, isNew }) {
  if (entry.text !== undefined) return <ReasoningEntry entry={entry} isNew={isNew} />;
  
  const msg = entry.message || '';
  if (msg.includes('DIRECTIVE REJECTED') || msg.includes('REFUSAL')) return <RefusalCard entry={entry} />;
  if (msg.includes('NEGOTIATION')) return <NegotiationCard entry={entry} />;
  if (msg.includes('LAST BREATH') || msg.includes('⚡')) return <LastBreathCard entry={entry} />;
  if (msg.includes('HYPOTHESIS') || msg.includes('⬡')) return <HypothesisCard entry={entry} />;
  return <StandardEntry entry={entry} isNew={isNew} />;
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ReasoningStream() {
  const missionLog       = useWorldStore(s => s.missionLog) || [];
  const reasoningLog     = useWorldStore(s => s.reasoning_log) || [];
  const showLastBreath   = useWorldStore(s => s.showLastBreath);
  const activeVote       = useWorldStore(s => s.activeVote);
  const activityLevel    = useTemporalStore(s => s.activityLevel);
  const bottomRef        = useRef(null);
  const [paused, setPaused] = useState(false);
  
  const combinedLog = [...missionLog, ...reasoningLog].sort((a,b) => (a.tick || 0) - (b.tick || 0));
  
  const [prevLen, setPrevLen] = useState(0);

  useEffect(() => {
    if (!paused && combinedLog.length !== prevLen) {
      setPrevLen(combinedLog.length);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 400);
    }
  }, [combinedLog.length, paused]);

  const visibleLog = combinedLog.slice(-60);

  // Activity indicator
  const indicatorColor = activityLevel === 'critical' ? 'var(--red-alert)' : activityLevel === 'active' ? 'var(--aegis-amber)' : 'var(--atlas-green)';
  const indicatorLabel = activityLevel === 'critical' ? 'CRITICAL' : activityLevel === 'active' ? '● LIVE' : '◌ CALM';

  return (
    <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 12px', borderBottom: '1px solid rgba(0,212,255,0.06)', flexShrink: 0 }}>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          Reasoning Stream
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {/* Activity indicator */}
          <motion.div
            animate={{ opacity: activityLevel === 'critical' ? [1, 0.2, 1] : [0.6, 1, 0.6] }}
            transition={{ duration: activityLevel === 'critical' ? 0.35 : 1.5, repeat: Infinity }}
            style={{ fontFamily: 'var(--font-hud)', fontSize: 8, letterSpacing: 2, color: indicatorColor, textTransform: 'uppercase' }}
          >
            {indicatorLabel}
          </motion.div>
          {/* Pause toggle */}
          <div
            onClick={() => setPaused(p => !p)}
            style={{ fontFamily: 'var(--font-hud)', fontSize: 8, letterSpacing: 2, color: paused ? 'var(--aegis-amber)' : 'var(--text-muted)', cursor: 'pointer', textTransform: 'uppercase' }}
          >
            {paused ? '⏸' : '⏵'}
          </div>
        </div>
      </div>

      {/* Stream */}
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', scrollBehavior: 'smooth' }}
        className="scroll-hidden"
      >
        <AnimatePresence initial={false}>
          {visibleLog.map((entry, i) => (
            <FeedEntry
              key={`${entry.tick ?? i}-${i}`}
              entry={entry}
              isNew={i === visibleLog.length - 1 && missionLog.length !== prevLen}
            />
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Overlays */}
      <AnimatePresence>{showLastBreath && <LastBreathModal />}</AnimatePresence>
      <AnimatePresence>{activeVote && <VotePanel />}</AnimatePresence>
      <RefusalAlert />
    </div>
  );
}

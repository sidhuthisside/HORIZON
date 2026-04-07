/**
 * FocusBlur.jsx
 * Perceptual depth system — creates cinematic focus by
 * blurring non-active UI regions when something important is happening.
 * All layers share a single context to avoid prop drilling.
 */
import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { subscribeAttention, clearFocus } from '../../system/attentionEngine';

// ── Context ───────────────────────────────────────────────────────────────────
const FocusCtx = createContext({ activeRegion: null, dimLevel: 0 });

export function useFocusContext() {
  return useContext(FocusCtx);
}

// ── Provider — wraps the entire app shell ────────────────────────────────────
export function FocusProvider({ children }) {
  const [state, setState] = useState({ activeRegion: null, dimLevel: 0 });

  useEffect(() => {
    const unsub = subscribeAttention(s => setState({ ...s }));
    return unsub;
  }, []);

  return (
    <FocusCtx.Provider value={state}>
      {children}
    </FocusCtx.Provider>
  );
}

/**
 * FocusLayer — wrap any major UI section.
 * When attention focuses on a DIFFERENT region, this panel blurs.
 * When it IS the focused region, it gets a subtle highlight ring.
 */
export const FocusLayer = React.memo(function FocusLayer({
  regionId,
  children,
  style,
  className,
  ...props
}) {
  const { activeRegion, dimLevel } = useFocusContext();

  const isFocused    = activeRegion === regionId;
  const isSuppressed = activeRegion !== null && !isFocused;
  const suppressAmt  = isSuppressed ? dimLevel : 0;

  return (
    <div
      id={regionId}
      className={className}
      style={{
        ...style,
        position: 'relative',
        transition: 'filter 0.5s cubic-bezier(0.23,1,0.32,1), opacity 0.5s cubic-bezier(0.23,1,0.32,1)',
        filter: isSuppressed
          ? `blur(${Math.round(suppressAmt * 20)}px) brightness(${1 - suppressAmt * 0.5})`
          : 'none',
        opacity: isSuppressed ? 1 - suppressAmt * 0.6 : 1,
        // Focus ring on active region — subtle neon edge
        outline: isFocused ? '1px solid rgba(0,212,255,0.25)' : 'none',
        boxShadow: isFocused ? 'inset 0 0 40px rgba(0,212,255,0.04)' : 'none',
        zIndex: isFocused ? 2 : 1,
      }}
      {...props}
    >
      {children}
    </div>
  );
});

/**
 * ParallaxLayer — applies mouse-based parallax offset.
 * Deeper layers move less (background), shallow layers move more (foreground).
 *
 * depth: 0 = no movement (background), 1 = maximum movement (foreground)
 */
export function ParallaxLayer({ depth = 0.5, children, style, ...props }) {
  const ref = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(null);
  const currentOffsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMouseMove = (e) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      mouseRef.current = {
        x: (e.clientX - cx) / cx,
        y: (e.clientY - cy) / cy,
      };
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });

    const loop = () => {
      const target = {
        x: mouseRef.current.x * depth * 12,
        y: mouseRef.current.y * depth * 8,
      };
      const cur = currentOffsetRef.current;
      cur.x += (target.x - cur.x) * 0.06;
      cur.y += (target.y - cur.y) * 0.06;

      if (ref.current) {
        ref.current.style.transform = `translate(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px)`;
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      cancelAnimationFrame(rafRef.current);
    };
  }, [depth]);

  return (
    <div ref={ref} style={{ willChange: 'transform', ...style }} {...props}>
      {children}
    </div>
  );
}

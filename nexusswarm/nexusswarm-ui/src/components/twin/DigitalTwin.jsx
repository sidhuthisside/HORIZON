import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { motion, AnimatePresence } from 'framer-motion';
import { useWorldStore } from '../../store/worldStore';

const FUTURE_COLORS = { A: '#00d4ff', B: '#00ff88', C: '#ffaa00' };

const MOCK_FUTURES = {
  A: { coverage: 72, risk: 'LOW',    survivors: 3, label: 'CAUTIOUS SWEEP' },
  B: { coverage: 88, risk: 'MEDIUM', survivors: 5, label: 'AGGRESSIVE ADVANCE' },
  C: { coverage: 61, risk: 'HIGH',   label: 'PERIMETER HOLD', survivors: 2 },
};

function buildFutureData(futureKey, futureData, tick) {
  // Simulate a flowing timeline series
  return Array.from({ length: 20 }, (_, i) => ({
    x: i,
    y: 20 + (futureData?.coverage || 50) * (0.4 + i / 20 * 0.6) + Math.sin(i * 0.8 + tick * 0.1 + futureKey.charCodeAt(0)) * 8,
  }));
}

export default function DigitalTwin() {
  const svgRef = useRef(null);
  const twinFutures = useWorldStore(s => s.twinFutures);
  const trackingFuture = useWorldStore(s => s.trackingFuture);
  const tick = useWorldStore(s => s.tick);
  const [hoveredFuture, setHoveredFuture] = useState(null);

  const futures = Object.keys(MOCK_FUTURES).length ? MOCK_FUTURES : twinFutures;

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    const W = svgRef.current?.clientWidth || 400;
    const H = 70; // Fit safely within available 90px

    svg.selectAll('*').remove();
    svg.attr('width', W).attr('height', H);

    const xScale = d3.scaleLinear().domain([0, 19]).range([8, W - 8]);
    const yScale = d3.scaleLinear().domain([0, 100]).range([H - 8, 8]);

    const line = d3.line()
      .x(d => xScale(d.x))
      .y(d => yScale(d.y))
      .curve(d3.curveCatmullRom.alpha(0.5));

    ['A', 'B', 'C'].forEach(key => {
      const futureData = futures[key] || MOCK_FUTURES[key];
      const data = buildFutureData(key, futureData, tick);
      const color = FUTURE_COLORS[key];
      const isTracking = trackingFuture === key;
      const isHovered = hoveredFuture === key;

      const totalLength = 500;

      // Area fill
      const area = d3.area()
        .x(d => xScale(d.x))
        .y0(H - 8)
        .y1(d => yScale(d.y))
        .curve(d3.curveCatmullRom.alpha(0.5));

      svg.append('path')
        .datum(data)
        .attr('d', area)
        .attr('fill', color)
        .attr('opacity', isTracking || isHovered ? 0.12 : 0.04);

      // Path
      const path = svg.append('path')
        .datum(data)
        .attr('d', line)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', isTracking ? 2.5 : isHovered ? 2 : 1.2)
        .attr('stroke-opacity', isTracking ? 1 : isHovered ? 0.9 : 0.5)
        .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
        .attr('stroke-dashoffset', totalLength)
        .style('filter', isTracking ? `drop-shadow(0 0 6px ${color})` : 'none')
        .style('animation', isTracking ? 'path-glow 2s ease-in-out infinite' : 'none');

      path.transition()
        .duration(1200)
        .ease(d3.easeQuadOut)
        .attr('stroke-dashoffset', 0);

      // End dot
      const lastPt = data[data.length - 1];
      svg.append('circle')
        .attr('cx', xScale(lastPt.x))
        .attr('cy', yScale(lastPt.y))
        .attr('r', isTracking ? 4 : 2.5)
        .attr('fill', color)
        .attr('opacity', isTracking ? 1 : 0.7)
        .style('filter', isTracking ? `drop-shadow(0 0 6px ${color})` : 'none');

      // Label at end
      svg.append('text')
        .attr('x', xScale(lastPt.x) - 2)
        .attr('y', yScale(lastPt.y) - 8)
        .text(`${key}`)
        .attr('fill', color)
        .attr('font-size', 9)
        .attr('font-family', 'var(--font-hud)')
        .attr('font-weight', 700)
        .attr('letter-spacing', 2)
        .attr('opacity', isTracking ? 1 : 0.6);
    });
  }, [tick, hoveredFuture, trackingFuture]);

  return (
    <div style={{ padding: '10px', height: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, letterSpacing: 3, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          Digital Twin — Future Paths
        </div>
        {trackingFuture && (
          <motion.div
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            style={{ fontFamily: 'var(--font-hud)', fontSize: 9, letterSpacing: 2, color: FUTURE_COLORS[trackingFuture], textTransform: 'uppercase' }}
          >
            ◉ TRACKING FUTURE {trackingFuture}
          </motion.div>
        )}
      </div>

      {/* D3 Chart */}
      <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
        <svg ref={svgRef} style={{ width: '100%', overflow: 'visible' }} />
      </div>

      {/* Future cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {['A', 'B', 'C'].map(key => {
          const f = MOCK_FUTURES[key];
          const isTracking = trackingFuture === key;
          const color = FUTURE_COLORS[key];
          return (
            <motion.div
              key={key}
              onHoverStart={() => setHoveredFuture(key)}
              onHoverEnd={() => setHoveredFuture(null)}
              whileHover={{ scale: 1.03 }}
              style={{
                background: isTracking ? `${color}12` : 'rgba(0,0,0,0.3)',
                border: `1px solid ${isTracking ? color : 'rgba(0,212,255,0.1)'}`,
                borderRadius: 6,
                padding: '6px 8px',
                cursor: 'pointer',
                transition: 'all 0.3s',
                boxShadow: isTracking ? `0 0 12px ${color}33` : 'none',
              }}
            >
              <div style={{ fontFamily: 'var(--font-hud)', fontSize: 10, fontWeight: 700, letterSpacing: 2, color, marginBottom: 2 }}>
                {key}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--text-muted)', marginBottom: 3 }}>
                {f.label}
              </div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 9, color: 'var(--text-secondary)' }}>COV {f.coverage}%</span>
                <span style={{
                  fontSize: 8, padding: '1px 4px', borderRadius: 2, fontWeight: 700,
                  background: f.risk === 'LOW' ? 'rgba(0,255,136,0.15)' : f.risk === 'MEDIUM' ? 'rgba(255,170,0,0.15)' : 'rgba(255,51,32,0.15)',
                  color: f.risk === 'LOW' ? 'var(--atlas-green)' : f.risk === 'MEDIUM' ? 'var(--aegis-amber)' : 'var(--red-alert)',
                }}>
                  {f.risk}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

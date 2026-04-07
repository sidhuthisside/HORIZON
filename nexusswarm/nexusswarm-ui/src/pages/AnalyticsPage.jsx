import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import * as d3 from 'd3';
import { useEventStore } from '../store/eventStore';
import { useWorldStore } from '../store/worldStore';
import { staggerContainer, panelReveal } from '../animations/transitions';

const GRID = 80;
const DRONE_COLORS = { phantom: '#00d4ff', aegis: '#ffaa00', hermes: '#9988ff', atlas: '#00ff88' };

function LineChart({ data, color, label, yLabel = '%', height = 120 }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || data.length < 2) return;
    const svg = d3.select(svgRef.current);
    const W = svgRef.current.clientWidth || 300;
    const H = height;
    const margin = { top: 10, right: 16, bottom: 24, left: 32 };
    const w = W - margin.left - margin.right;
    const h = H - margin.top - margin.bottom;

    svg.selectAll('*').remove();
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLinear().domain(d3.extent(data, d => d.tick)).range([0, w]);
    const yScale = d3.scaleLinear().domain([0, d3.max(data, d => d.value) * 1.1 || 100]).range([h, 0]);

    // Grid lines
    g.append('g').attr('class', 'chart-grid')
      .call(d3.axisLeft(yScale).ticks(4).tickSize(-w).tickFormat(''))
      .selectAll('line').attr('stroke', 'rgba(26,37,53,0.4)').attr('stroke-dasharray', '4');
    g.select('.chart-grid .domain').remove();

    // Axes
    g.append('g').attr('transform', `translate(0,${h})`)
      .call(d3.axisBottom(xScale).ticks(5).tickFormat(d => `T${d}`))
      .selectAll('text').attr('fill', 'var(--text-muted)').attr('font-size', 8).attr('font-family', 'var(--font-mono)');
    g.append('g')
      .call(d3.axisLeft(yScale).ticks(4).tickFormat(d => `${d}${yLabel}`))
      .selectAll('text').attr('fill', 'var(--text-muted)').attr('font-size', 8).attr('font-family', 'var(--font-mono)');
    g.selectAll('.domain').attr('stroke', 'rgba(26,37,53,0.5)');
    g.selectAll('.tick line').attr('stroke', 'rgba(26,37,53,0.5)');

    // Area fill
    const area = d3.area().x(d => xScale(d.tick)).y0(h).y1(d => yScale(d.value)).curve(d3.curveCatmullRom);
    g.append('path').datum(data).attr('d', area).attr('fill', color).attr('opacity', 0.08);

    // Line
    const line = d3.line().x(d => xScale(d.tick)).y(d => yScale(d.value)).curve(d3.curveCatmullRom);
    const totalLen = 2000;
    g.append('path').datum(data).attr('d', line).attr('fill', 'none')
      .attr('stroke', color).attr('stroke-width', 1.8)
      .attr('stroke-dasharray', `${totalLen} ${totalLen}`)
      .attr('stroke-dashoffset', totalLen)
      .style('filter', `drop-shadow(0 0 4px ${color})`)
      .transition().duration(1000).ease(d3.easeQuadOut).attr('stroke-dashoffset', 0);

    // Last dot
    if (data.length > 0) {
      const last = data[data.length - 1];
      g.append('circle').attr('cx', xScale(last.tick)).attr('cy', yScale(last.value))
        .attr('r', 3).attr('fill', color).style('filter', `drop-shadow(0 0 4px ${color})`);
    }

    // Label
    g.append('text').attr('x', 0).attr('y', -4)
      .text(label).attr('fill', color).attr('font-size', 9)
      .attr('font-family', 'var(--font-hud)').attr('letter-spacing', 2).attr('opacity', 0.8);

  }, [data, color, label, height]);

  return <svg ref={svgRef} style={{ width: '100%', height }} />;
}

function HeatmapPanel() {
  const canvasRef = useRef(null);
  const heatmap = useEventStore(s => s.heatmap);
  const heatmapPeak = useEventStore(s => s.heatmapPeak);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = GRID, H = GRID;
    const imgData = ctx.createImageData(W, H);

    for (let i = 0; i < GRID * GRID; i++) {
      const v = heatmap[i] / Math.max(heatmapPeak, 1);
      const r = Math.floor(v * 255);
      const g = Math.floor(v * 80);
      const b = Math.floor((1 - v) * 60);
      imgData.data[i * 4]     = r;
      imgData.data[i * 4 + 1] = g;
      imgData.data[i * 4 + 2] = b;
      imgData.data[i * 4 + 3] = Math.floor(v * 200 + 30);
    }
    ctx.putImageData(imgData, 0, 0);
  }, [heatmap, heatmapPeak]);

  return (
    <canvas
      ref={canvasRef}
      width={GRID}
      height={GRID}
      style={{ imageRendering: 'pixelated', width: '100%', height: '100%', display: 'block' }}
    />
  );
}

export default function AnalyticsPage() {
  const coverageSeries = useEventStore(s => s.coverageSeries);
  const threatSeries = useEventStore(s => s.threatSeries);
  const batterySeries = useEventStore(s => s.batterySeries);
  const eventTimeline = useEventStore(s => s.eventTimeline);

  const coverageData = coverageSeries.map(d => ({ tick: d.tick, value: d.coverage }));
  const threatData = threatSeries.map(d => ({ tick: d.tick, value: d.threatLevel * 33 }));

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      style={{ flex: 1, overflow: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      {/* Header */}
      <div style={{ fontFamily: 'var(--font-hud)', fontSize: 12, letterSpacing: 4, color: 'var(--phantom-cyan)', textTransform: 'uppercase', padding: '4px 0' }}>
        Mission Analytics
      </div>

      {/* Top row: 3 charts */}
      <div className="analytics-grid" style={{ gridTemplateRows: '1fr', height: 200, flex: 'none' }}>
        <motion.div variants={panelReveal} className="analytics-panel">
          <div className="analytics-panel-header">
            <span style={{ color: 'var(--phantom-cyan)' }}>◈</span> Coverage Over Time
          </div>
          <div style={{ flex: 1, padding: '8px 4px 4px' }}>
            <LineChart data={coverageData} color="#00d4ff" label="" />
          </div>
        </motion.div>

        <motion.div variants={panelReveal} className="analytics-panel">
          <div className="analytics-panel-header">
            <span style={{ color: 'var(--red-alert)' }}>⚠</span> Threat Level
          </div>
          <div style={{ flex: 1, padding: '8px 4px 4px' }}>
            <LineChart data={threatData} color="#ff3320" label="" yLabel="" />
          </div>
        </motion.div>

        <motion.div variants={panelReveal} className="analytics-panel">
          <div className="analytics-panel-header">
            <span style={{ color: 'var(--atlas-green)' }}>⬟</span> Drone Battery
          </div>
          <div style={{ flex: 1, padding: '8px 4px 4px' }}>
            {Object.keys(DRONE_COLORS).map(id => {
              const data = batterySeries.map(d => ({ tick: d.tick, value: d[id] ?? 100 }));
              return data.length > 1 ? (
                <LineChart key={id} data={data} color={DRONE_COLORS[id]} label={id.toUpperCase()} height={30} />
              ) : null;
            })}
          </div>
        </motion.div>
      </div>

      {/* Bottom row: heatmap + event log */}
      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 12, flex: 1, minHeight: 200 }}>
        <motion.div variants={panelReveal} className="analytics-panel">
          <div className="analytics-panel-header">
            <span style={{ color: 'var(--red-alert)' }}>◉</span> Event Heatmap
          </div>
          <div style={{ flex: 1, overflow: 'hidden', padding: 8 }}>
            <HeatmapPanel />
          </div>
        </motion.div>

        <motion.div variants={panelReveal} className="analytics-panel">
          <div className="analytics-panel-header">
            <span style={{ color: 'var(--hermes-purple)' }}>◈</span> Event Timeline ({eventTimeline.length})
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 10 }} className="scroll-hidden">
            {[...eventTimeline].reverse().slice(0, 50).map((ev, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.01 }}
                style={{ display: 'flex', gap: 10, padding: '5px 0', borderBottom: '1px solid rgba(26,37,53,0.4)', alignItems: 'baseline' }}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', flexShrink: 0 }}>T{ev.tick ?? '?'}</span>
                <span style={{ fontFamily: 'var(--font-hud)', fontSize: 9, color: 'var(--aegis-amber)', letterSpacing: 1, flexShrink: 0 }}>{ev.type?.toUpperCase()}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {ev.description || ev.message || JSON.stringify(ev).slice(0, 60)}
                </span>
              </motion.div>
            ))}
            {eventTimeline.length === 0 && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', marginTop: 40 }}>
                No events recorded yet.<br/>Start the simulation to see data.
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

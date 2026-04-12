import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { useWorldStore } from '../../store/worldStore';

const DRONE_COLORS = {
  phantom: '#00d4ff',
  aegis:   '#ffaa00',
  hermes:  '#9988ff',
  atlas:   '#00ff88',
};

const DRONE_IDS = ['phantom', 'aegis', 'hermes', 'atlas'];

export default function RelationshipGraph() {
  const svgRef = useRef(null);
  const simRef = useRef(null);
  const drones = useWorldStore(s => s.drones);
  const missionLog = useWorldStore(s => s.missionLog);

  // Build nodes & links from recent comms
  const { nodes, links } = useMemo(() => {
    const nodes = DRONE_IDS
      .filter(id => drones[id])
      .map(id => ({
        id,
        name: drones[id]?.name || id,
        alive: drones[id]?.alive !== false,
        state: drones[id]?.emotional_state || 'SEARCHING',
        battery: drones[id]?.battery ?? 100,
      }));

    // Build edges from recent log entries mentioning 2 drones
    const linkMap = {};
    const recent = missionLog.slice(-50);
    recent.forEach(entry => {
      const msg = (entry.message || '').toLowerCase();
      const found = DRONE_IDS.filter(id => msg.includes(id));
      if (found.length >= 2) {
        const key = [found[0], found[1]].sort().join('-');
        linkMap[key] = (linkMap[key] || 0) + 1;
      }
    });

    const links = Object.entries(linkMap).map(([key, count]) => {
      const [source, target] = key.split('-');
      return { source, target, strength: Math.min(count / 5, 1) };
    });

    return { nodes, links };
  }, [drones, missionLog]);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    const W = 200, H = 130;

    svg.selectAll('*').remove();

    const g = svg.append('g');

    // Force sim
    simRef.current = d3.forceSimulation(nodes.map(n => ({ ...n })))
      .force('link', d3.forceLink(links.map(l => ({ ...l }))).id(d => d.id).distance(55))
      .force('charge', d3.forceManyBody().strength(-60))
      .force('center', d3.forceCenter(W / 2, H / 2))
      .force('collision', d3.forceCollide(20));

    // Links
    const link = g.selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', 'rgba(0,212,255,0.25)')
      .attr('stroke-width', d => 0.5 + d.strength * 2)
      .style('animation', 'comm-beam 2s ease-in-out infinite');

    // Nodes
    const node = g.selectAll('g.node')
      .data(nodes.map(n => ({ ...n })))
      .join('g')
      .attr('class', 'node');

    node.append('circle')
      .attr('r', 8)
      .attr('fill', d => DRONE_COLORS[d.id] + '22')
      .attr('stroke', d => DRONE_COLORS[d.id])
      .attr('stroke-width', 1.5)
      .style('filter', d => `drop-shadow(0 0 4px ${DRONE_COLORS[d.id]})`);

    node.append('text')
      .text(d => d.name.slice(0, 2))
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('fill', d => DRONE_COLORS[d.id])
      .style('font-family', 'var(--font-hud)')
      .style('font-size', '7px')
      .style('font-weight', '700')
      .style('letter-spacing', '1px');

    simRef.current.on('tick', () => {
      node.attr('transform', d => `translate(${Math.max(12, Math.min(W - 12, d.x))},${Math.max(12, Math.min(H - 12, d.y))})`);
      link
        .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
    });

    return () => {
      if (simRef.current) simRef.current.stop();
    };
  }, [nodes.length, links.length]);

  return (
    <div style={{
      background: 'rgba(5,8,16,0.82)',
      border: '1px solid rgba(0,212,255,0.15)',
      borderRadius: 8,
      overflow: 'hidden',
      pointerEvents: 'none',
      backdropFilter: 'blur(8px)',
    }}>
      <div style={{ padding: '4px 8px', borderBottom: '1px solid rgba(0,212,255,0.06)',
                    fontFamily: 'var(--font-hud)', fontSize: 8, letterSpacing: 2,
                    color: 'rgba(0,212,255,0.5)', textTransform: 'uppercase' }}>
        Swarm Network
      </div>
      <svg ref={svgRef} width="160" height="100" />
    </div>
  );
}

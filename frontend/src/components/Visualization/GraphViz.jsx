import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const NODE_R = 18

function GraphViz({ graph, highlightNodes }) {
  const svgRef = useRef(null)

  useEffect(() => {
    if (!graph || !svgRef.current) return

    const { nodes, links } = graph
    if (!nodes.length) return

    const W  = 340
    const H  = 260
    const cx = W / 2
    const cy = H / 2
    const r  = Math.min(cx, cy) - NODE_R - 20

    // Circular layout for up to ~12 nodes; force sim for larger graphs
    const pos = {}
    nodes.forEach((n, i) => {
      const angle = (2 * Math.PI * i / nodes.length) - Math.PI / 2
      pos[n.id] = { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
    })

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)
    svg.selectAll('*').remove()

    // Arrow marker
    svg.append('defs').append('marker')
      .attr('id', 'graph-arrow')
      .attr('markerWidth', 8).attr('markerHeight', 8)
      .attr('refX', NODE_R + 6).attr('refY', 3)
      .attr('orient', 'auto')
      .append('path').attr('d', 'M0,0 L0,6 L8,3 z').attr('fill', '#484f58')

    // Edges
    svg.selectAll('.edge')
      .data(links).join('line').attr('class', 'edge')
      .attr('x1', d => pos[d.source]?.x ?? cx)
      .attr('y1', d => pos[d.source]?.y ?? cy)
      .attr('x2', d => pos[d.target]?.x ?? cx)
      .attr('y2', d => pos[d.target]?.y ?? cy)
      .attr('stroke', '#30363d').attr('stroke-width', 1.5)
      .attr('marker-end', 'url(#graph-arrow)')

    // Nodes
    const nodeG = svg.selectAll('.gnode')
      .data(nodes).join('g').attr('class', 'gnode')
      .attr('transform', d => {
        const p = pos[d.id] ?? { x: cx, y: cy }
        return `translate(${p.x},${p.y})`
      })

    const isHl = d => highlightNodes && highlightNodes.includes(d.id)

    nodeG.append('circle').attr('r', NODE_R)
      .attr('fill',   d => isHl(d) ? '#3fb950' : '#1f3a5f')
      .attr('stroke', d => isHl(d) ? '#3fb950' : '#58a6ff')
      .attr('stroke-width', 1.5)

    nodeG.append('text')
      .text(d => d.id)
      .attr('text-anchor', 'middle').attr('dy', '0.35em')
      .attr('fill', '#e6edf3')
      .style('font-size', '12px').style('font-weight', '600')
      .style('font-family', "'Fira Code', Consolas, monospace")

  }, [graph, highlightNodes])

  return (
    <div className="viz-component">
      {!graph || !graph.nodes.length
        ? <span className="viz-empty-msg">empty graph</span>
        : <svg ref={svgRef} />
      }
    </div>
  )
}

export default GraphViz

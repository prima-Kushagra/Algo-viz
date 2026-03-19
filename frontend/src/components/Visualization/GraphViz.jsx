import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const NODE_R = 18
const DUR    = 300

function GraphViz({ graph, highlightNodes, activeNode, traversalOrder }) {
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

    // Circular layout
    const pos = {}
    nodes.forEach((n, i) => {
      const angle = (2 * Math.PI * i / nodes.length) - Math.PI / 2
      pos[n.id] = { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
    })

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)

    // Arrow marker — create once
    if (svg.select('defs #graph-arrow').empty()) {
      svg.append('defs').append('marker')
        .attr('id', 'graph-arrow')
        .attr('markerWidth', 8).attr('markerHeight', 8)
        .attr('refX', NODE_R + 6).attr('refY', 3)
        .attr('orient', 'auto')
        .append('path').attr('d', 'M0,0 L0,6 L8,3 z').attr('fill', '#484f58')
    }

    const hlSet = new Set(highlightNodes || [])
    const orderMap = {}
    if (traversalOrder) {
      traversalOrder.forEach((id, i) => { orderMap[String(id)] = i + 1 })
    }
    const activeStr = activeNode != null ? String(activeNode) : null

    // ── edges (enter/update/exit) ────────────────────────────────── //
    const edgeJoin = svg.selectAll('line.edge')
      .data(links, d => d.source + '-' + d.target)

    edgeJoin.enter().append('line').attr('class', 'edge')
      .attr('marker-end', 'url(#graph-arrow)')
      .attr('opacity', 0)
      .merge(edgeJoin)
      .transition().duration(DUR).ease(d3.easeCubicInOut)
      .attr('x1', d => pos[d.source]?.x ?? cx)
      .attr('y1', d => pos[d.source]?.y ?? cy)
      .attr('x2', d => pos[d.target]?.x ?? cx)
      .attr('y2', d => pos[d.target]?.y ?? cy)
      .attr('stroke', d => {
        if (hlSet.has(d.source) && hlSet.has(d.target)) return '#3fb950'
        return '#30363d'
      })
      .attr('stroke-width', d => {
        if (hlSet.has(d.source) && hlSet.has(d.target)) return 2
        return 1.5
      })
      .attr('opacity', 1)

    edgeJoin.exit().transition().duration(DUR / 2).attr('opacity', 0).remove()

    // ── nodes (enter/update/exit) ────────────────────────────────── //
    const nodeJoin = svg.selectAll('g.gnode')
      .data(nodes, d => d.id)

    const nodeEnter = nodeJoin.enter().append('g').attr('class', 'gnode')
      .attr('transform', d => {
        const p = pos[d.id] ?? { x: cx, y: cy }
        return `translate(${p.x},${p.y})`
      })
      .style('opacity', 0)
    nodeEnter.append('circle').attr('r', NODE_R)
    nodeEnter.append('text')
      .attr('text-anchor', 'middle').attr('dy', '0.35em')
      .attr('fill', '#e6edf3')
      .style('font-size', '12px').style('font-weight', '600')
      .style('font-family', "'Fira Code', Consolas, monospace")

    const nodeAll = nodeEnter.merge(nodeJoin)

    nodeAll.transition().duration(DUR).ease(d3.easeCubicInOut)
      .attr('transform', d => {
        const p = pos[d.id] ?? { x: cx, y: cy }
        return `translate(${p.x},${p.y})`
      })
      .style('opacity', 1)

    nodeAll.select('circle')
      .transition().duration(DUR).ease(d3.easeCubicInOut)
      .attr('fill', d => {
        if (activeStr && String(d.id) === activeStr) return '#3d2e00'
        if (hlSet.has(d.id)) return '#238636'
        return '#1f3a5f'
      })
      .attr('stroke', d => {
        if (activeStr && String(d.id) === activeStr) return '#e3b341'
        if (hlSet.has(d.id)) return '#3fb950'
        return '#58a6ff'
      })
      .attr('stroke-width', d => (activeStr && String(d.id) === activeStr) ? 2.5 : 1.5)

    nodeAll.select('text').text(d => d.id)

    nodeJoin.exit().transition().duration(DUR / 2)
      .style('opacity', 0).remove()

    // ── traversal order numbers ──────────────────────────────────── //
    const orderData = traversalOrder && traversalOrder.length > 0
      ? nodes.filter(d => orderMap[String(d.id)] != null) : []
    const orderJoin = svg.selectAll('text.order-lbl')
      .data(orderData, d => d.id)

    orderJoin.enter().append('text').attr('class', 'order-lbl')
      .attr('text-anchor', 'middle')
      .attr('fill', '#e3b341')
      .style('font-size', '10px').style('font-weight', '700')
      .style('font-family', "'Fira Code', Consolas, monospace")
      .attr('opacity', 0)
      .merge(orderJoin)
      .transition().duration(DUR).ease(d3.easeCubicInOut)
      .attr('x', d => (pos[d.id]?.x ?? cx))
      .attr('y', d => (pos[d.id]?.y ?? cy) - NODE_R - 6)
      .text(d => orderMap[String(d.id)])
      .attr('opacity', 1)

    orderJoin.exit().transition().duration(DUR / 2).attr('opacity', 0).remove()

  }, [graph, highlightNodes, activeNode, traversalOrder])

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

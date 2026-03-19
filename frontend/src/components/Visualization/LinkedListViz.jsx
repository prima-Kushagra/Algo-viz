import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const NODE_W  = 60
const NODE_H  = 36
const ARROW_W = 28
const TOP     = 20
const LEFT    = 16
const DUR     = 300

function LinkedListViz({ items, highlight }) {
  const svgRef = useRef(null)

  useEffect(() => {
    if (!svgRef.current) return

    const n = items.length
    const W = Math.max(n * (NODE_W + ARROW_W) + LEFT * 2, 180)
    const H = TOP + NODE_H + 36

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)

    // Arrow marker — create once
    if (svg.select('defs #ll-arrow').empty()) {
      svg.append('defs').append('marker')
        .attr('id', 'll-arrow')
        .attr('markerWidth', 8).attr('markerHeight', 8)
        .attr('refX', 6).attr('refY', 3)
        .attr('orient', 'auto')
        .append('path').attr('d', 'M0,0 L0,6 L8,3 z').attr('fill', '#484f58')
    }

    const xPos = i => LEFT + i * (NODE_W + ARROW_W)
    const isHl = i => highlight && highlight.indices && highlight.indices.includes(i)

    // ── node groups (enter/update/exit) ──────────────────────────── //
    const joined = svg.selectAll('g.ll-node')
      .data(items.map((v, i) => ({ v, i })), d => d.i)

    const enter = joined.enter().append('g').attr('class', 'll-node')
      .attr('transform', `translate(${W + NODE_W}, ${TOP})`)
      .style('opacity', 0)

    // Node box
    enter.append('rect').attr('class', 'node-box')
      .attr('width', NODE_W).attr('height', NODE_H).attr('rx', 5)
    // Next pointer cell
    enter.append('rect').attr('class', 'ptr-cell')
      .attr('x', NODE_W * 0.72).attr('y', 4)
      .attr('width', NODE_W * 0.22).attr('height', NODE_H - 8)
      .attr('rx', 3).attr('fill', '#30363d')
    // Value text
    enter.append('text').attr('class', 'val')
      .attr('x', NODE_W * 0.42).attr('y', NODE_H / 2 + 5)
      .attr('text-anchor', 'middle').attr('fill', '#e6edf3')
      .style('font-size', '12px')
      .style('font-family', "'Fira Code', Consolas, monospace")
    // Index label
    enter.append('text').attr('class', 'idx')
      .attr('x', NODE_W / 2).attr('y', NODE_H + 16)
      .attr('text-anchor', 'middle').attr('fill', '#484f58')
      .style('font-size', '10px')
      .style('font-family', "'Fira Code', Consolas, monospace")

    const all = enter.merge(joined)

    // Animate position
    all.transition().duration(DUR).ease(d3.easeCubicInOut)
      .attr('transform', d => `translate(${xPos(d.i)}, ${TOP})`)
      .style('opacity', 1)

    // Node box color
    all.select('.node-box')
      .transition().duration(DUR).ease(d3.easeCubicInOut)
      .attr('fill', d => isHl(d.i) ? '#1f3a5f' : '#21262d')
      .attr('stroke', d => isHl(d.i) ? '#58a6ff' : '#30363d')
      .attr('stroke-width', 1.5)

    // Value text
    all.select('.val').text(d => {
      const s = JSON.stringify(d.v)
      return s.length > 5 ? s.slice(0, 4) + '…' : s
    })

    // Index label
    all.select('.idx').text(d => `[${d.i}]`)

    // Exit — slide left
    joined.exit().transition().duration(DUR).ease(d3.easeCubicInOut)
      .attr('transform', `translate(${-NODE_W}, ${TOP})`)
      .style('opacity', 0).remove()

    // ── arrows between nodes ─────────────────────────────────────── //
    const arrowData = items.slice(0, -1).map((_, i) => ({ i }))
    const arrowJoin = svg.selectAll('line.ll-arrow')
      .data(arrowData, d => d.i)

    arrowJoin.enter().append('line').attr('class', 'll-arrow')
      .attr('stroke', '#484f58').attr('stroke-width', 1.5)
      .attr('marker-end', 'url(#ll-arrow)')
      .attr('opacity', 0)
      .merge(arrowJoin)
      .transition().duration(DUR).ease(d3.easeCubicInOut)
      .attr('x1', d => xPos(d.i) + NODE_W)
      .attr('y1', TOP + NODE_H / 2)
      .attr('x2', d => xPos(d.i) + NODE_W + ARROW_W - 2)
      .attr('y2', TOP + NODE_H / 2)
      .attr('opacity', 1)

    arrowJoin.exit().transition().duration(DUR / 2).attr('opacity', 0).remove()

    // ── null terminator ──────────────────────────────────────────── //
    const nullData = n > 0 ? [{ i: n - 1 }] : []
    const nullJoin = svg.selectAll('text.ll-null').data(nullData, () => 'null')
    nullJoin.enter().append('text').attr('class', 'll-null')
      .attr('fill', '#484f58').style('font-size', '11px')
      .style('font-family', "'Fira Code', Consolas, monospace")
      .attr('opacity', 0)
      .merge(nullJoin)
      .transition().duration(DUR).ease(d3.easeCubicInOut)
      .attr('x', d => xPos(d.i) + NODE_W + 6)
      .attr('y', TOP + NODE_H / 2 + 4)
      .text('null')
      .attr('opacity', 1)
    nullJoin.exit().transition().duration(DUR / 2).attr('opacity', 0).remove()

  }, [items, highlight])

  return (
    <div className="viz-component">
      {items.length === 0
        ? <span className="viz-empty-msg">empty list</span>
        : <svg ref={svgRef} />
      }
    </div>
  )
}

export default LinkedListViz

import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const BOX_W = 54
const BOX_H = 54
const PAD   = 8
const TOP   = 24

const fillColor = (i, highlight) => {
  if (!highlight) return '#21262d'
  const { type, indices } = highlight
  const last = indices.includes(-1)
  if (last && i === 'LAST') return '#3fb950'
  if (indices.includes(i)) {
    if (type === 'swap')    return '#d2a8ff'
    if (type === 'push' || type === 'enqueue') return '#3fb950'
  }
  return '#21262d'
}

function ArrayViz({ items, highlight, activeIndex }) {
  const svgRef  = useRef(null)
  const prevRef = useRef([])

  useEffect(() => {
    if (!svgRef.current) return

    const n     = items.length
    const W     = Math.max(n * (BOX_W + PAD) + PAD * 2, 240)
    const H     = TOP + BOX_H + 32
    const svg   = d3.select(svgRef.current).attr('width', W).attr('height', H)

    // key by index so D3 moves boxes to new positions on swap
    const joined = svg.selectAll('g.box')
      .data(items.map((v, i) => ({ v, i })), d => d.i)

    const enter = joined.enter().append('g').attr('class', 'box')
      .attr('transform', d => `translate(${PAD + d.i * (BOX_W + PAD)}, ${TOP})`)
      .style('opacity', 0)

    enter.append('rect').attr('width', BOX_W).attr('height', BOX_H).attr('rx', 6)
    enter.append('text').attr('class', 'val')
      .attr('x', BOX_W / 2).attr('y', BOX_H / 2 + 5).attr('text-anchor', 'middle')
    enter.append('text').attr('class', 'idx')
      .attr('x', BOX_W / 2).attr('y', BOX_H + 18).attr('text-anchor', 'middle')

    const all = enter.merge(joined)

    all.transition().duration(350)
      .attr('transform', d => `translate(${PAD + d.i * (BOX_W + PAD)}, ${TOP})`)
      .style('opacity', 1)

    all.select('rect')
      .transition().duration(350)
      .attr('fill',   d => {
        if (activeIndex != null && d.i === activeIndex) return '#3d2e00'
        if (!highlight) return '#21262d'
        const { type, indices } = highlight
        if (indices.includes(-1) && d.i === items.length - 1) return '#3fb950'
        if (indices.includes(d.i)) return type === 'swap' ? '#d2a8ff' : '#3fb950'
        return '#21262d'
      })
      .attr('stroke', d => {
        if (activeIndex != null && d.i === activeIndex) return '#e3b341'
        if (!highlight) return '#30363d'
        if (highlight.indices.includes(d.i)) return highlight.type === 'swap' ? '#d2a8ff' : '#3fb950'
        return '#30363d'
      })
      .attr('stroke-width', 1.5)

    all.select('.val')
      .text(d => {
        const s = JSON.stringify(d.v)
        return s.length > 6 ? s.slice(0, 5) + '…' : s
      })
      .attr('fill', '#e6edf3')
      .style('font-size', '13px')
      .style('font-family', "'Fira Code', Consolas, monospace")

    all.select('.idx')
      .text(d => d.i)
      .attr('fill', '#484f58')
      .style('font-size', '11px')
      .style('font-family', "'Fira Code', Consolas, monospace")

    joined.exit().transition().duration(250).style('opacity', 0).remove()

    prevRef.current = items
  }, [items, highlight, activeIndex])

  return (
    <div className="viz-component">
      {items.length === 0
        ? <span className="viz-empty-msg">empty</span>
        : <svg ref={svgRef} />
      }
    </div>
  )
}

export default ArrayViz

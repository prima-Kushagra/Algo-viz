import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const BOX_W = 140
const BOX_H = 40
const PAD   = 6
const LEFT  = 20

function StackViz({ items, highlight }) {
  const svgRef = useRef(null)

  useEffect(() => {
    if (!svgRef.current) return

    const n   = items.length
    const H   = Math.max(n * (BOX_H + PAD) + 60, 120)
    const W   = BOX_W + 100

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)

    // y position: item[0] is bottom, item[n-1] is top
    const yPos = i => H - 44 - (i + 1) * (BOX_H + PAD)

    const joined = svg.selectAll('g.box')
      .data(items.map((v, i) => ({ v, i })), d => d.i)

    const enter = joined.enter().append('g').attr('class', 'box')
      .attr('transform', `translate(${LEFT}, ${-BOX_H})`)
      .style('opacity', 0)

    enter.append('rect').attr('width', BOX_W).attr('height', BOX_H).attr('rx', 5)
    enter.append('text').attr('class', 'val')
      .attr('x', BOX_W / 2).attr('y', BOX_H / 2 + 5).attr('text-anchor', 'middle')

    const all = enter.merge(joined)

    all.transition().duration(350).ease(d3.easeCubicInOut)
      .attr('transform', d => `translate(${LEFT}, ${yPos(d.i)})`)
      .style('opacity', 1)

    const isTop = d => d.i === items.length - 1

    all.select('rect').transition().duration(350).ease(d3.easeCubicInOut)
      .attr('fill',   d => isTop(d) ? (highlight?.type === 'push' ? '#3fb950' : '#1f3a5f') : '#21262d')
      .attr('stroke', d => isTop(d) ? '#58a6ff' : '#30363d')
      .attr('stroke-width', 1.5)

    all.select('.val')
      .text(d => {
        const s = JSON.stringify(d.v)
        return s.length > 14 ? s.slice(0, 13) + '…' : s
      })
      .attr('fill', '#e6edf3')
      .style('font-size', '13px')
      .style('font-family', "'Fira Code', Consolas, monospace")

    joined.exit().transition().duration(250).ease(d3.easeCubicInOut)
      .attr('transform', `translate(${LEFT}, ${-BOX_H})`)
      .style('opacity', 0).remove()

    // TOP label
    svg.selectAll('text.top-lbl').data(n > 0 ? [1] : []).join(
      enter => enter.append('text').attr('class', 'top-lbl'),
    ).transition().duration(350)
      .attr('x', LEFT + BOX_W + 8)
      .attr('y', yPos(n - 1) + BOX_H / 2 + 5)
      .text('← TOP')
      .attr('fill', '#58a6ff')
      .style('font-size', '11px')
      .style('font-family', "'Fira Code', Consolas, monospace")

    // base line
    svg.selectAll('line.base').data([1]).join(
      enter => enter.append('line').attr('class', 'base')
        .attr('stroke', '#30363d').attr('stroke-width', 2)
    )
      .attr('x1', LEFT).attr('x2', LEFT + BOX_W)
      .attr('y1', H - 44).attr('y2', H - 44)

  }, [items, highlight])

  return (
    <div className="viz-component">
      {items.length === 0
        ? <span className="viz-empty-msg">empty stack</span>
        : <svg ref={svgRef} />
      }
    </div>
  )
}

export default StackViz

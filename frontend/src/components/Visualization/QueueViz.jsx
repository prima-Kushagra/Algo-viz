import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const BOX_W = 56
const BOX_H = 50
const PAD   = 8
const TOP   = 36

function QueueViz({ items, highlight }) {
  const svgRef = useRef(null)

  useEffect(() => {
    if (!svgRef.current) return

    const n = items.length
    const W = Math.max(n * (BOX_W + PAD) + PAD * 2, 240)
    const H = TOP + BOX_H + 40

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)

    // items[0] is FRONT (dequeue side), items[n-1] is BACK (enqueue side)
    const joined = svg.selectAll('g.box')
      .data(items.map((v, i) => ({ v, i })), d => d.i)

    const xPos = i => PAD + i * (BOX_W + PAD)

    const enter = joined.enter().append('g').attr('class', 'box')
      .attr('transform', `translate(${W + BOX_W}, ${TOP})`)
      .style('opacity', 0)

    enter.append('rect').attr('width', BOX_W).attr('height', BOX_H).attr('rx', 5)
    enter.append('text').attr('class', 'val')
      .attr('x', BOX_W / 2).attr('y', BOX_H / 2 + 5).attr('text-anchor', 'middle')

    const all = enter.merge(joined)

    all.transition().duration(350).ease(d3.easeCubicInOut)
      .attr('transform', d => `translate(${xPos(d.i)}, ${TOP})`)
      .style('opacity', 1)

    all.select('rect').transition().duration(350).ease(d3.easeCubicInOut)
      .attr('fill', d => {
        if (!highlight) return '#21262d'
        if (d.i === 0 && highlight.type === 'enqueue')   return '#58a6ff'
        if (d.i === 0 && highlight.type === 'dequeue')   return '#f85149'
        if (d.i === items.length - 1 && highlight.type === 'enqueue') return '#3fb950'
        return '#21262d'
      })
      .attr('stroke', d => {
        if (d.i === 0)               return '#ffa657'    // front
        if (d.i === items.length - 1) return '#3fb950'    // back
        return '#30363d'
      })
      .attr('stroke-width', 1.5)

    all.select('.val')
      .text(d => {
        const s = JSON.stringify(d.v)
        return s.length > 5 ? s.slice(0, 4) + '…' : s
      })
      .attr('fill', '#e6edf3')
      .style('font-size', '13px')
      .style('font-family', "'Fira Code', Consolas, monospace")

    joined.exit().transition().duration(250).ease(d3.easeCubicInOut)
      .attr('transform', `translate(${-BOX_W}, ${TOP})`)
      .style('opacity', 0).remove()

    // FRONT / BACK labels
    if (n > 0) {
      svg.selectAll('text.lbl-front').data([1]).join(
        e => e.append('text').attr('class', 'lbl-front')
      )
        .attr('x', xPos(0) + BOX_W / 2).attr('y', TOP - 8)
        .attr('text-anchor', 'middle').text('FRONT')
        .attr('fill', '#ffa657').style('font-size', '10px')
        .style('font-family', "'Fira Code', Consolas, monospace")

      svg.selectAll('text.lbl-back').data([1]).join(
        e => e.append('text').attr('class', 'lbl-back')
      ).transition().duration(350).ease(d3.easeCubicInOut)
        .attr('x', xPos(n - 1) + BOX_W / 2).attr('y', TOP - 8)
        .attr('text-anchor', 'middle').text('BACK')
        .attr('fill', '#3fb950').style('font-size', '10px')
        .style('font-family', "'Fira Code', Consolas, monospace")
    }

    // direction arrow
    if (n > 1) {
      svg.selectAll('text.arrow').data([1]).join(
        e => e.append('text').attr('class', 'arrow')
      )
        .attr('x', W / 2).attr('y', TOP + BOX_H + 22)
        .attr('text-anchor', 'middle').text('dequeue ← ← ← enqueue')
        .attr('fill', '#484f58').style('font-size', '10px')
        .style('font-family', "'Fira Code', Consolas, monospace")
    }

  }, [items, highlight])

  return (
    <div className="viz-component">
      {items.length === 0
        ? <span className="viz-empty-msg">empty queue</span>
        : <svg ref={svgRef} />
      }
    </div>
  )
}

export default QueueViz

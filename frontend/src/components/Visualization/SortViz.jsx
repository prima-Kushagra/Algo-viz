import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const MAX_H  = 130
const MIN_H  = 6
const PAD_X  = 12
const BOTTOM = 52   // extra space for pointer labels below index labels

function barFill(i, swapIndices, compareIndices, sortedFrom) {
  if (sortedFrom !== null && i >= sortedFrom) return '#3fb950'   // sorted – green
  if (swapIndices   && swapIndices.includes(i))   return '#d2a8ff'   // swap   – purple
  if (compareIndices && compareIndices.includes(i)) return '#e3b341'   // compare – yellow
  return '#1f6feb'                                                    // default – blue
}

function SortViz({ items, swapIndices, compareIndices, sortedFrom, pointers }) {
  const svgRef       = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || items.length === 0) return

    const cw   = containerRef.current.clientWidth || 400
    const n    = items.length
    const barW = Math.max(16, Math.floor((cw - PAD_X * 2) / n) - 4)
    const gap  = 4
    const W    = Math.max(n * (barW + gap) + PAD_X * 2, cw)
    const H    = MAX_H + BOTTOM

    const nums   = items.filter(v => typeof v === 'number')
    const maxVal = nums.length ? Math.max(...nums) : 1

    const bh  = v => typeof v === 'number' ? Math.max(MIN_H, (v / maxVal) * MAX_H) : MIN_H
    const yb  = v => MAX_H - bh(v) + 4
    const xb  = i => PAD_X + i * (barW + gap)

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)

    const joined = svg.selectAll('g.bar')
      .data(items.map((v, i) => ({ v, i })), d => d.i)

    const enter = joined.enter().append('g').attr('class', 'bar')
      .attr('transform', d => `translate(${xb(d.i)}, 0)`)
      .style('opacity', 0)

    enter.append('rect').attr('rx', 3)
    enter.append('text').attr('class', 'val-lbl').attr('text-anchor', 'middle')
    enter.append('text').attr('class', 'idx-lbl').attr('text-anchor', 'middle')

    const all = enter.merge(joined)

    all.transition().duration(280).ease(d3.easeCubicInOut)
      .attr('transform', d => `translate(${xb(d.i)}, 0)`)
      .style('opacity', 1)

    all.select('rect').transition().duration(280).ease(d3.easeCubicInOut)
      .attr('y',      d => yb(d.v))
      .attr('height', d => bh(d.v))
      .attr('width',  barW)
      .attr('fill',   d => barFill(d.i, swapIndices, compareIndices, sortedFrom))

    all.select('.val-lbl')
      .attr('x', barW / 2)
      .attr('y', d => yb(d.v) - 4)
      .text(d => typeof d.v === 'number' ? d.v : '?')
      .attr('fill', '#8b949e')
      .style('font-size', barW >= 26 ? '11px' : '9px')
      .style('font-family', "'Fira Code', Consolas, monospace")

    all.select('.idx-lbl')
      .attr('x', barW / 2)
      .attr('y', MAX_H + 22)
      .text(d => d.i)
      .attr('fill', '#484f58')
      .style('font-size', '10px')
      .style('font-family', "'Fira Code', Consolas, monospace")

    joined.exit().transition().duration(200).ease(d3.easeCubicInOut).style('opacity', 0).remove()

    // ── Pointer indicators (animated) ──────────────────────────────── //
    const validPtrs = (pointers || []).filter(p => p.index >= 0 && p.index < n)

    // Flatten pointers with rank for stacking at same index
    const ptrsAtIndex = {}
    for (const p of validPtrs) {
      if (!ptrsAtIndex[p.index]) ptrsAtIndex[p.index] = []
      ptrsAtIndex[p.index].push(p)
    }
    const flatPtrs = []
    for (const [idx, ptrs] of Object.entries(ptrsAtIndex)) {
      ptrs.forEach((p, rank) => flatPtrs.push({ ...p, rank }))
    }

    const triSize = 4
    const ptrJoin = svg.selectAll('g.ptr-indicator')
      .data(flatPtrs, d => d.name)

    const ptrEnter = ptrJoin.enter().append('g').attr('class', 'ptr-indicator')
      .style('opacity', 0)
    ptrEnter.append('polygon')
    ptrEnter.append('text')

    const ptrAll = ptrEnter.merge(ptrJoin)

    ptrAll.transition().duration(250).ease(d3.easeCubicInOut)
      .style('opacity', 1)
      .attr('transform', d => {
        const baseX = xb(d.index) + barW / 2
        const baseY = MAX_H + 32 + d.rank * 14
        return `translate(${baseX}, ${baseY})`
      })

    ptrAll.select('polygon')
      .attr('points', `0,${-triSize} ${-triSize},${triSize} ${triSize},${triSize}`)
      .attr('fill', d => d.color)

    ptrAll.select('text')
      .attr('x', triSize + 3).attr('y', triSize)
      .text(d => d.name)
      .attr('fill', d => d.color)
      .style('font-size', '9px')
      .style('font-weight', '600')
      .style('font-family', "'Fira Code', Consolas, monospace")

    ptrJoin.exit().transition().duration(150).style('opacity', 0).remove()

  }, [items, swapIndices, compareIndices, sortedFrom, pointers])

  return (
    <div className="viz-component sort-viz" ref={containerRef}>
      {items.length === 0
        ? <span className="viz-empty-msg">empty array</span>
        : <svg ref={svgRef} />
      }
    </div>
  )
}

export default SortViz

import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const NODE_R  = 18
const MARGIN  = { top: 28, right: 24, bottom: 20, left: 24 }

function toHierarchy(node) {
  if (!node) return null
  const children = [
    node.left  ? toHierarchy(node.left)  : null,
    node.right ? toHierarchy(node.right) : null,
  ].filter(Boolean)
  return { name: node.name, children }
}

function TreeViz({ tree, highlightVals }) {
  const svgRef = useRef(null)

  useEffect(() => {
    if (!tree || !svgRef.current) return

    const hier = toHierarchy(tree)
    if (!hier) return

    const root    = d3.hierarchy(hier)
    const depth   = root.height
    const leaves  = root.leaves().length

    const W  = Math.max(leaves * 60, 280)
    const H  = Math.max((depth + 1) * 70 + MARGIN.top + MARGIN.bottom, 180)
    const iW = W - MARGIN.left - MARGIN.right
    const iH = H - MARGIN.top  - MARGIN.bottom

    d3.tree().size([iW, iH])(root)

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)
    svg.selectAll('*').remove()

    const g = svg.append('g').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`)

    // edges
    g.selectAll('.link')
      .data(root.links()).join('path').attr('class', 'link')
      .attr('d', d3.linkVertical().x(d => d.x).y(d => d.y))
      .attr('fill', 'none').attr('stroke', '#30363d').attr('stroke-width', 1.5)

    // nodes
    const node = g.selectAll('.node')
      .data(root.descendants()).join('g')
      .attr('class', 'node')
      .attr('transform', d => `translate(${d.x},${d.y})`)

    const isHighlighted = d =>
      highlightVals && highlightVals.includes(d.data.name)

    node.append('circle').attr('r', NODE_R)
      .attr('fill',   d => isHighlighted(d) ? '#3fb950' : d.depth === 0 ? '#1f6feb' : '#21262d')
      .attr('stroke', d => isHighlighted(d) ? '#3fb950' : d.depth === 0 ? '#58a6ff' : '#484f58')
      .attr('stroke-width', 1.5)

    node.append('text')
      .text(d => d.data.name)
      .attr('text-anchor', 'middle').attr('dy', '0.35em')
      .attr('fill', '#e6edf3')
      .style('font-size', '12px').style('font-weight', '600')
      .style('font-family', "'Fira Code', Consolas, monospace")

    // depth labels (level 0 = root)
    if (depth > 0) {
      const levels = [...new Set(root.descendants().map(d => d.depth))]
      g.selectAll('.depth-lbl')
        .data(levels.slice(1)).join('text').attr('class', 'depth-lbl')
        .attr('x', -MARGIN.left + 4)
        .attr('y', d => root.descendants().find(n => n.depth === d).y + 4)
        .text(d => `L${d}`)
        .attr('fill', '#484f58').style('font-size', '10px')
        .style('font-family', "'Fira Code', Consolas, monospace")
    }

  }, [tree, highlightVals])

  return (
    <div className="viz-component" style={{ overflowX: 'auto' }}>
      {!tree
        ? <span className="viz-empty-msg">empty tree</span>
        : <svg ref={svgRef} />
      }
    </div>
  )
}

export default TreeViz

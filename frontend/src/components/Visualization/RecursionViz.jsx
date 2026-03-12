import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const NODE_R   = 20
const V_GAP    = 64   // vertical gap between levels
const MARGIN   = { top: 28, right: 20, bottom: 16, left: 20 }

function nodeColor(d, activeId) {
  const n = d.data._node
  if (n.id === activeId)                return '#3fb950'   // active call   – green
  if (n.returnStep !== null)            return '#1f6feb'   // completed      – blue
  if (n.callStep >= 0 && n.returnStep === null) return '#484f58'  // pending – gray
  return '#21262d'
}

function nodeStroke(d, activeId) {
  const n = d.data._node
  if (n.id === activeId)     return '#3fb950'
  if (n.returnStep !== null) return '#58a6ff'
  return '#484f58'
}

function RecursionViz({ tree, activeId }) {
  const svgRef       = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!tree || !svgRef.current) return

    const root    = d3.hierarchy(tree)
    const leaves  = root.leaves().length
    const depth   = root.height

    const iW = Math.max(leaves * 56, 260)
    const iH = (depth + 1) * V_GAP
    const W  = iW + MARGIN.left + MARGIN.right
    const H  = iH + MARGIN.top  + MARGIN.bottom

    d3.tree().size([iW, iH])(root)

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)
    svg.selectAll('*').remove()

    const g = svg.append('g').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`)

    // edges – highlight path to active node
    g.selectAll('.link')
      .data(root.links()).join('path').attr('class', 'link')
      .attr('d', d3.linkVertical().x(d => d.x).y(d => d.y))
      .attr('fill', 'none')
      .attr('stroke', l => {
        const isOnPath = l.target.data._node.id === activeId ||
          isAncestorOfActive(l.source.data._node, activeId)
        return isOnPath ? '#3fb950' : '#30363d'
      })
      .attr('stroke-width', l => {
        const isOnPath = l.target.data._node.id === activeId ||
          isAncestorOfActive(l.source.data._node, activeId)
        return isOnPath ? 2 : 1.2
      })
      .attr('opacity', l => {
        return l.target.data._node.callStep >= 0 ? 1 : 0.3
      })

    // nodes
    const node = g.selectAll('.rec-node')
      .data(root.descendants()).join('g').attr('class', 'rec-node')
      .attr('transform', d => `translate(${d.x},${d.y})`)

    node.append('circle').attr('r', NODE_R)
      .attr('fill',         d => nodeColor(d, activeId))
      .attr('stroke',       d => nodeStroke(d, activeId))
      .attr('stroke-width', d => d.data._node.id === activeId ? 2.5 : 1.5)

    // call label inside node
    node.append('text').attr('class', 'call-lbl')
      .attr('text-anchor', 'middle').attr('dy', '-0.15em')
      .text(d => d.data._node.name === '<program>' ? '·' : d.data._node.name)
      .attr('fill', '#e6edf3')
      .style('font-size', '9px').style('font-weight', '700')
      .style('font-family', "'Fira Code', Consolas, monospace")

    // arg values inside node
    node.append('text').attr('class', 'arg-lbl')
      .attr('text-anchor', 'middle').attr('dy', '0.9em')
      .text(d => {
        const n = d.data._node
        const args = Object.values(n.args)
          .filter(v => typeof v === 'number' || typeof v === 'string')
          .slice(0, 2).map(v => String(v))
        return args.length ? `(${args.join(',')})` : ''
      })
      .attr('fill', '#c9d1d9')
      .style('font-size', '8px')
      .style('font-family', "'Fira Code', Consolas, monospace")

    // return value below node
    node.filter(d => d.data._node.returnValue !== null && d.data._node.returnValue !== undefined)
      .append('text').attr('class', 'ret-lbl')
      .attr('text-anchor', 'middle').attr('y', NODE_R + 13)
      .text(d => `→ ${JSON.stringify(d.data._node.returnValue)}`)
      .attr('fill', '#58a6ff')
      .style('font-size', '9px')
      .style('font-family', "'Fira Code', Consolas, monospace")

  }, [tree, activeId])

  return (
    <div className="viz-component" ref={containerRef} style={{ overflowX: 'auto' }}>
      {!tree
        ? <span className="viz-empty-msg">no recursion detected</span>
        : <svg ref={svgRef} />
      }
    </div>
  )
}

/** Check if node is an ancestor of the active node (for edge highlighting). */
function isAncestorOfActive(node, activeId) {
  if (!node || activeId === null) return false
  function check(n) {
    if (!n) return false
    if (n.id === activeId) return true
    return n.children.some(check)
  }
  return check(node)
}

export default RecursionViz

import React, { useRef, useEffect } from 'react'
import * as d3 from 'd3'

const NODE_R = 20
const V_GAP  = 64
const MARGIN = { top: 28, right: 20, bottom: 16, left: 20 }

// ── color helpers ──────────────────────────────────────────────────────── //

function nodeColor(node, activeId) {
  if (node.id === activeId)                              return '#3fb950'
  if (node.returnStep !== null)                          return '#1f6feb'
  if (node.callStep >= 0 && node.returnStep === null)    return '#484f58'
  return '#21262d'
}

function nodeStroke(node, activeId) {
  if (node.id === activeId)     return '#3fb950'
  if (node.returnStep !== null) return '#58a6ff'
  return '#484f58'
}

/**
 * Pre-compute the set of node IDs that lie on the path from the root
 * to the active node (inclusive). Uses d3-hierarchy parent links — O(depth).
 * Result is used for O(1) ancestor checks when styling edges.
 */
function buildAncestorSet(d3Root, activeId) {
  const set = new Set()
  if (activeId === null || !d3Root) return set

  let target = null
  d3Root.each(d => { if (d.data._node.id === activeId) target = d })
  if (!target) return set

  let cur = target
  while (cur) {
    set.add(cur.data._node.id)
    cur = cur.parent
  }
  return set
}

// ── component ──────────────────────────────────────────────────────────── //

function RecursionViz({ tree, activeId }) {
  const svgRef    = useRef(null)
  const d3RootRef = useRef(null)   // persists the laid-out d3 hierarchy between effects

  // ── Effect 1: rebuild SVG structure only when `tree` changes ─────────── //
  useEffect(() => {
    if (!tree || !svgRef.current) return

    const root   = d3.hierarchy(tree)
    const leaves = root.leaves().length
    const depth  = root.height

    const iW = Math.max(leaves * 56, 260)
    const iH = (depth + 1) * V_GAP
    const W  = iW + MARGIN.left + MARGIN.right
    const H  = iH + MARGIN.top  + MARGIN.bottom

    d3.tree().size([iW, iH])(root)
    d3RootRef.current = root                        // store for color-only updates

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)
    svg.selectAll('*').remove()

    const g = svg.append('g').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`)

    // edges
    g.selectAll('.link')
      .data(root.links()).join('path').attr('class', 'link')
      .attr('d', d3.linkVertical().x(d => d.x).y(d => d.y))
      .attr('fill', 'none')
      .attr('stroke-width', 1.2)
      .attr('opacity', l => l.target.data._node.callStep >= 0 ? 1 : 0.3)

    // node groups
    const node = g.selectAll('.rec-node')
      .data(root.descendants()).join('g').attr('class', 'rec-node')
      .attr('transform', d => `translate(${d.x},${d.y})`)

    node.append('circle').attr('r', NODE_R)
    node.append('text').attr('class', 'call-lbl')
      .attr('text-anchor', 'middle').attr('dy', '-0.15em')
      .text(d => d.data._node.name === '<program>' ? '·' : d.data._node.name)
      .attr('fill', '#e6edf3')
      .style('font-size', '9px').style('font-weight', '700')
      .style('font-family', "'Fira Code', Consolas, monospace")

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

    node.filter(d => d.data._node.returnValue !== null && d.data._node.returnValue !== undefined)
      .append('text').attr('class', 'ret-lbl')
      .attr('text-anchor', 'middle').attr('y', NODE_R + 13)
      .text(d => {
        const rv = d.data._node.returnValue
        // For objects (e.g. BST nodes), show the class name or a short summary
        if (rv && typeof rv === 'object') {
          if (rv.__class__) return `→ ${rv.__class__}(${rv.val ?? ''})`
          return `→ {...}`
        }
        const s = JSON.stringify(rv)
        return `→ ${s.length > 16 ? s.slice(0, 16) + '…' : s}`
      })
      .attr('fill', '#58a6ff')
      .style('font-size', '9px')
      .style('font-family', "'Fira Code', Consolas, monospace")

  }, [tree])  // ← structural rebuild only when tree changes

  // ── Effect 2: update colors only when `activeId` changes ─────────────── //
  useEffect(() => {
    if (!svgRef.current || !d3RootRef.current) return

    // Pre-compute ancestor set once — O(depth), then each check is O(1)
    const ancestors = buildAncestorSet(d3RootRef.current, activeId)

    const svg = d3.select(svgRef.current)

    svg.selectAll('.link')
      .transition().duration(200).ease(d3.easeCubicInOut)
      .attr('stroke', l => {
        const onPath = ancestors.has(l.source.data._node.id) &&
                       ancestors.has(l.target.data._node.id)
        return onPath ? '#3fb950' : '#30363d'
      })
      .attr('stroke-width', l => {
        const onPath = ancestors.has(l.source.data._node.id) &&
                       ancestors.has(l.target.data._node.id)
        return onPath ? 2 : 1.2
      })

    svg.selectAll('.rec-node circle')
      .transition().duration(200).ease(d3.easeCubicInOut)
      .attr('fill',         d => nodeColor(d.data._node, activeId))
      .attr('stroke',       d => nodeStroke(d.data._node, activeId))
      .attr('stroke-width', d => d.data._node.id === activeId ? 2.5 : 1.5)

  }, [activeId])  // ← color-only update, no SVG rebuild

  return (
    <div className="viz-component">
      {!tree
        ? <span className="viz-empty-msg">no recursion detected</span>
        : <svg ref={svgRef} />
      }
    </div>
  )
}

export default RecursionViz

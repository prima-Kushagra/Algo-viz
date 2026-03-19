import React, { useRef, useEffect, useMemo } from 'react'
import * as d3 from 'd3'

const CELL_W = 30
const CELL_H = 26
const CELL_GAP = 3
const GROUP_GAP = 18
const LEVEL_GAP = 52
const MARGIN = { top: 20, bottom: 12, left: 8, right: 8 }

/* ── helpers ────────────────────────────────────────────────────────────── */

function _getArray(vars) {
  for (const [k, v] of Object.entries(vars)) {
    if (Array.isArray(v)) return { arr: v, name: k }
    if (v && typeof v === 'object' && v.__type__ === 'list')
      return { arr: v.values || [], name: k }
  }
  return null
}

/* ── extract D&C tree from trace steps ─────────────────────────────────── */

function extractDCTree(traceSteps) {
  const callCounts = {}
  for (const s of traceSteps) {
    if (s.event === 'call' && s.function !== '<module>' && s.function !== 'module' && s.function !== 'main')
      callCounts[s.function] = (callCounts[s.function] || 0) + 1
  }

  let dcFn = null, mode = 'slice'
  for (const [fn, count] of Object.entries(callCounts)) {
    if (count < 3) continue
    const fnLower = fn.toLowerCase()
    if (!fnLower.includes('sort') && !fnLower.includes('merge') && !fnLower.includes('divide')) continue
    const firstCall = traceSteps.find(s => s.event === 'call' && s.function === fn)
    if (!firstCall) continue
    const arrInfo = _getArray(firstCall.variables || {})
    if (!arrInfo) continue
    const hasBounds = Object.entries(firstCall.variables || {}).some(([k, v]) => {
      if (typeof v !== 'number' || k === arrInfo.name) return false
      const kl = k.toLowerCase()
      return ['left','right','lo','hi','low','high'].includes(kl)
    })
    dcFn = fn
    mode = hasBounds ? 'bounds' : 'slice'
    break
  }
  if (!dcFn) return null

  const nodes = []
  const stack = []

  for (const s of traceSteps) {
    if (s.event === 'call' && s.function === dcFn) {
      const vars = s.variables || {}
      const arrInfo = _getArray(vars)
      const arr = arrInfo?.arr || []
      let subarray, lo, hi

      if (mode === 'bounds') {
        lo = null; hi = null
        for (const [k, v] of Object.entries(vars)) {
          if (typeof v !== 'number' || k === arrInfo?.name) continue
          const kl = k.toLowerCase()
          if (['left','lo','low','l','start'].includes(kl)) lo = v
          else if (['right','hi','high','r','end'].includes(kl)) hi = v
        }
        subarray = (lo != null && hi != null) ? arr.slice(lo, hi + 1) : arr
        lo = lo ?? 0; hi = hi ?? arr.length - 1
      } else {
        subarray = arr; lo = 0; hi = arr.length - 1
      }

      const node = {
        id: nodes.length, subarray, lo, hi, depth: stack.length,
        callStep: s.step, returnStep: null, mergedArray: null, children: [],
      }
      if (stack.length > 0) stack[stack.length - 1].children.push(node)
      stack.push(node)
      nodes.push(node)
    } else if (s.event === 'return' && s.function === dcFn) {
      if (stack.length > 0) {
        const node = stack[stack.length - 1]
        node.returnStep = s.step
        const rv = s.return_value
        if (Array.isArray(rv)) node.mergedArray = rv
        else if (rv && typeof rv === 'object' && rv.__type__ === 'list') node.mergedArray = rv.values || []
        else {
          const vars = s.variables || {}
          const arrInfo = _getArray(vars)
          if (arrInfo) node.mergedArray = arrInfo.arr.slice(node.lo, node.hi + 1)
        }
        stack.pop()
      }
    }
  }
  return nodes.length > 0 ? nodes[0] : null
}

/* ── compute layout positions recursively ──────────────────────────────── */

function computeLayout(node, depth) {
  const cellCount = node.subarray.length
  const ownWidth = cellCount * (CELL_W + CELL_GAP) - CELL_GAP

  if (node.children.length === 0) {
    node._width = ownWidth
    node._depth = depth
    return
  }

  node.children.forEach(c => computeLayout(c, depth + 1))
  const childrenWidth = node.children.reduce((s, c) => s + c._width, 0) + (node.children.length - 1) * GROUP_GAP
  node._width = Math.max(ownWidth, childrenWidth)
  node._depth = depth
}

function assignPositions(node, cx) {
  const cellCount = node.subarray.length
  const ownWidth = cellCount * (CELL_W + CELL_GAP) - CELL_GAP
  node._cx = cx
  node._x = cx - ownWidth / 2

  if (node.children.length === 0) return

  const childrenWidth = node.children.reduce((s, c) => s + c._width, 0) + (node.children.length - 1) * GROUP_GAP
  let childX = cx - childrenWidth / 2

  for (const child of node.children) {
    const childCx = childX + child._width / 2
    assignPositions(child, childCx)
    childX += child._width + GROUP_GAP
  }
}

function collectAll(node) {
  const result = [node]
  for (const c of node.children) result.push(...collectAll(c))
  return result
}

/* ── component ─────────────────────────────────────────────────────────── */

function DivideConquerViz({ traceSteps, currentStep }) {
  const svgRef = useRef(null)
  const dcTree = useMemo(() => extractDCTree(traceSteps), [traceSteps])

  useEffect(() => {
    if (!svgRef.current || !dcTree) return

    computeLayout(dcTree, 0)
    assignPositions(dcTree, dcTree._width / 2)

    const allNodes = collectAll(dcTree)
    const maxDepth = Math.max(...allNodes.map(n => n._depth))
    const W = dcTree._width + MARGIN.left + MARGIN.right
    const H = (maxDepth + 1) * LEVEL_GAP + MARGIN.top + MARGIN.bottom

    const stepNum = currentStep?.step ?? -1
    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)

    let g = svg.select('g.dc-root')
    if (g.empty()) g = svg.append('g').attr('class', 'dc-root')
    g.selectAll('*').remove()
    g.attr('transform', `translate(${MARGIN.left}, 0)`)

    // Draw connecting lines first (behind nodes)
    for (const node of allNodes) {
      const ownW = node.subarray.length * (CELL_W + CELL_GAP) - CELL_GAP
      const parentCx = node._x + ownW / 2
      const parentY = MARGIN.top + node._depth * LEVEL_GAP + CELL_H

      for (const child of node.children) {
        const childW = child.subarray.length * (CELL_W + CELL_GAP) - CELL_GAP
        const childCx = child._x + childW / 2
        const childY = MARGIN.top + child._depth * LEVEL_GAP

        const isActive = child.callStep <= stepNum
        g.append('line')
          .attr('x1', parentCx).attr('y1', parentY + 2)
          .attr('x2', childCx).attr('y2', childY - 2)
          .attr('stroke', isActive ? '#484f58' : '#21262d')
          .attr('stroke-width', 1)
          .attr('stroke-dasharray', isActive ? 'none' : '3,3')
      }
    }

    // Draw subarray boxes
    for (const node of allNodes) {
      const y = MARGIN.top + node._depth * LEVEL_GAP
      const isReturned = node.returnStep !== null && node.returnStep <= stepNum
      const isCurrent = node.callStep <= stepNum && (node.returnStep === null || node.returnStep >= stepNum)
      const isActive = isCurrent && !isReturned
      const notReached = node.callStep > stepNum

      const showArray = (isReturned && node.mergedArray) ? node.mergedArray : node.subarray

      showArray.forEach((val, i) => {
        const bx = node._x + i * (CELL_W + CELL_GAP)

        g.append('rect')
          .attr('x', bx).attr('y', y).attr('width', CELL_W).attr('height', CELL_H)
          .attr('rx', 3)
          .attr('fill', notReached ? '#161b22' : isActive ? '#1f3a5f' : isReturned ? '#1a2e1a' : '#21262d')
          .attr('stroke', notReached ? '#21262d' : isActive ? '#58a6ff' : isReturned ? '#3fb950' : '#30363d')
          .attr('stroke-width', isActive ? 1.5 : 1)

        g.append('text')
          .attr('x', bx + CELL_W / 2).attr('y', y + CELL_H / 2 + 4)
          .attr('text-anchor', 'middle')
          .attr('fill', notReached ? '#30363d' : isActive ? '#e6edf3' : isReturned ? '#3fb950' : '#8b949e')
          .style('font-size', '10px').style('font-weight', '600')
          .style('font-family', "'Fira Code', Consolas, monospace")
          .text(val)
      })
    }

  }, [dcTree, currentStep])

  if (!dcTree) return null

  return (
    <div className="viz-component" style={{ overflowX: 'auto', scrollbarWidth: 'thin' }}>
      <svg ref={svgRef} />
    </div>
  )
}

export default DivideConquerViz

import React, { useRef, useEffect, useMemo } from 'react'
import * as d3 from 'd3'

const BOX_H  = 28
const BOX_W  = 32
const GAP_X  = 4
const LEVEL_GAP = 56
const MARGIN = { top: 24, bottom: 16, left: 12, right: 12 }

/**
 * DivideConquerViz — shows array splitting and merging for merge sort / D&C.
 *
 * Builds a binary tree of subarrays from trace steps:
 *   Level 0:  [38, 27, 43, 3, 9, 82, 10]
 *   Level 1:  [38, 27, 43, 3]    [9, 82, 10]
 *   Level 2:  [38, 27] [43, 3]   [9, 82] [10]
 *   ...
 *   Merge:    [27, 38] [3, 43]   [9, 82] [10]
 *   ...back up to sorted array
 */

function _getArray(vars) {
  for (const [k, v] of Object.entries(vars)) {
    if (Array.isArray(v)) return { arr: v, name: k }
    if (v && typeof v === 'object' && v.__type__ === 'list') return { arr: v.values || [], name: k }
  }
  return null
}

function extractDCTree(traceSteps) {
  const callCounts = {}
  for (const s of traceSteps) {
    if (s.event === 'call' && s.function !== '<module>' && s.function !== 'module' && s.function !== 'main') {
      callCounts[s.function] = (callCounts[s.function] || 0) + 1
    }
  }

  // Find D&C function: called 3+ times, has array param, name contains sort/merge/divide
  let dcFn = null
  let mode = 'bounds' // 'bounds' (in-place with left/right) or 'slice' (new arrays)
  for (const [fn, count] of Object.entries(callCounts)) {
    if (count < 3) continue
    const fnLower = fn.toLowerCase()
    if (!fnLower.includes('sort') && !fnLower.includes('merge') && !fnLower.includes('divide')) continue
    const firstCall = traceSteps.find(s => s.event === 'call' && s.function === fn)
    if (!firstCall) continue
    const vars = firstCall.variables || {}
    const arrInfo = _getArray(vars)
    if (!arrInfo) continue
    // Check if bounds-based (has numeric left/right) or slice-based
    const hasBounds = Object.entries(vars).some(([k, v]) => {
      if (typeof v !== 'number' || k === arrInfo.name) return false
      const kl = k.toLowerCase()
      return kl === 'left' || kl === 'right' || kl === 'lo' || kl === 'hi' || kl === 'low' || kl === 'high'
    })
    dcFn = fn
    mode = hasBounds ? 'bounds' : 'slice'
    break
  }

  if (!dcFn) return null

  // Build tree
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
          if (kl === 'left' || kl === 'lo' || kl === 'low' || kl === 'l' || kl === 'start') lo = v
          else if (kl === 'right' || kl === 'hi' || kl === 'high' || kl === 'r' || kl === 'end') hi = v
        }
        subarray = (lo != null && hi != null) ? arr.slice(lo, hi + 1) : arr
        lo = lo ?? 0
        hi = hi ?? arr.length - 1
      } else {
        // Slice mode: the array IS the subarray
        subarray = arr
        lo = 0
        hi = arr.length - 1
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
        // Try return value first (slice-mode returns sorted array)
        if (Array.isArray(rv)) {
          node.mergedArray = rv
        } else if (rv && typeof rv === 'object' && rv.__type__ === 'list') {
          node.mergedArray = rv.values || []
        } else {
          // bounds mode: read array from variables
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

function flattenLevels(root) {
  if (!root) return []
  const levels = []
  const queue = [{ node: root, level: 0 }]
  while (queue.length > 0) {
    const { node, level } = queue.shift()
    if (!levels[level]) levels[level] = []
    levels[level].push(node)
    for (const child of node.children) {
      queue.push({ node: child, level: level + 1 })
    }
  }
  return levels
}

function DivideConquerViz({ traceSteps, currentStep }) {
  const svgRef = useRef(null)

  const dcTree = useMemo(() => extractDCTree(traceSteps), [traceSteps])
  const levels = useMemo(() => flattenLevels(dcTree), [dcTree])

  useEffect(() => {
    if (!svgRef.current || !dcTree || levels.length === 0) return

    const stepNum = currentStep?.step ?? -1

    // Calculate dimensions
    const maxNodesAtLevel = Math.max(...levels.map(l =>
      l.reduce((sum, n) => sum + n.subarray.length, 0) + (l.length - 1) * 2
    ))
    const W = Math.max(maxNodesAtLevel * (BOX_W + GAP_X) + MARGIN.left + MARGIN.right, 300)
    const H = levels.length * LEVEL_GAP + MARGIN.top + MARGIN.bottom

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)

    let g = svg.select('g.dc-root')
    if (g.empty()) g = svg.append('g').attr('class', 'dc-root')

    // Clear and redraw (simpler for tree structure changes)
    g.selectAll('*').remove()

    const centerX = W / 2

    // Draw each level
    levels.forEach((levelNodes, levelIdx) => {
      const y = MARGIN.top + levelIdx * LEVEL_GAP

      // Calculate total width of this level
      const totalCells = levelNodes.reduce((sum, n) => sum + n.subarray.length, 0)
      const totalGaps = levelNodes.length - 1
      const levelW = totalCells * (BOX_W + GAP_X) - GAP_X + totalGaps * (BOX_W + GAP_X)
      let x = centerX - levelW / 2

      levelNodes.forEach((node, nodeIdx) => {
        // Determine which array to show: merged (if returned) or original split
        const isReturned = node.returnStep !== null && node.returnStep <= stepNum
        const isCurrent = node.callStep <= stepNum && (node.returnStep === null || node.returnStep >= stepNum)
        const isActive = isCurrent && !isReturned
        const showArray = (isReturned && node.mergedArray) ? node.mergedArray : node.subarray

        const nodeStartX = x

        // Draw subarray boxes
        showArray.forEach((val, i) => {
          const bx = x + i * (BOX_W + GAP_X)

          g.append('rect')
            .attr('x', bx).attr('y', y)
            .attr('width', BOX_W).attr('height', BOX_H)
            .attr('rx', 4)
            .attr('fill', () => {
              if (isActive) return '#1f3a5f'
              if (isReturned) return '#1a2e1a'
              return '#21262d'
            })
            .attr('stroke', () => {
              if (isActive) return '#58a6ff'
              if (isReturned) return '#3fb950'
              return '#30363d'
            })
            .attr('stroke-width', isActive ? 2 : 1)

          g.append('text')
            .attr('x', bx + BOX_W / 2).attr('y', y + BOX_H / 2 + 4)
            .attr('text-anchor', 'middle')
            .attr('fill', isActive ? '#e6edf3' : isReturned ? '#3fb950' : '#8b949e')
            .style('font-size', '11px').style('font-weight', '600')
            .style('font-family', "'Fira Code', Consolas, monospace")
            .text(val)
        })

        const nodeEndX = x + showArray.length * (BOX_W + GAP_X) - GAP_X
        const nodeCenterX = (nodeStartX + nodeEndX) / 2

        // Draw connecting lines to children
        if (node.children.length > 0 && levelIdx < levels.length - 1) {
          // Find children positions in the next level
          const nextLevel = levels[levelIdx + 1]
          let nextX = centerX - (nextLevel.reduce((s, n) => s + n.subarray.length, 0) * (BOX_W + GAP_X) - GAP_X + (nextLevel.length - 1) * (BOX_W + GAP_X)) / 2

          nextLevel.forEach((nextNode) => {
            const nextW = nextNode.subarray.length * (BOX_W + GAP_X) - GAP_X
            const nextCenterX = nextX + nextW / 2

            if (node.children.includes(nextNode)) {
              const isChildActive = nextNode.callStep <= stepNum
              g.append('line')
                .attr('x1', nodeCenterX).attr('y1', y + BOX_H)
                .attr('x2', nextCenterX).attr('y2', y + LEVEL_GAP)
                .attr('stroke', isChildActive ? '#484f58' : '#21262d')
                .attr('stroke-width', 1)
                .attr('stroke-dasharray', isChildActive ? 'none' : '3,3')
            }

            nextX += nextW + BOX_W + GAP_X
          })
        }

        x = nodeEndX + BOX_W + GAP_X  // gap between node groups
      })

      // Level label
      if (levelIdx === 0) {
        g.append('text')
          .attr('x', MARGIN.left).attr('y', y + BOX_H / 2 + 4)
          .attr('fill', '#484f58').style('font-size', '9px')
          .style('font-family', "'Fira Code', Consolas, monospace")
          .text('split')
      }
      if (levelIdx === levels.length - 1) {
        g.append('text')
          .attr('x', MARGIN.left).attr('y', y + BOX_H / 2 + 4)
          .attr('fill', '#484f58').style('font-size', '9px')
          .style('font-family', "'Fira Code', Consolas, monospace")
          .text('base')
      }
    })

  }, [dcTree, levels, currentStep])

  if (!dcTree) return null

  return (
    <div className="viz-component" style={{ overflowX: 'auto' }}>
      <svg ref={svgRef} />
    </div>
  )
}

export default DivideConquerViz

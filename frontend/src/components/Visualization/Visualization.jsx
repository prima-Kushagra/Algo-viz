import React, { useState, Suspense } from 'react'
import ArrayViz      from './ArrayViz'
import StackViz      from './StackViz'
import QueueViz      from './QueueViz'
import LinkedListViz from './LinkedListViz'
import SortViz       from './SortViz'
import TreeViz       from './TreeViz'
import GraphViz      from './GraphViz'
import DPTableViz    from './DPTableViz'
import RecursionViz  from './RecursionViz'
import DivideConquerViz from './DivideConquerViz'
import { extractLists, detectType, getHighlight } from './engine/stateExtractor'
import { isSortTarget, getSortingContext }         from './engine/sortingContext'
import { tryExtractTree, tryExtractGraph }         from './engine/treeExtractor'
import { buildCallTree, toD3Hierarchy, getActiveNodeId, detectRecursiveFns } from './engine/recursionEngine'
import MemoryPanel from '../Memory/MemoryPanel'
import './Visualization.css'

const Viz3DPanel = React.lazy(() => import('./3d/Viz3DPanel'))

const TYPE_LABEL = {
  recursion: 'Recursion Tree',
  sort:   'Sorting Array',
  dp:     'DP Table',
  array:  'Array',
  stack:  'Stack',
  queue:  'Queue',
  list:   'Linked List',
  tree:   'Binary Tree',
  graph:  'Graph',
}
const TYPE_COLOR = {
  recursion: '#ffa657',
  sort:   '#e3b341',
  dp:     '#e3b341',
  array:  '#d2a8ff',
  stack:  '#58a6ff',
  queue:  '#ffa657',
  list:   '#3fb950',
  tree:   '#79c0ff',
  graph:  '#ff7b72',
}

function SortLegend() {
  return (
    <div className="sort-legend">
      <span className="sl-item" style={{ color: '#1f6feb'  }}>▪ default</span>
      <span className="sl-item" style={{ color: '#e3b341'  }}>▪ comparing</span>
      <span className="sl-item" style={{ color: '#d2a8ff'  }}>▪ swapping</span>
      <span className="sl-item" style={{ color: '#3fb950'  }}>▪ sorted</span>
    </div>
  )
}

// ── per-variable classifier ───────────────────────────────────────────── //

const _DP_NAMES = new Set(['dp', 'memo', 'cache', 'table', 'f', 'd'])

function classifyVariable(name, rawVal, items, dsaEvents, vizEvents) {
  // Tree: has object with left/right
  if (tryExtractTree(rawVal)) return 'tree'
  // Graph: dict whose values are all lists
  if (tryExtractGraph(rawVal)) return 'graph'
  // DP table: variable name in DP set AND has dp_update viz events
  if (items && _DP_NAMES.has(name.toLowerCase())) {
    const hasDpUpdate = vizEvents.some(
      e => e.type === 'dp_update' && e.structure === name
    )
    if (hasDpUpdate) return 'dp'
  }
  // Sliding window / two-pointer target: force array type for window overlay
  if (items && vizEvents.some(e => (e.type === 'window_move' || e.type === 'two_pointer') && e.structure === name)) {
    return 'array'
  }
  // Sort target
  if (items && isSortTarget(name, dsaEvents)) return 'sort'
  // List-based DS
  if (items) return detectType(name, dsaEvents)
  return null
}

// ── card ──────────────────────────────────────────────────────────────── //

function StructureCard({ name, type, rawVal, items, currentStep, dsaEvents, codeEvents, vizEvents }) {
  let vizNode
  const stepNum = currentStep?.step ?? -1

  if (type === 'tree') {
    const tree = tryExtractTree(rawVal)
    // Extract tree_visit events for this variable
    const visitEvents = (vizEvents || []).filter(e => e.type === 'tree_visit' && e.structure === name)
    const visitedUpToNow = visitEvents
      .filter(e => e.step <= stepNum)
      .map(e => e.payload?.node_value)
      .filter(v => v != null)
    const currentVisit = visitEvents.find(e => e.step === stepNum)
    const activeVal = currentVisit?.payload?.node_value ?? null
    vizNode = <TreeViz tree={tree} visitedVals={visitedUpToNow} activeVal={activeVal} />
  } else if (type === 'graph') {
    const graph = tryExtractGraph(rawVal)
    // Extract BFS/DFS traversal events
    const travEvents = (vizEvents || []).filter(
      e => (e.type === 'bfs_visit' || e.type === 'dfs_visit') && e.structure === name
    )
    const visitedNodes = travEvents
      .filter(e => e.step <= stepNum)
      .map(e => e.payload?.node)
      .filter(v => v != null)
    const currentTrav = travEvents.find(e => e.step === stepNum)
    const activeNode = currentTrav?.payload?.node ?? null
    vizNode = <GraphViz graph={graph} highlightNodes={visitedNodes} activeNode={activeNode} traversalOrder={visitedNodes} />
  } else if (type === 'dp') {
    vizNode = (
      <DPTableViz
        items={items}
        vizEvents={vizEvents}
        currentStep={currentStep}
        varName={name}
      />
    )
  } else if (type === 'sort') {
    const { swapIndices, compareIndices, sortedFrom, pointers } =
      getSortingContext(name, items, currentStep, dsaEvents, codeEvents)
    vizNode = (
      <SortViz
        items={items}
        swapIndices={swapIndices}
        compareIndices={compareIndices}
        sortedFrom={sortedFrom}
        pointers={pointers}
      />
    )
  } else {
    const highlight = getHighlight(name, currentStep, dsaEvents)
    const VizMap = { array: ArrayViz, stack: StackViz, queue: QueueViz, list: LinkedListViz }
    const Comp   = VizMap[type] ?? ArrayViz
    // Extract sliding window events for this variable
    const windowEvt = (vizEvents || []).find(
      e => e.type === 'window_move' && e.structure === name && e.step === stepNum
    )
    const windowRange = windowEvt
      ? { left: windowEvt.payload.left, right: windowEvt.payload.right,
          left_name: windowEvt.payload.left_name, right_name: windowEvt.payload.right_name }
      : null
    vizNode = <Comp items={items} highlight={highlight} windowRange={windowRange} />
  }

  return (
    <div className="struct-card">
      <div className="struct-card-header">
        <span className="struct-var">{name}</span>
        <span className="struct-type" style={{ color: TYPE_COLOR[type] }}>
          {TYPE_LABEL[type] ?? type}
        </span>
        {items && <span className="struct-len">[{items.length}]</span>}
      </div>
      {type === 'sort' && <SortLegend />}
      <div className="struct-card-body">{vizNode}</div>
    </div>
  )
}

// ── recursion card ────────────────────────────────────────────────────── //

function isDivideConquer(traceSteps) {
  // Detect D&C: a recursive function called 3+ times with array + numeric bounds
  const counts = {}
  for (const s of traceSteps) {
    if (s.event === 'call' && s.function !== '<module>' && s.function !== 'module' && s.function !== 'main') {
      counts[s.function] = (counts[s.function] || 0) + 1
    }
  }
  for (const [fn, count] of Object.entries(counts)) {
    if (count < 3) continue
    const fnLower = fn.toLowerCase()
    if (fnLower.includes('sort') || fnLower.includes('merge') || fnLower.includes('divide')) {
      const firstCall = traceSteps.find(s => s.event === 'call' && s.function === fn)
      if (firstCall) {
        const vars = firstCall.variables || {}
        const keys = Object.keys(vars)
        const hasArray = keys.some(k => {
          const v = vars[k]
          return Array.isArray(v) || (v && typeof v === 'object' && v.__type__ === 'list')
        })
        if (hasArray) return true
      }
    }
  }
  return false
}

function RecursionCard({ traceSteps, currentStep }) {
  const callTree = React.useMemo(() => buildCallTree(traceSteps), [traceSteps])
  const d3Tree   = React.useMemo(() => toD3Hierarchy(callTree),   [callTree])
  const activeId = React.useMemo(
    () => currentStep ? getActiveNodeId(callTree, currentStep.step) : null,
    [callTree, currentStep]
  )
  const showDC = React.useMemo(() => isDivideConquer(traceSteps), [traceSteps])

  return (
    <>
      {showDC && (
        <div className="struct-card struct-card--full">
          <div className="struct-card-header">
            <span className="struct-var">divide & conquer</span>
            <span className="struct-type" style={{ color: '#e3b341' }}>
              Split / Merge
            </span>
          </div>
          <div className="struct-card-body">
            <DivideConquerViz traceSteps={traceSteps} currentStep={currentStep} />
          </div>
        </div>
      )}
      <div className="struct-card struct-card--full">
        <div className="struct-card-header">
          <span className="struct-var">call tree</span>
          <span className="struct-type" style={{ color: TYPE_COLOR.recursion }}>
            {TYPE_LABEL.recursion}
          </span>
        </div>
        <div className="struct-card-body">
          <RecursionViz tree={d3Tree} activeId={activeId} />
        </div>
      </div>
    </>
  )
}

// ── main panel ────────────────────────────────────────────────────────── //

function Visualization({ currentStep, dsaEvents, codeEvents, vizEvents, traceSteps, callStack, language }) {
  const [viewMode, setViewMode] = useState('structures') // 'structures' | 'memory' | '3d'
  const variables = currentStep?.variables ?? {}

  // Detect recursive functions
  const recursiveFns = React.useMemo(
    () => detectRecursiveFns(traceSteps ?? []),
    [traceSteps]
  )
  const hasRecursion = recursiveFns.length > 0

  // Collect variable cards
  const cards = []
  for (const [name, rawVal] of Object.entries(variables)) {
    if (rawVal && typeof rawVal === 'object' && rawVal.__type__ === 'object' &&
        rawVal.__class__ === 'type') continue

    const items = (() => {
      if (Array.isArray(rawVal)) return rawVal
      if (rawVal && rawVal.__type__ === 'list') return rawVal.values ?? []
      return null
    })()

    const type = classifyVariable(name, rawVal, items, dsaEvents, vizEvents ?? [])
    if (!type) continue

    cards.push({ name, type, rawVal, items })
  }

  return (
    <div className="viz-wrap">
      <div className="viz-header">
        <span className="viz-label">visualization</span>
        {currentStep && (
          <span className="viz-step-badge">
            step {currentStep.step} · L{currentStep.line}
          </span>
        )}
        <div className="viz-mode-tabs">
          <button
            className={`viz-mode-btn ${viewMode === 'structures' ? 'active' : ''}`}
            onClick={() => setViewMode('structures')}
          >DS</button>
          <button
            className={`viz-mode-btn ${viewMode === 'memory' ? 'active' : ''}`}
            onClick={() => setViewMode('memory')}
          >Mem</button>
          <button
            className={`viz-mode-btn viz-mode-btn--3d ${viewMode === '3d' ? 'active' : ''}`}
            onClick={() => setViewMode('3d')}
          >3D</button>
        </div>
      </div>

      {viewMode === '3d' ? (
        <Suspense fallback={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center',
                        height: '100%', color: '#8b949e', fontSize: '0.82rem' }}>
            Loading 3D engine...
          </div>
        }>
          <Viz3DPanel
            currentStep={currentStep}
            dsaEvents={dsaEvents}
            traceSteps={traceSteps}
            callStack={callStack}
          />
        </Suspense>
      ) : viewMode === 'memory' ? (
        <MemoryPanel currentStep={currentStep} callStack={callStack} />
      ) : (
        <div className="viz-body">
          {!currentStep && !hasRecursion && (
            <div className="viz-idle">
              {language && language !== 'python' && language !== 'java' ? (
                <>
                  <p>Visualization is not supported for this language.</p>
                  <p style={{ color: '#484f58', fontSize: '0.75rem', marginTop: 4 }}>
                    Switch to Python or Java to see step-by-step tracing.
                  </p>
                </>
              ) : (
                <>
                  <p>Select a trace step or DSA event</p>
                  <p>to visualize data structures here.</p>
                </>
              )}
            </div>
          )}

          {hasRecursion && (
            <RecursionCard traceSteps={traceSteps} currentStep={currentStep} />
          )}

          {currentStep && cards.map(({ name, type, rawVal, items }) => (
            <StructureCard
              key={name}
              name={name}
              type={type}
              rawVal={rawVal}
              items={items}
              currentStep={currentStep}
              dsaEvents={dsaEvents}
              codeEvents={codeEvents}
              vizEvents={vizEvents ?? []}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default Visualization

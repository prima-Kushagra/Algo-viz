import React, { useMemo } from 'react'
import TreeViz3D from './TreeViz3D'
import ArrayViz3D from './ArrayViz3D'
import GraphViz3D from './GraphViz3D'
import MemoryViz3D from './MemoryViz3D'
import { extractLists, detectType } from '../engine/stateExtractor'
import { isSortTarget, getSortingContext } from '../engine/sortingContext'
import { tryExtractTree, tryExtractGraph } from '../engine/treeExtractor'

function classifyVariable(name, rawVal, items, dsaEvents) {
  if (tryExtractTree(rawVal)) return 'tree'
  if (tryExtractGraph(rawVal)) return 'graph'
  if (items && isSortTarget(name, dsaEvents)) return 'sort'
  if (items) return detectType(name, dsaEvents)
  return null
}

function Viz3DPanel({ currentStep, dsaEvents, traceSteps, callStack }) {
  const variables = currentStep?.variables ?? {}

  const cards = useMemo(() => {
    const result = []
    for (const [name, rawVal] of Object.entries(variables)) {
      if (rawVal && typeof rawVal === 'object' && rawVal.__type__ === 'object' &&
          rawVal.__class__ === 'type') continue

      const items = (() => {
        if (Array.isArray(rawVal)) return rawVal
        if (rawVal && rawVal.__type__ === 'list') return rawVal.values ?? []
        return null
      })()

      const type = classifyVariable(name, rawVal, items, dsaEvents)
      if (!type) continue
      result.push({ name, type, rawVal, items })
    }
    return result
  }, [variables, dsaEvents])

  if (!currentStep) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100%', color: '#484f58', fontSize: '0.82rem'
      }}>
        Run code and select a step to see 3D visualization.
      </div>
    )
  }

  return (
    <div style={{ padding: 12, overflow: 'auto', height: '100%' }}>
      {cards.map(({ name, type, rawVal, items }) => {
        if (type === 'tree') {
          const tree = tryExtractTree(rawVal)
          return (
            <Card key={name} name={name} type="Binary Tree (3D)">
              <TreeViz3D tree={tree} />
            </Card>
          )
        }
        if (type === 'graph') {
          const graph = tryExtractGraph(rawVal)
          return (
            <Card key={name} name={name} type="Graph (3D)">
              <GraphViz3D graph={graph} />
            </Card>
          )
        }
        if (type === 'sort') {
          const { swapIndices, compareIndices, sortedFrom } =
            getSortingContext(name, items, currentStep, dsaEvents)
          return (
            <Card key={name} name={name} type="Sorting (3D)">
              <ArrayViz3D
                items={items}
                swapIndices={swapIndices}
                compareIndices={compareIndices}
                sortedFrom={sortedFrom}
              />
            </Card>
          )
        }
        // Arrays, stacks, queues — show as 3D bars
        if (items) {
          return (
            <Card key={name} name={name} type={`${type} (3D)`}>
              <ArrayViz3D items={items} />
            </Card>
          )
        }
        return null
      })}

      {/* Memory view */}
      <Card name="memory" type="Memory Layout (3D)">
        <MemoryViz3D currentStep={currentStep} callStack={callStack} />
      </Card>
    </div>
  )
}

function Card({ name, type, children }) {
  return (
    <div style={{
      background: '#161b22',
      border: '1px solid #30363d',
      borderRadius: 8,
      marginBottom: 12,
      overflow: 'hidden',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 12px',
        borderBottom: '1px solid #30363d',
        background: '#0d1117',
      }}>
        <span style={{
          fontFamily: "'Fira Code', Consolas, monospace",
          fontSize: '0.82rem',
          color: '#79c0ff',
          fontWeight: 600,
        }}>{name}</span>
        <span style={{
          fontSize: '0.72rem',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: '#d2a8ff',
        }}>{type}</span>
      </div>
      {children}
    </div>
  )
}

export default Viz3DPanel

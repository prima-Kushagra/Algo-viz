import React from 'react'
import ArrayViz      from './ArrayViz'
import StackViz      from './StackViz'
import QueueViz      from './QueueViz'
import LinkedListViz from './LinkedListViz'
import SortViz       from './SortViz'
import { extractLists, detectType, getHighlight } from './engine/stateExtractor'
import { isSortTarget, getSortingContext }         from './engine/sortingContext'
import './Visualization.css'

const TYPE_LABEL = {
  sort:   'Sorting Array',
  array:  'Array',
  stack:  'Stack',
  queue:  'Queue',
  list:   'Linked List',
}

const TYPE_COLOR = {
  sort:  '#e3b341',
  array: '#d2a8ff',
  stack: '#58a6ff',
  queue: '#ffa657',
  list:  '#3fb950',
}

// Legend shown only for sort viz
function SortLegend() {
  return (
    <div className="sort-legend">
      <span className="sl-item" style={{ color: '#1f6feb' }}>▪ default</span>
      <span className="sl-item" style={{ color: '#e3b341' }}>▪ comparing</span>
      <span className="sl-item" style={{ color: '#d2a8ff' }}>▪ swapping</span>
      <span className="sl-item" style={{ color: '#3fb950' }}>▪ sorted</span>
    </div>
  )
}

function StructureCard({ name, type, items, currentStep, dsaEvents }) {
  let vizNode

  if (type === 'sort') {
    const { swapIndices, compareIndices, sortedFrom } =
      getSortingContext(name, items, currentStep, dsaEvents)
    vizNode = (
      <SortViz
        items={items}
        swapIndices={swapIndices}
        compareIndices={compareIndices}
        sortedFrom={sortedFrom}
      />
    )
  } else {
    const highlight = getHighlight(name, currentStep, dsaEvents)
    const VizMap = { array: ArrayViz, stack: StackViz, queue: QueueViz, list: LinkedListViz }
    const Comp   = VizMap[type] ?? ArrayViz
    vizNode = <Comp items={items} highlight={highlight} />
  }

  return (
    <div className="struct-card">
      <div className="struct-card-header">
        <span className="struct-var">{name}</span>
        <span className="struct-type" style={{ color: TYPE_COLOR[type] }}>
          {TYPE_LABEL[type]}
        </span>
        <span className="struct-len">[{items.length}]</span>
      </div>
      {type === 'sort' && <SortLegend />}
      <div className="struct-card-body">{vizNode}</div>
    </div>
  )
}

function Visualization({ currentStep, dsaEvents }) {
  const lists   = extractLists(currentStep?.variables)
  const entries = Object.entries(lists)

  return (
    <div className="viz-wrap">
      <div className="viz-header">
        <span className="viz-label">visualization</span>
        {currentStep && (
          <span className="viz-step-badge">
            step {currentStep.step} · L{currentStep.line}
          </span>
        )}
      </div>

      <div className="viz-body">
        {!currentStep && (
          <div className="viz-idle">
            <p>Select a trace step or DSA event</p>
            <p>to visualize data structures here.</p>
          </div>
        )}

        {currentStep && entries.length === 0 && (
          <div className="viz-idle"><p>No list variables at this step.</p></div>
        )}

        {entries.map(([name, items]) => {
          const type = isSortTarget(name, dsaEvents)
            ? 'sort'
            : detectType(name, dsaEvents)
          return (
            <StructureCard
              key={name}
              name={name}
              type={type}
              items={items}
              currentStep={currentStep}
              dsaEvents={dsaEvents}
            />
          )
        })}
      </div>
    </div>
  )
}

export default Visualization

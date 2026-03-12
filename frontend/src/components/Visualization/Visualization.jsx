import React from 'react'
import ArrayViz      from './ArrayViz'
import StackViz      from './StackViz'
import QueueViz      from './QueueViz'
import LinkedListViz from './LinkedListViz'
import { extractLists, detectType, getHighlight } from './engine/stateExtractor'
import './Visualization.css'

const TYPE_LABEL = {
  array:  'Array',
  stack:  'Stack',
  queue:  'Queue',
  list:   'Linked List',
}

const TYPE_COLOR = {
  array:  '#d2a8ff',
  stack:  '#58a6ff',
  queue:  '#ffa657',
  list:   '#3fb950',
}

function StructureCard({ name, type, items, highlight }) {
  const VizComponent = {
    array:  ArrayViz,
    stack:  StackViz,
    queue:  QueueViz,
    list:   LinkedListViz,
  }[type] ?? ArrayViz

  return (
    <div className="struct-card">
      <div className="struct-card-header">
        <span className="struct-var">{name}</span>
        <span className="struct-type" style={{ color: TYPE_COLOR[type] }}>
          {TYPE_LABEL[type]}
        </span>
        <span className="struct-len">[{items.length}]</span>
      </div>
      <div className="struct-card-body">
        <VizComponent items={items} highlight={highlight} />
      </div>
    </div>
  )
}

function Visualization({ currentStep, dsaEvents }) {
  const noStep = !currentStep

  const lists   = noStep ? {} : extractLists(currentStep.variables)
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
        {noStep && (
          <div className="viz-idle">
            <p>Select a trace step or DSA event</p>
            <p>to visualize data structures here.</p>
          </div>
        )}

        {!noStep && entries.length === 0 && (
          <div className="viz-idle">
            <p>No list variables at this step.</p>
          </div>
        )}

        {entries.map(([name, items]) => {
          const type      = detectType(name, dsaEvents)
          const highlight = getHighlight(name, currentStep, dsaEvents)
          return (
            <StructureCard
              key={name}
              name={name}
              type={type}
              items={items}
              highlight={highlight}
            />
          )
        })}
      </div>
    </div>
  )
}

export default Visualization

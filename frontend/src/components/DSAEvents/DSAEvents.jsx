import React from 'react'
import './DSAEvents.css'

const OP_META = {
  push:     { label: 'push',     color: '#3fb950' },
  pop:      { label: 'pop',      color: '#f85149' },
  enqueue:  { label: 'enqueue',  color: '#58a6ff' },
  dequeue:  { label: 'dequeue',  color: '#ffa657' },
  swap:     { label: 'swap',     color: '#d2a8ff' },
  insert:   { label: 'insert',   color: '#79c0ff' },
  remove:   { label: 'remove',   color: '#ff7b72' },
}

function formatValue(event) {
  if (event.operation === 'swap') {
    return `[${event.index1}] ↔ [${event.index2}]  (${JSON.stringify(event.value)})`
  }
  if (event.value !== null && event.value !== undefined) {
    return JSON.stringify(event.value)
  }
  return '—'
}

function DSAEvents({ events, onEventClick }) {
  if (events.length === 0) {
    return (
      <div className="dsa-empty">
        No DSA operations detected. Try using a list as a stack, queue, or array.
      </div>
    )
  }

  return (
    <div className="dsa-events">
      <div className="dsa-summary">
        {Object.entries(
          events.reduce((acc, e) => {
            acc[e.operation] = (acc[e.operation] || 0) + 1
            return acc
          }, {})
        ).map(([op, count]) => (
          <span
            key={op}
            className="dsa-badge"
            style={{ borderColor: OP_META[op]?.color ?? '#8b949e', color: OP_META[op]?.color ?? '#8b949e' }}
          >
            {op} × {count}
          </span>
        ))}
      </div>

      <div className="dsa-list">
        {events.map((e, i) => {
          const meta = OP_META[e.operation] ?? { label: e.operation, color: '#8b949e' }
          return (
            <div
              key={i}
              className="dsa-row"
              onClick={() => onEventClick?.(e)}
            >
              <span className="dsa-op" style={{ color: meta.color }}>
                {meta.label}
              </span>
              <span className="dsa-struct">{e.structure}</span>
              <span className="dsa-val">{formatValue(e)}</span>
              <span className="dsa-loc">step {e.step} · L{e.line}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default DSAEvents

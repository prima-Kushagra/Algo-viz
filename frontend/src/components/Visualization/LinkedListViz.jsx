import React from 'react'

const NODE_W  = 60
const NODE_H  = 36
const ARROW_W = 28
const TOP     = 20
const LEFT    = 16

function LinkedListViz({ items }) {
  if (items.length === 0) {
    return <div className="viz-component"><span className="viz-empty-msg">empty list</span></div>
  }

  const W = items.length * (NODE_W + ARROW_W) + LEFT * 2
  const H = TOP + NODE_H + 36

  return (
    <div className="viz-component">
      <svg width={W} height={H}>
        <defs>
          <marker id="arrow" markerWidth="8" markerHeight="8"
            refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L8,3 z" fill="#484f58" />
          </marker>
        </defs>

        {items.map((val, i) => {
          const x = LEFT + i * (NODE_W + ARROW_W)
          const isLast = i === items.length - 1
          const label = JSON.stringify(val)
          const display = label.length > 5 ? label.slice(0, 4) + '…' : label

          return (
            <g key={i}>
              {/* node box */}
              <rect x={x} y={TOP} width={NODE_W} height={NODE_H}
                rx={5} fill="#21262d" stroke="#30363d" strokeWidth={1.5} />

              {/* value */}
              <text x={x + NODE_W * 0.42} y={TOP + NODE_H / 2 + 5}
                textAnchor="middle" fill="#e6edf3"
                fontSize="12" fontFamily="'Fira Code', Consolas, monospace">
                {display}
              </text>

              {/* next pointer cell */}
              <rect x={x + NODE_W * 0.72} y={TOP + 4}
                width={NODE_W * 0.22} height={NODE_H - 8}
                rx={3} fill="#30363d" />

              {/* arrow to next node */}
              {!isLast && (
                <line
                  x1={x + NODE_W} y1={TOP + NODE_H / 2}
                  x2={x + NODE_W + ARROW_W - 2} y2={TOP + NODE_H / 2}
                  stroke="#484f58" strokeWidth={1.5}
                  markerEnd="url(#arrow)"
                />
              )}

              {/* null terminator on last node */}
              {isLast && (
                <text x={x + NODE_W + 6} y={TOP + NODE_H / 2 + 4}
                  fill="#484f58" fontSize="11"
                  fontFamily="'Fira Code', Consolas, monospace">
                  null
                </text>
              )}

              {/* index below */}
              <text x={x + NODE_W / 2} y={TOP + NODE_H + 16}
                textAnchor="middle" fill="#484f58"
                fontSize="10" fontFamily="'Fira Code', Consolas, monospace">
                [{i}]
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default LinkedListViz

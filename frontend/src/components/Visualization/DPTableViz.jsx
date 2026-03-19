import React, { useMemo } from 'react'

/**
 * DPTableViz — renders a DP table (1D or 2D) as a grid.
 *
 * Props:
 *   items       — the current dp array value (flat list or list-of-lists)
 *   vizEvents   — full viz_events array
 *   currentStep — current trace step object
 *   varName     — variable name (e.g. "dp")
 */

const CELL = 44
const GAP  = 2

function DPTableViz({ items, vizEvents, currentStep, varName }) {
  // Determine if 2D
  const is2D = Array.isArray(items[0])

  // Collect all dp_update events for this variable up to current step
  const { writtenCells, activeCell } = useMemo(() => {
    const written = new Set()
    let active = null
    const stepNum = currentStep?.step ?? -1

    for (const evt of vizEvents) {
      if (evt.type !== 'dp_update') continue
      if (evt.structure !== varName) continue
      if (evt.step > stepNum) break

      const idx = evt.payload?.index
      const row = evt.payload?.row
      const col = evt.payload?.col

      let key
      if (row != null && col != null) {
        key = `${row},${col}`
      } else if (idx != null) {
        key = `${idx}`
      } else {
        continue
      }

      written.add(key)
      if (evt.step === stepNum) {
        active = key
      }
    }

    return { writtenCells: written, activeCell: active }
  }, [vizEvents, currentStep, varName])

  if (is2D) {
    return <Table2D items={items} writtenCells={writtenCells} activeCell={activeCell} />
  }
  return <Table1D items={items} writtenCells={writtenCells} activeCell={activeCell} />
}

function Table1D({ items, writtenCells, activeCell }) {
  return (
    <div className="dp-table dp-table--1d">
      <div className="dp-row">
        {items.map((val, i) => {
          const key = `${i}`
          const isActive = activeCell === key
          const isWritten = writtenCells.has(key)
          return (
            <div
              key={i}
              className={`dp-cell ${isActive ? 'dp-cell--active' : ''} ${isWritten ? 'dp-cell--written' : ''}`}
              style={{ width: CELL, height: CELL }}
            >
              <span className="dp-cell-val">{formatVal(val)}</span>
              <span className="dp-cell-idx">{i}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Table2D({ items, writtenCells, activeCell }) {
  return (
    <div className="dp-table dp-table--2d">
      {items.map((row, ri) => (
        <div key={ri} className="dp-row">
          <span className="dp-row-idx">{ri}</span>
          {Array.isArray(row) && row.map((val, ci) => {
            const key = `${ri},${ci}`
            const isActive = activeCell === key
            const isWritten = writtenCells.has(key)
            return (
              <div
                key={ci}
                className={`dp-cell ${isActive ? 'dp-cell--active' : ''} ${isWritten ? 'dp-cell--written' : ''}`}
                style={{ width: CELL, height: CELL }}
              >
                <span className="dp-cell-val">{formatVal(val)}</span>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function formatVal(v) {
  if (v === null || v === undefined) return '–'
  if (typeof v === 'boolean') return v ? 'T' : 'F'
  const s = String(v)
  return s.length > 4 ? s.slice(0, 3) + '…' : s
}

export default DPTableViz

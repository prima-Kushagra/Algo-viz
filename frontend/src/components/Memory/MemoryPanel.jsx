import React from 'react'
import { extractMemoryModel } from './memoryExtractor'
import './MemoryPanel.css'

const TYPE_ICON = {
  list:    '[ ]',
  tuple:   '( )',
  dict:    '{ }',
  set:     '{ }',
  object:  'obj',
}

// ── Stack side ─────────────────────────────────────────────────────────── //

function StackFrame({ frame }) {
  return (
    <div className={`mem-frame ${frame.isTop ? 'top' : ''}`}>
      <div className="mem-frame-header">
        <span className="mem-frame-fn">{frame.name}</span>
        {frame.line != null && (
          <span className="mem-frame-line">L{frame.line}</span>
        )}
      </div>

      {frame.vars.length === 0 ? (
        <div className="mem-frame-empty">no variables</div>
      ) : (
        <div className="mem-var-list">
          {frame.vars.map(v => (
            <div key={v.name} className="mem-var">
              <span className="mv-name">{v.name}</span>
              <span className="mv-eq">=</span>

              {v.kind === 'primitive' ? (
                <span className="mv-val">{v.value}</span>
              ) : (
                <span className="mv-ref" style={{ color: v.color, borderColor: v.color }}>
                  <span className="mv-ref-arrow">→</span>
                  <span className="mv-ref-id">{v.refId}</span>
                  <span className="mv-ref-type">{TYPE_ICON[v.typeLabel] ?? v.typeLabel}</span>
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Heap side ──────────────────────────────────────────────────────────── //

function HeapObject({ obj }) {
  return (
    <div className="heap-obj" style={{ borderColor: obj.color }}>
      <div className="heap-obj-header" style={{ background: obj.color + '22' }}>
        <span className="heap-id" style={{ color: obj.color }}>{obj.id}</span>
        <span className="heap-type">{obj.cls ?? obj.type}</span>
      </div>
      <div className="heap-display">{obj.display}</div>
    </div>
  )
}

// ── Main panel ─────────────────────────────────────────────────────────── //

function MemoryPanel({ currentStep, callStack }) {
  if (!currentStep) {
    return (
      <div className="mem-idle">
        <p>Step through execution to inspect memory.</p>
      </div>
    )
  }

  const { frames, heap } = extractMemoryModel(
    currentStep.variables,
    callStack,
    currentStep.function,
    currentStep.line,
  )

  return (
    <div className="mem-panel">
      {/* ── Stack column ── */}
      <div className="mem-col mem-col-stack">
        <div className="mem-col-title">
          <span>Stack</span>
          <span className="mem-col-sub">frames: {frames.length}</span>
        </div>
        <div className="mem-col-body">
          {frames.map((f, i) => <StackFrame key={i} frame={f} />)}
          <div className="mem-stack-bottom">▼ bottom</div>
        </div>
      </div>

      {/* ── Divider ── */}
      <div className="mem-divider" />

      {/* ── Heap column ── */}
      <div className="mem-col mem-col-heap">
        <div className="mem-col-title">
          <span>Heap</span>
          <span className="mem-col-sub">objects: {heap.length}</span>
        </div>
        <div className="mem-col-body">
          {heap.length === 0 ? (
            <div className="mem-heap-empty">No heap objects at this step.</div>
          ) : (
            heap.map(obj => <HeapObject key={obj.id} obj={obj} />)
          )}
        </div>
      </div>
    </div>
  )
}

export default MemoryPanel

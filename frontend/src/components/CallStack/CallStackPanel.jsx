import React from 'react'
import './CallStackPanel.css'

function CallStackPanel({ frames }) {
  if (frames.length === 0) {
    return (
      <div className="callstack-wrap">
        <div className="callstack-empty">
          Call stack is empty — run code with recursive functions to see frames here.
        </div>
      </div>
    )
  }

  // Render top-of-stack first (reverse order)
  const reversed = [...frames].reverse()

  return (
    <div className="callstack-wrap">
      <div className="callstack-list">
        {reversed.map((frame, i) => (
          <div key={i} className={`callstack-frame ${i === 0 ? 'active' : ''}`}>
            <div className="frame-header">
              <span className="frame-depth">#{frames.length - i}</span>
              <span className="frame-fn">{frame.function}</span>
              <span className="frame-loc">L{frame.line}</span>
            </div>
            <div className="frame-vars">
              {Object.entries(frame.variables).length === 0 ? (
                <span className="frame-empty">no locals</span>
              ) : (
                Object.entries(frame.variables).slice(0, 6).map(([k, v]) => (
                  <span key={k} className="frame-var">
                    <span className="fv-name">{k}</span>
                    <span className="fv-eq">=</span>
                    <span className="fv-val">{JSON.stringify(v)}</span>
                  </span>
                ))
              )}
            </div>
          </div>
        ))}
        <div className="callstack-bottom">
          <span className="frame-bottom-label">─── bottom of stack ───</span>
        </div>
      </div>
    </div>
  )
}

export default CallStackPanel

import React, { useEffect, useRef, useState } from 'react'
import DSAEvents     from '../DSAEvents/DSAEvents'
import CallStackPanel from '../CallStack/CallStackPanel'
import './Console.css'

function Console({ output, traceSteps, dsaEvents, callStack, activeTab, onTabChange, onStepSelect, currentStepIndex }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    if (activeTab === 'console') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [output, activeTab])

  const handleDSAEventClick = (e) => {
    const step = traceSteps.find(s => s.step === e.step)
    if (step) onStepSelect(step)
  }

  return (
    <div className="console-wrap">
      <div className="console-header">
        <div className="console-tabs">
          <button
            className={`console-tab ${activeTab === 'console' ? 'active' : ''}`}
            onClick={() => onTabChange('console')}
          >
            console
          </button>
          <button
            className={`console-tab ${activeTab === 'trace' ? 'active' : ''}`}
            onClick={() => onTabChange('trace')}
          >
            trace {traceSteps.length > 0 && <span className="tab-badge">{traceSteps.length}</span>}
          </button>
          <button
            className={`console-tab ${activeTab === 'dsa' ? 'active' : ''}`}
            onClick={() => onTabChange('dsa')}
          >
            dsa events {dsaEvents.length > 0 && <span className="tab-badge tab-badge--dsa">{dsaEvents.length}</span>}
          </button>
          <button
            className={`console-tab ${activeTab === 'stack' ? 'active' : ''}`}
            onClick={() => onTabChange('stack')}
          >
            call stack {callStack?.length > 0 && <span className="tab-badge tab-badge--stack">{callStack.length}</span>}
          </button>
        </div>
      </div>

      {activeTab === 'console' && (
        <div className="console-body">
          {output.length === 0 ? (
            <span className="console-empty">Run code to see output here.</span>
          ) : (
            output.map((line, i) => (
              <div key={i} className={`console-line console-line--${line.type}`}>
                <span className="console-prefix">{line.type === 'error' ? '✖' : '›'}</span>
                <span className="console-text">{line.text}</span>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {activeTab === 'trace' && (
        <TracePanel steps={traceSteps} onStepSelect={onStepSelect} currentStepIndex={currentStepIndex} />
      )}

      {activeTab === 'dsa' && (
        <DSAEvents events={dsaEvents} onEventClick={handleDSAEventClick} />
      )}

      {activeTab === 'stack' && (
        <CallStackPanel frames={callStack ?? []} />
      )}
    </div>
  )
}

function TracePanel({ steps, onStepSelect, currentStepIndex }) {
  const activeRowRef = useRef(null)

  // Keep active row in view when slider/play changes the index
  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [currentStepIndex])

  const selectedStep = currentStepIndex >= 0 ? steps[currentStepIndex] : null

  return (
    <div className="trace-panel">
      <div className="trace-list">
        {steps.length === 0 ? (
          <span className="console-empty">No trace available. Run code first.</span>
        ) : (
          steps.map((s, idx) => (
            <div
              key={s.step}
              ref={idx === currentStepIndex ? activeRowRef : null}
              className={`trace-row trace-row--${s.event} ${idx === currentStepIndex ? 'selected' : ''}`}
              onClick={() => onStepSelect(s)}
            >
              <span className="trace-step">#{s.step}</span>
              <span className="trace-event">{s.event}</span>
              <span className="trace-line">L{s.line}</span>
              <span className="trace-fn">{s.function}</span>
            </div>
          ))
        )}
      </div>
      {selectedStep && (
        <div className="trace-vars">
          <div className="trace-vars-title">
            Step {selectedStep.step} · {selectedStep.event} · {selectedStep.function} · line {selectedStep.line}
          </div>
          {selectedStep.exception && (
            <div className="trace-exception">⚠ {selectedStep.exception}</div>
          )}
          {selectedStep.return_value !== null && selectedStep.return_value !== undefined && (
            <div className="trace-return">↩ return: {JSON.stringify(selectedStep.return_value)}</div>
          )}
          <div className="trace-vars-grid">
            {Object.keys(selectedStep.variables).length === 0 ? (
              <span className="trace-vars-empty">No local variables</span>
            ) : (
              Object.entries(selectedStep.variables).map(([k, v]) => (
                <React.Fragment key={k}>
                  <span className="var-name">{k}</span>
                  <span className="var-value">{JSON.stringify(v)}</span>
                </React.Fragment>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default Console

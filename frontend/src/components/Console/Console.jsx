import React, { useEffect, useRef, useState } from 'react'
import DSAEvents     from '../DSAEvents/DSAEvents'
import CallStackPanel from '../CallStack/CallStackPanel'
import './Console.css'

function Console({ output, traceSteps, dsaEvents, callStack, activeTab, onTabChange, onStepSelect, currentStepIndex, aiSummary, aiExplanations, isExplaining }) {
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
          <button
            className={`console-tab ${activeTab === 'ai' ? 'active' : ''}`}
            onClick={() => onTabChange('ai')}
          >
            AI {isExplaining && <span className="ai-spinner" />}
            {!isExplaining && aiSummary && <span className="tab-badge tab-badge--ai">✦</span>}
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

      {activeTab === 'ai' && (
        <AIPanel
          summary={aiSummary}
          explanations={aiExplanations}
          isLoading={isExplaining}
          traceSteps={traceSteps}
          currentStepIndex={currentStepIndex}
        />
      )}
    </div>
  )
}

const TRACE_WINDOW = 80   // rows shown either side of current step

function TracePanel({ steps, onStepSelect, currentStepIndex }) {
  const activeRowRef = useRef(null)

  // Keep active row in view when slider/play changes the index
  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [currentStepIndex])

  const selectedStep = currentStepIndex >= 0 ? steps[currentStepIndex] : null

  // Render only a window around the current step to avoid creating thousands of DOM nodes
  const winStart = Math.max(0, currentStepIndex - TRACE_WINDOW)
  const winEnd   = Math.min(steps.length - 1, currentStepIndex + TRACE_WINDOW)
  const visible  = steps.slice(winStart, winEnd + 1)
  const clipped  = steps.length > visible.length

  return (
    <div className="trace-panel">
      <div className="trace-list">
        {steps.length === 0 ? (
          <span className="console-empty">No trace available. Run code first.</span>
        ) : (
          <>
            {winStart > 0 && (
              <div className="trace-clip-note">… {winStart} steps above …</div>
            )}
            {visible.map((s, i) => {
              const idx = winStart + i
              return (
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
              )
            })}
            {winEnd < steps.length - 1 && (
              <div className="trace-clip-note">… {steps.length - 1 - winEnd} steps below …</div>
            )}
          </>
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

// ── AI explanation panel ────────────────────────────────────────────── //

function findNearestExplanation(explanations, stepIndex, traceSteps) {
  if (!explanations?.length) return null
  const currentStep = stepIndex >= 0 ? traceSteps[stepIndex]?.step : null
  if (currentStep == null) return explanations[0] ?? null

  let best = null
  for (const exp of explanations) {
    if (exp.step <= currentStep) {
      if (!best || exp.step > best.step) best = exp
    }
  }
  return best ?? explanations[0]
}

function AIPanel({ summary, explanations, isLoading, traceSteps, currentStepIndex }) {
  const current = findNearestExplanation(explanations, currentStepIndex, traceSteps)

  if (isLoading) {
    return (
      <div className="ai-panel">
        <div className="ai-loading">
          <span className="ai-loading-spinner" />
          <span>Claude is analyzing your algorithm…</span>
        </div>
      </div>
    )
  }

  if (!summary) {
    return (
      <div className="ai-panel">
        <div className="ai-empty">
          Run code to get an AI explanation of your algorithm.
        </div>
      </div>
    )
  }

  return (
    <div className="ai-panel">
      <div className="ai-summary-block">
        <div className="ai-section-label">Algorithm Overview</div>
        <p className="ai-summary-text">{summary}</p>
      </div>

      {current && (
        <div className="ai-step-block">
          <div className="ai-section-label">
            Step {current.step} explanation
          </div>
          <p className="ai-step-text">{current.text}</p>
        </div>
      )}

      {explanations.length > 0 && (
        <div className="ai-all-block">
          <div className="ai-section-label">All step explanations</div>
          <div className="ai-steps-list">
            {explanations.map(exp => (
              <div
                key={exp.step}
                className={`ai-step-row ${current?.step === exp.step ? 'active' : ''}`}
              >
                <span className="ai-step-num">#{exp.step}</span>
                <span className="ai-step-body">{exp.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Console

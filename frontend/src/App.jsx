import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import AppLayout      from './components/Layout/AppLayout'
import Editor         from './components/Editor/Editor'
import Visualization  from './components/Visualization/Visualization'
import Console        from './components/Console/Console'
import Toolbar        from './components/Toolbar/Toolbar'
import StepControls   from './components/StepControls/StepControls'
import { getCallStackAtIndex, detectRecursiveFns } from './components/Visualization/engine/recursionEngine'
import { executeCode, traceCode } from './services/api'
import './App.css'

const DEFAULT_CODE = `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr

result = bubble_sort([5, 3, 8, 1, 9])
print(result)
`

function App() {
  const [code, setCode]               = useState(DEFAULT_CODE)
  const [language, setLanguage]       = useState('python')
  const [consoleOutput, setConsoleOutput] = useState([])
  const [isRunning, setIsRunning]     = useState(false)
  const [traceSteps, setTraceSteps]   = useState([])
  const [dsaEvents, setDsaEvents]     = useState([])
  const [activeTab, setActiveTab]     = useState('console')

  // Step playback state
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [isPlaying, setIsPlaying]       = useState(false)
  const [speedMs, setSpeedMs]           = useState(500)
  const playTimer = useRef(null)

  // Derived from currentIndex
  const currentStep = currentIndex >= 0 ? traceSteps[currentIndex] : null

  // ── auto-play ──────────────────────────────────────────────────────── //
  useEffect(() => {
    if (!isPlaying) {
      clearInterval(playTimer.current)
      return
    }
    playTimer.current = setInterval(() => {
      setCurrentIndex(prev => {
        if (prev >= traceSteps.length - 1) {
          setIsPlaying(false)
          return prev
        }
        return prev + 1
      })
    }, speedMs)
    return () => clearInterval(playTimer.current)
  }, [isPlaying, speedMs, traceSteps.length])

  // Sync editor highlight whenever index changes
  const highlightLine = currentStep?.line ?? null

  // ── handlers ──────────────────────────────────────────────────────── //
  const goToIndex = useCallback((idx) => {
    const clamped = Math.max(0, Math.min(idx, traceSteps.length - 1))
    setCurrentIndex(clamped)
    setIsPlaying(false)
  }, [traceSteps.length])

  // Console/trace tab click
  const handleStepSelect = useCallback((step) => {
    const idx = traceSteps.findIndex(s => s.step === step.step)
    if (idx !== -1) setCurrentIndex(idx)
    setIsPlaying(false)
  }, [traceSteps])

  const handleRun = async () => {
    setIsRunning(true)
    setIsPlaying(false)
    clearInterval(playTimer.current)
    setConsoleOutput([{ type: 'info', text: '▶ Running...' }])
    setTraceSteps([])
    setDsaEvents([])
    setCurrentIndex(-1)

    try {
      const [execRes, traceRes] = await Promise.all([
        executeCode(code, language),
        traceCode(code, language),
      ])

      const lines = []
      if (execRes.data.output) {
        lines.push(
          ...execRes.data.output.split('\n').filter(Boolean)
            .map(t => ({ type: 'output', text: t }))
        )
      }
      if (execRes.data.error) {
        lines.push(
          ...execRes.data.error.split('\n').filter(Boolean)
            .map(t => ({ type: 'error', text: t }))
        )
      }
      if (lines.length === 0) lines.push({ type: 'info', text: 'No output.' })
      lines.push({
        type: execRes.data.exit_code === 0 ? 'info' : 'error',
        text: `Process exited with code ${execRes.data.exit_code}`,
      })
      setConsoleOutput(lines)

      const steps = traceRes.data.steps ?? []
      const events = traceRes.data.dsa_events ?? []

      setTraceSteps(steps)
      setDsaEvents(events)

      if (steps.length > 0) {
        setCurrentIndex(0)
        if (events.length > 0) setActiveTab('dsa')
        else if (detectRecursiveFns(steps).length > 0) setActiveTab('stack')
        else setActiveTab('trace')
      }
    } catch (err) {
      const msg = err.response?.data?.detail ?? err.message
      setConsoleOutput([{ type: 'error', text: msg }])
    } finally {
      setIsRunning(false)
    }
  }

  const handleLoadPreset = (presetCode) => {
    handleClear()
    setCode(presetCode)
  }

  const handleClear = () => {
    setIsPlaying(false)
    clearInterval(playTimer.current)
    setConsoleOutput([])
    setTraceSteps([])
    setDsaEvents([])
    setCurrentIndex(-1)
  }

  return (
    <div className="app">
      <Toolbar
        language={language}
        onLanguageChange={setLanguage}
        onRun={handleRun}
        onClear={handleClear}
        isRunning={isRunning}
        onLoadPreset={handleLoadPreset}
      />
      <AppLayout
        editor={
          <Editor
            code={code}
            language={language}
            onChange={setCode}
            highlightLine={highlightLine}
          />
        }
        visualization={
          <Visualization
            currentStep={currentStep}
            dsaEvents={dsaEvents}
            traceSteps={traceSteps}
            callStack={currentIndex >= 0 ? getCallStackAtIndex(traceSteps, currentIndex) : []}
          />
        }
        stepControls={
          <StepControls
            total={traceSteps.length}
            currentIndex={currentIndex}
            isPlaying={isPlaying}
            speedMs={speedMs}
            onFirst={() => goToIndex(0)}
            onPrev={() => goToIndex(currentIndex - 1)}
            onNext={() => goToIndex(currentIndex + 1)}
            onLast={() => goToIndex(traceSteps.length - 1)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onSeek={goToIndex}
            onSpeedChange={setSpeedMs}
          />
        }
        console={
          <Console
            output={consoleOutput}
            traceSteps={traceSteps}
            dsaEvents={dsaEvents}
            callStack={currentIndex >= 0 ? getCallStackAtIndex(traceSteps, currentIndex) : []}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onStepSelect={handleStepSelect}
            currentStepIndex={currentIndex}
          />
        }
      />
    </div>
  )
}

export default App

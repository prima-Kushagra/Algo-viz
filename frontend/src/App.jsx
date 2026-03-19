import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import AppLayout      from './components/Layout/AppLayout'
import Editor         from './components/Editor/Editor'
import Visualization  from './components/Visualization/Visualization'
import Console        from './components/Console/Console'
import Toolbar        from './components/Toolbar/Toolbar'
import StepControls   from './components/StepControls/StepControls'
import ErrorBoundary  from './components/ErrorBoundary/ErrorBoundary'
import { getCallStackAtIndex, detectRecursiveFns } from './components/Visualization/engine/recursionEngine'
import { executeCode, traceCode, explainCode } from './services/api'
import './App.css'

const DEFAULT_CODE = {
  python: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr

result = bubble_sort([5, 3, 8, 1, 9])
print(result)
`,
  java: `import java.util.Arrays;

public class Main {
    static void bubbleSort(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n - 1; i++) {
            for (int j = 0; j < n - i - 1; j++) {
                if (arr[j] > arr[j + 1]) {
                    int tmp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = tmp;
                }
            }
        }
    }

    public static void main(String[] args) {
        int[] arr = {5, 3, 8, 1, 9};
        bubbleSort(arr);
        System.out.println(Arrays.toString(arr));
    }
}
`,
  cpp: `#include <iostream>
#include <vector>
using namespace std;

void bubbleSort(vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                swap(arr[j], arr[j + 1]);
            }
        }
    }
}

int main() {
    vector<int> arr = {5, 3, 8, 1, 9};
    bubbleSort(arr);
    for (int x : arr) cout << x << " ";
    cout << endl;
    return 0;
}
`,
}

function App() {
  const [code, setCode]               = useState(DEFAULT_CODE.python)
  const [language, setLanguage]       = useState('python')
  const [consoleOutput, setConsoleOutput] = useState([])
  const [isRunning, setIsRunning]     = useState(false)
  const [traceSteps, setTraceSteps]   = useState([])
  const [dsaEvents, setDsaEvents]     = useState([])
  const [codeEvents, setCodeEvents]   = useState([])
  const [vizEvents, setVizEvents]     = useState([])
  const [activeTab, setActiveTab]     = useState('console')
  const [aiSummary, setAiSummary]     = useState('')
  const [aiExplanations, setAiExplanations] = useState([])
  const [isExplaining, setIsExplaining]     = useState(false)

  // Step playback state
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [isPlaying, setIsPlaying]       = useState(false)
  const [speedMs, setSpeedMs]           = useState(500)
  const [breakpoints, setBreakpoints]   = useState(new Set())
  const playTimer = useRef(null)

  // Derived from currentIndex
  const currentStep = currentIndex >= 0 ? traceSteps[currentIndex] : null

  const handleToggleBreakpoint = useCallback((line) => {
    setBreakpoints(prev => {
      const next = new Set(prev)
      if (next.has(line)) next.delete(line)
      else next.add(line)
      return next
    })
  }, [])

  // ── auto-play (with breakpoint pause) ─────────────────────────────── //
  useEffect(() => {
    if (!isPlaying) {
      clearInterval(playTimer.current)
      return
    }
    playTimer.current = setInterval(() => {
      setCurrentIndex(prev => {
        const next = prev + 1
        if (next >= traceSteps.length) {
          setIsPlaying(false)
          return prev
        }
        // Pause on breakpoint
        const nextStep = traceSteps[next]
        if (nextStep && breakpoints.size > 0 && breakpoints.has(nextStep.line)) {
          setIsPlaying(false)
        }
        return next
      })
    }, speedMs)
    return () => clearInterval(playTimer.current)
  }, [isPlaying, speedMs, traceSteps.length, traceSteps, breakpoints])

  // Sync editor highlight whenever index changes
  const highlightLine = currentStep?.line ?? null

  // Memoized call stack — computed once per index change, shared by both consumers
  const callStack = useMemo(
    () => currentIndex >= 0 ? getCallStackAtIndex(traceSteps, currentIndex) : [],
    [traceSteps, currentIndex]
  )

  // ── keyboard shortcuts ────────────────────────────────────────────── //
  useEffect(() => {
    const onKeyDown = (e) => {
      const ctrl = e.ctrlKey || e.metaKey
      if (ctrl && e.key === 'Enter') {
        e.preventDefault()
        if (!isRunning) handleRun()
      }
      if (ctrl && e.key === 'l') {
        e.preventDefault()
        handleClear()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning])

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
    setCodeEvents([])
    setVizEvents([])
    setCurrentIndex(-1)
    setAiSummary('')
    setAiExplanations([])
    setIsExplaining(false)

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
      if (language !== 'python' && language !== 'java') {
        lines.push({ type: 'info', text: 'ℹ Step-by-step tracing is available for Python and Java.' })
      }
      setConsoleOutput(lines)

      const steps = traceRes.data.steps ?? []
      const events = traceRes.data.dsa_events ?? []
      const codeEvts = traceRes.data.code_events ?? []
      const vizEvts = traceRes.data.viz_events ?? []

      setTraceSteps(steps)
      setDsaEvents(events)
      setCodeEvents(codeEvts)
      setVizEvents(vizEvts)

      if (steps.length > 0) {
        setCurrentIndex(0)
        if (events.length > 0) setActiveTab('dsa')
        else if (detectRecursiveFns(steps).length > 0) setActiveTab('stack')
        else setActiveTab('trace')

        // Fire explain request in background — does not block UI
        setIsExplaining(true)
        explainCode(code, steps, events, vizEvts, codeEvts)
          .then(res => {
            setAiSummary(res.data.summary ?? '')
            setAiExplanations(res.data.explanations ?? [])
          })
          .catch(() => {})
          .finally(() => setIsExplaining(false))
      }
    } catch (err) {
      const msg = err.response?.data?.detail ?? err.message
      setConsoleOutput([{ type: 'error', text: msg }])
    } finally {
      setIsRunning(false)
    }
  }

  const handleLanguageChange = (lang) => {
    setLanguage(lang)
    handleClear()
    setCode(DEFAULT_CODE[lang] ?? '')
  }

  const handleLoadPreset = (presetCode) => {
    handleClear()
    setCode(presetCode)
  }

  // ── Share: encode code + language in URL hash ───────────────────────── //
  const handleShare = useCallback(() => {
    try {
      const payload = JSON.stringify({ code, language })
      const encoded = btoa(unescape(encodeURIComponent(payload)))
      const url = `${window.location.origin}${window.location.pathname}#code=${encoded}`
      navigator.clipboard.writeText(url).then(() => {
        setConsoleOutput(prev => [...prev, { type: 'info', text: 'Shareable link copied to clipboard!' }])
      }).catch(() => {
        // Fallback: show in console
        setConsoleOutput(prev => [...prev, { type: 'info', text: `Share URL: ${url}` }])
      })
    } catch {
      setConsoleOutput(prev => [...prev, { type: 'error', text: 'Failed to generate share link.' }])
    }
  }, [code, language])

  // ── Export: capture visualization panel as SVG or HTML snapshot ────── //
  const handleExport = useCallback(() => {
    const vizBody = document.querySelector('.viz-body')
    if (!vizBody) {
      setConsoleOutput(prev => [...prev, { type: 'error', text: 'No visualization to export.' }])
      return
    }
    // Try SVGs first (sorting bars, graph, tree, etc.)
    const svgs = vizBody.querySelectorAll('svg')
    if (svgs.length > 0) {
      const svg = svgs[0]
      const svgData = new XMLSerializer().serializeToString(svg)
      const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `dsa-viz-${Date.now()}.svg`
      a.click()
      URL.revokeObjectURL(url)
      setConsoleOutput(prev => [...prev, { type: 'info', text: 'Visualization exported as SVG.' }])
      return
    }
    // Fallback: export the viz panel HTML (for DP tables, etc.)
    const html = vizBody.innerHTML
    const blob = new Blob([`<html><body style="background:#0d1117;color:#e6edf3;font-family:monospace">${html}</body></html>`],
      { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dsa-viz-${Date.now()}.html`
    a.click()
    URL.revokeObjectURL(url)
    setConsoleOutput(prev => [...prev, { type: 'info', text: 'Visualization exported as HTML.' }])
  }, [])

  // ── Load from URL hash on mount ─────────────────────────────────────── //
  useEffect(() => {
    const hash = window.location.hash
    if (hash.startsWith('#code=')) {
      try {
        const encoded = hash.slice(6)
        const payload = JSON.parse(decodeURIComponent(escape(atob(encoded))))
        if (payload.code) setCode(payload.code)
        if (payload.language) setLanguage(payload.language)
        window.location.hash = ''
      } catch { /* ignore malformed hash */ }
    }
  }, [])

  const handleClear = () => {
    setIsPlaying(false)
    clearInterval(playTimer.current)
    setConsoleOutput([])
    setTraceSteps([])
    setDsaEvents([])
    setCodeEvents([])
    setVizEvents([])
    setCurrentIndex(-1)
    setAiSummary('')
    setAiExplanations([])
    setIsExplaining(false)
  }

  return (
    <div className="app">
      <Toolbar
        language={language}
        onLanguageChange={handleLanguageChange}
        onRun={handleRun}
        onClear={handleClear}
        isRunning={isRunning}
        onLoadPreset={handleLoadPreset}
        onShare={handleShare}
        onExport={handleExport}
      />
      <AppLayout
        editor={
          <Editor
            code={code}
            language={language}
            onChange={setCode}
            highlightLine={highlightLine}
            breakpoints={breakpoints}
            onToggleBreakpoint={handleToggleBreakpoint}
          />
        }
        visualization={
          <ErrorBoundary>
            <Visualization
              currentStep={currentStep}
              dsaEvents={dsaEvents}
              codeEvents={codeEvents}
              vizEvents={vizEvents}
              traceSteps={traceSteps}
              callStack={callStack}
              language={language}
            />
          </ErrorBoundary>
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
            explanation={
              currentStep
                ? (aiExplanations.find(e => e.step === currentStep.step)
                   ?? aiExplanations.reduce((best, e) =>
                        e.step <= currentStep.step && (!best || e.step > best.step) ? e : best
                      , null)
                  )?.text ?? null
                : null
            }
          />
        }
        console={
          <Console
            output={consoleOutput}
            traceSteps={traceSteps}
            dsaEvents={dsaEvents}
            callStack={callStack}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onStepSelect={handleStepSelect}
            currentStepIndex={currentIndex}
            aiSummary={aiSummary}
            aiExplanations={aiExplanations}
            isExplaining={isExplaining}
          />
        }
      />
    </div>
  )
}

export default App

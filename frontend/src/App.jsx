import React, { useState } from 'react'
import AppLayout from './components/Layout/AppLayout'
import Editor from './components/Editor/Editor'
import Visualization from './components/Visualization/Visualization'
import Console from './components/Console/Console'
import Toolbar from './components/Toolbar/Toolbar'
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
  const [code, setCode] = useState(DEFAULT_CODE)
  const [language, setLanguage] = useState('python')
  const [consoleOutput, setConsoleOutput] = useState([])
  const [isRunning, setIsRunning] = useState(false)
  const [traceSteps, setTraceSteps] = useState([])
  const [dsaEvents, setDsaEvents] = useState([])
  const [activeTab, setActiveTab] = useState('console')
  const [highlightLine, setHighlightLine] = useState(null)
  const [currentStep, setCurrentStep] = useState(null)

  const handleRun = async () => {
    setIsRunning(true)
    setConsoleOutput([{ type: 'info', text: '▶ Running...' }])
    setTraceSteps([])
    setDsaEvents([])
    setHighlightLine(null)
    setCurrentStep(null)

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

      if (traceRes.data.steps?.length) setTraceSteps(traceRes.data.steps)

      if (traceRes.data.dsa_events?.length) {
        setDsaEvents(traceRes.data.dsa_events)
        setActiveTab('dsa')
      } else if (traceRes.data.steps?.length) {
        setActiveTab('trace')
      }
    } catch (err) {
      const msg = err.response?.data?.detail ?? err.message
      setConsoleOutput([{ type: 'error', text: msg }])
    } finally {
      setIsRunning(false)
    }
  }

  const handleClear = () => {
    setConsoleOutput([])
    setTraceSteps([])
    setDsaEvents([])
    setHighlightLine(null)
    setCurrentStep(null)
  }

  const handleStepSelect = (step) => {
    setHighlightLine(step.line)
    setCurrentStep(step)
  }

  return (
    <div className="app">
      <Toolbar
        language={language}
        onLanguageChange={setLanguage}
        onRun={handleRun}
        onClear={handleClear}
        isRunning={isRunning}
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
          />
        }
        console={
          <Console
            output={consoleOutput}
            traceSteps={traceSteps}
            dsaEvents={dsaEvents}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onStepSelect={handleStepSelect}
          />
        }
      />
    </div>
  )
}

export default App

import React, { useState } from 'react'
import AppLayout from './components/Layout/AppLayout'
import Editor from './components/Editor/Editor'
import Visualization from './components/Visualization/Visualization'
import Console from './components/Console/Console'
import Toolbar from './components/Toolbar/Toolbar'
import { executeCode } from './services/api'
import './App.css'

const DEFAULT_CODE = `# Write your algorithm here
def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr

result = bubble_sort([64, 34, 25, 12, 22, 11, 90])
print(result)
`

function App() {
  const [code, setCode] = useState(DEFAULT_CODE)
  const [language, setLanguage] = useState('python')
  const [consoleOutput, setConsoleOutput] = useState([])
  const [isRunning, setIsRunning] = useState(false)

  const handleRun = async () => {
    setIsRunning(true)
    setConsoleOutput([{ type: 'info', text: '▶ Running...' }])
    try {
      const { data } = await executeCode(code, language)
      const lines = []
      if (data.output) {
        lines.push(
          ...data.output
            .split('\n')
            .filter(Boolean)
            .map(t => ({ type: 'output', text: t }))
        )
      }
      if (data.error) {
        lines.push(...data.error.split('\n').filter(Boolean).map(t => ({ type: 'error', text: t })))
      }
      if (lines.length === 0) {
        lines.push({ type: 'info', text: 'No output.' })
      }
      lines.push({
        type: data.exit_code === 0 ? 'info' : 'error',
        text: `Process exited with code ${data.exit_code}`,
      })
      setConsoleOutput(lines)
    } catch (err) {
      const msg = err.response?.data?.detail ?? err.message
      setConsoleOutput([{ type: 'error', text: msg }])
    } finally {
      setIsRunning(false)
    }
  }

  const handleClear = () => setConsoleOutput([])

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
        editor={<Editor code={code} language={language} onChange={setCode} />}
        visualization={<Visualization />}
        console={<Console output={consoleOutput} />}
      />
    </div>
  )
}

export default App

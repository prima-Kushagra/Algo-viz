import React from 'react'
import './Toolbar.css'

const LANGUAGES = [
  { value: 'python', label: 'Python' },
]

function Toolbar({ language, onLanguageChange, onRun, onClear, isRunning }) {
  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <span className="toolbar-brand">DSA Visualizer</span>
      </div>
      <div className="toolbar-center">
        <select
          className="lang-select"
          value={language}
          onChange={e => onLanguageChange(e.target.value)}
        >
          {LANGUAGES.map(l => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
        <button
          className="btn btn-run"
          onClick={onRun}
          disabled={isRunning}
        >
          {isRunning ? '⏳ Running…' : '▶ Run'}
        </button>
        <button className="btn btn-clear" onClick={onClear}>
          Clear
        </button>
      </div>
      <div className="toolbar-right" />
    </div>
  )
}

export default Toolbar

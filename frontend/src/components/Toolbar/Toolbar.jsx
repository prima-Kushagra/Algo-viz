import React from 'react'
import { PRESETS } from './presets'
import './Toolbar.css'

const LANGUAGES = [
  { value: 'python', label: 'Python' },
]

function Toolbar({ language, onLanguageChange, onRun, onClear, isRunning, onLoadPreset }) {
  const handlePreset = (e) => {
    const idx = Number(e.target.value)
    if (!isNaN(idx) && PRESETS[idx] && !PRESETS[idx].disabled) {
      onLoadPreset(PRESETS[idx].code)
    }
    e.target.value = ''   // reset so same preset can be re-selected
  }

  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <span className="toolbar-brand">DSA Visualizer</span>
      </div>

      <div className="toolbar-center">
        {/* presets */}
        <select className="lang-select preset-select" defaultValue="" onChange={handlePreset}>
          <option value="" disabled>Examples…</option>
          {PRESETS.map((p, i) => (
            <option key={i} value={i} disabled={p.disabled}>{p.label}</option>
          ))}
        </select>

        {/* language */}
        <select
          className="lang-select"
          value={language}
          onChange={e => onLanguageChange(e.target.value)}
        >
          {LANGUAGES.map(l => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>

        <button className="btn btn-run" onClick={onRun} disabled={isRunning}>
          {isRunning ? '⏳ Running…' : '▶ Run'}
        </button>
        <button className="btn btn-clear" onClick={onClear}>Clear</button>
      </div>

      <div className="toolbar-right" />
    </div>
  )
}

export default Toolbar

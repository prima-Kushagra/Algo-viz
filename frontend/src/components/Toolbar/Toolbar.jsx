import React from 'react'
import { PRESETS } from './presets'
import './Toolbar.css'

const LANGUAGES = [
  { value: 'python', label: 'Python' },
  { value: 'java',   label: 'Java'   },
  { value: 'cpp',    label: 'C++'    },
]

function Toolbar({ language, onLanguageChange, onRun, onClear, isRunning, onLoadPreset, onShare, onExport }) {
  // Only show presets that match the active language (or have no lang tag)
  const visiblePresets = PRESETS.filter(p => !p.lang || p.lang === language)

  const handlePreset = (e) => {
    const idx = Number(e.target.value)
    if (!isNaN(idx) && visiblePresets[idx] && !visiblePresets[idx].disabled) {
      onLoadPreset(visiblePresets[idx].code)
    }
    e.target.value = ''
  }

  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <span className="toolbar-brand">DSA Visualizer</span>
      </div>

      <div className="toolbar-center">
        {/* presets — filtered by current language */}
        <select className="lang-select preset-select" defaultValue="" onChange={handlePreset}>
          <option value="" disabled>Examples…</option>
          {visiblePresets.map((p, i) => (
            <option key={i} value={i} disabled={p.disabled}>{p.label}</option>
          ))}
        </select>

        {/* language switcher */}
        <select
          className="lang-select"
          value={language}
          onChange={e => onLanguageChange(e.target.value)}
        >
          {LANGUAGES.map(l => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>

        <button className="btn btn-run" onClick={onRun} disabled={isRunning} title="Run  Ctrl+Enter">
          {isRunning ? '⏳ Running…' : '▶ Run'}
        </button>
        <button className="btn btn-clear" onClick={onClear} title="Clear  Ctrl+L">Clear</button>
      </div>

      <div className="toolbar-right">
        <button className="btn btn-share" onClick={onShare} title="Copy shareable link">Share</button>
        <button className="btn btn-export" onClick={onExport} title="Export visualization as PNG">Export</button>
      </div>
    </div>
  )
}

export default Toolbar

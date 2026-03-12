import React from 'react'
import './AppLayout.css'

function AppLayout({ editor, visualization, console: consolePanel, stepControls }) {
  return (
    <div className="app-layout">
      <div className="panel-row">
        <div className="panel panel-editor">{editor}</div>
        <div className="panel panel-visualization">{visualization}</div>
      </div>
      {stepControls}
      <div className="panel panel-console">{consolePanel}</div>
    </div>
  )
}

export default AppLayout

import React, { useState, useRef, useCallback, useEffect } from 'react'
import './AppLayout.css'

// ── Drag handle between two panels ──────────────────────────────────────── //

function VerticalDivider({ onDrag }) {
  const dragging = useRef(false)

  const onMouseDown = useCallback((e) => {
    e.preventDefault()
    dragging.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  useEffect(() => {
    const onMove = (e) => { if (dragging.current) onDrag(e.clientX) }
    const onUp   = () => {
      if (!dragging.current) return
      dragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',   onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup',   onUp)
    }
  }, [onDrag])

  return <div className="divider divider--vertical" onMouseDown={onMouseDown} />
}

function HorizontalDivider({ onDrag }) {
  const dragging = useRef(false)

  const onMouseDown = useCallback((e) => {
    e.preventDefault()
    dragging.current = true
    document.body.style.cursor = 'row-resize'
    document.body.style.userSelect = 'none'
  }, [])

  useEffect(() => {
    const onMove = (e) => { if (dragging.current) onDrag(e.clientY) }
    const onUp   = () => {
      if (!dragging.current) return
      dragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',   onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup',   onUp)
    }
  }, [onDrag])

  return <div className="divider divider--horizontal" onMouseDown={onMouseDown} />
}

// ── Layout ───────────────────────────────────────────────────────────────── //

function AppLayout({ editor, visualization, console: consolePanel, stepControls }) {
  const layoutRef  = useRef(null)
  const [editorPct, setEditorPct] = useState(58)   // % of panel-row width
  const [consoleH,  setConsoleH]  = useState(200)  // px

  const handleVerticalDrag = useCallback((clientX) => {
    if (!layoutRef.current) return
    const rect = layoutRef.current.getBoundingClientRect()
    const pct  = ((clientX - rect.left) / rect.width) * 100
    setEditorPct(Math.min(80, Math.max(25, pct)))
  }, [])

  const handleHorizontalDrag = useCallback((clientY) => {
    if (!layoutRef.current) return
    const rect       = layoutRef.current.getBoundingClientRect()
    const fromBottom = rect.bottom - clientY
    setConsoleH(Math.min(500, Math.max(80, fromBottom)))
  }, [])

  return (
    <div className="app-layout" ref={layoutRef}>
      <div className="panel-row">
        <div className="panel panel-editor" style={{ width: `${editorPct}%` }}>
          {editor}
        </div>
        <VerticalDivider onDrag={handleVerticalDrag} />
        <div className="panel panel-visualization" style={{ width: `${100 - editorPct}%` }}>
          {visualization}
        </div>
      </div>
      {stepControls}
      <HorizontalDivider onDrag={handleHorizontalDrag} />
      <div className="panel panel-console" style={{ height: consoleH }}>
        {consolePanel}
      </div>
    </div>
  )
}

export default AppLayout

import React, { useRef, useEffect } from 'react'
import MonacoEditor from '@monaco-editor/react'
import './Editor.css'

const MONACO_OPTIONS = {
  fontSize: 14,
  fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
  fontLigatures: true,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  lineNumbers: 'on',
  glyphMargin: true,
  folding: true,
  wordWrap: 'on',
  automaticLayout: true,
  tabSize: 4,
  insertSpaces: true,
  renderLineHighlight: 'line',
  scrollbar: {
    verticalScrollbarSize: 6,
    horizontalScrollbarSize: 6,
  },
}

// Monaco uses 'cpp' for C++ — map our internal IDs just in case
const MONACO_LANG = { cpp: 'cpp', java: 'java', python: 'python' }

function Editor({ code, language, onChange, highlightLine, breakpoints, onToggleBreakpoint }) {
  const monacoLang = MONACO_LANG[language] ?? language
  const editorRef = useRef(null)
  const decorationsRef = useRef([])
  const bpDecorationsRef = useRef([])

  const handleMount = (editor, monaco) => {
    editorRef.current = editor

    // Listen for glyph margin clicks to toggle breakpoints
    editor.onMouseDown(e => {
      if (e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
        const line = e.target.position.lineNumber
        if (onToggleBreakpoint) onToggleBreakpoint(line)
      }
    })
  }

  // Update step-highlight decorations
  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [])

    if (highlightLine == null) return

    decorationsRef.current = editor.deltaDecorations([], [
      {
        range: {
          startLineNumber: highlightLine,
          startColumn: 1,
          endLineNumber: highlightLine,
          endColumn: 1,
        },
        options: {
          isWholeLine: true,
          className: 'trace-line-highlight',
          glyphMarginClassName: 'trace-line-glyph',
        },
      },
    ])

    editor.revealLineInCenter(highlightLine)
  }, [highlightLine])

  // Update breakpoint decorations
  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return

    const bpLines = Array.from(breakpoints || [])
    const decos = bpLines.map(line => ({
      range: {
        startLineNumber: line,
        startColumn: 1,
        endLineNumber: line,
        endColumn: 1,
      },
      options: {
        isWholeLine: true,
        className: 'breakpoint-line',
        glyphMarginClassName: 'breakpoint-glyph',
      },
    }))

    bpDecorationsRef.current = editor.deltaDecorations(bpDecorationsRef.current, decos)
  }, [breakpoints])

  return (
    <div className="editor-wrap">
      <div className="editor-header">
        <span className="editor-label">editor</span>
        <span className="editor-lang">{language === 'cpp' ? 'C++' : language}</span>
        {highlightLine && (
          <span className="editor-trace-badge">▶ line {highlightLine}</span>
        )}
      </div>
      <div className="editor-body">
        <MonacoEditor
          height="100%"
          language={monacoLang}
          value={code}
          theme="vs-dark"
          options={MONACO_OPTIONS}
          onChange={value => onChange(value ?? '')}
          onMount={handleMount}
        />
      </div>
    </div>
  )
}

export default Editor

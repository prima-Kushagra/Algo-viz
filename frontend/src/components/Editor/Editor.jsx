import React from 'react'
import MonacoEditor from '@monaco-editor/react'
import './Editor.css'

const MONACO_OPTIONS = {
  fontSize: 14,
  fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
  fontLigatures: true,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  lineNumbers: 'on',
  glyphMargin: false,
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

function Editor({ code, language, onChange }) {
  return (
    <div className="editor-wrap">
      <div className="editor-header">
        <span className="editor-label">editor</span>
        <span className="editor-lang">{language}</span>
      </div>
      <div className="editor-body">
        <MonacoEditor
          height="100%"
          language={language}
          value={code}
          theme="vs-dark"
          options={MONACO_OPTIONS}
          onChange={value => onChange(value ?? '')}
        />
      </div>
    </div>
  )
}

export default Editor

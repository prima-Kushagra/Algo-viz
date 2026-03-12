import React, { useEffect, useRef } from 'react'
import './Console.css'

function Console({ output }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [output])

  return (
    <div className="console-wrap">
      <div className="console-header">
        <span className="console-label">console</span>
        <span className="console-count">{output.length} line{output.length !== 1 ? 's' : ''}</span>
      </div>
      <div className="console-body">
        {output.length === 0 ? (
          <span className="console-empty">Run code to see output here.</span>
        ) : (
          output.map((line, i) => (
            <div key={i} className={`console-line console-line--${line.type}`}>
              <span className="console-prefix">{line.type === 'error' ? '✖' : '›'}</span>
              <span className="console-text">{line.text}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}

export default Console

import React from 'react'
import './StepControls.css'

const SPEEDS = [
  { label: '0.5×', ms: 1000 },
  { label: '1×',   ms: 500  },
  { label: '2×',   ms: 250  },
  { label: '4×',   ms: 125  },
]

function StepControls({
  total,
  currentIndex,
  isPlaying,
  speedMs,
  onFirst,
  onPrev,
  onNext,
  onLast,
  onPlay,
  onPause,
  onSeek,
  onSpeedChange,
  explanation,
}) {
  if (total === 0) return null

  const atStart = currentIndex <= 0
  const atEnd   = currentIndex >= total - 1
  const pct     = total > 1 ? (currentIndex / (total - 1)) * 100 : 0

  return (
    <div className="step-controls">
      {/* left: transport buttons */}
      <div className="sc-transport">
        <button className="sc-btn" onClick={onFirst}  disabled={atStart} title="First step">⏮</button>
        <button className="sc-btn" onClick={onPrev}   disabled={atStart} title="Previous">◀</button>

        {isPlaying
          ? <button className="sc-btn sc-btn--play active" onClick={onPause} title="Pause">⏸</button>
          : <button className="sc-btn sc-btn--play"        onClick={onPlay}  disabled={atEnd}  title="Play">▶</button>
        }

        <button className="sc-btn" onClick={onNext} disabled={atEnd}   title="Next">▶</button>
        <button className="sc-btn" onClick={onLast} disabled={atEnd}   title="Last step">⏭</button>
      </div>

      {/* centre: slider */}
      <div className="sc-slider-wrap">
        <span className="sc-counter">
          {currentIndex < 0 ? '–' : currentIndex + 1} / {total}
        </span>
        <div className="sc-track">
          <div className="sc-fill" style={{ width: `${pct}%` }} />
          <input
            type="range"
            className="sc-range"
            min={0}
            max={total - 1}
            value={currentIndex < 0 ? 0 : currentIndex}
            onChange={e => onSeek(Number(e.target.value))}
          />
        </div>
      </div>

      {/* right: speed */}
      <div className="sc-speed">
        {SPEEDS.map(s => (
          <button
            key={s.ms}
            className={`sc-speed-btn ${speedMs === s.ms ? 'active' : ''}`}
            onClick={() => onSpeedChange(s.ms)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* explanation bar */}
      {explanation && (
        <div className="sc-explanation">{explanation}</div>
      )}
    </div>
  )
}

export default StepControls

# DSA Visualizer

An interactive code editor that lets you write algorithms and watch them execute step-by-step with live data structure visualizations — built for students learning how algorithms work.

## Features

- **Step-by-step tracing** — Navigate every line of execution with a slider or transport controls
- **Data structure visualization** — Arrays, Stacks, Queues, Linked Lists, Binary Trees, Graphs
- **Sorting visualization** — Animated comparisons and swaps (Bubble Sort, Insertion Sort, etc.)
- **Recursion tree** — Visual call tree built live as recursion unfolds
- **Memory panel** — Stack frames and heap objects per execution step
- **DSA event log** — Push, pop, enqueue, dequeue, swap events timeline
- **AI explanation panel** — Algorithm summary and per-step explanations (rule-based placeholder; plug in your own LLM)
- **Multi-language execution** — Run Python, Java, and C++ code
- **Resizable panels** — Drag dividers to adjust editor/visualization split and console height
- **Keyboard shortcuts** — `Ctrl+Enter` to run, `Ctrl+L` to clear

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 18, Vite, Monaco Editor, D3.js|
| Backend  | Python 3, FastAPI, sys.settrace     |
| Execution| Subprocess sandbox (Python/Java/C++)|

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+
- Java JDK (optional — for Java execution)
- g++ (optional — for C++ execution)

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
python run.py
```

Backend runs at `http://localhost:8000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Keyboard Shortcuts

| Shortcut     | Action   |
|--------------|----------|
| Ctrl+Enter   | Run code |
| Ctrl+L       | Clear    |

## Project Structure

```
frontend/src/
  components/
    Editor/          Monaco Editor wrapper + line highlight
    Visualization/   D3 viz components + detection engine
      engine/        stateExtractor, sortingContext, treeExtractor, recursionEngine
    Console/         Output, trace, DSA events, call stack, AI tabs
    StepControls/    Playback transport + scrubber slider
    Toolbar/         Language switcher, example presets, run/clear
    Layout/          Resizable split-pane layout
    Memory/          Stack-frame / heap memory panel
    CallStack/       Call stack panel
    ErrorBoundary/   React error fallback

backend/app/
  api/
    execute.py       Run Python / Java / C++
    trace.py         Step-by-step tracer endpoint
    explain.py       Rule-based explanation engine (LLM placeholder)
  sandbox/
    executor.py      Subprocess sandbox for all languages
  tracer/
    tracer.py        sys.settrace-based execution tracer
    dsa_detector.py  DSA operation detection (push/pop/swap/insert…)
```

## Supported Languages

| Language | Execution | Step Tracing | Visualization |
|----------|-----------|--------------|---------------|
| Python   | ✅        | ✅           | ✅            |
| Java     | ✅        | —            | —             |
| C++      | ✅        | —            | —             |

## Adding a Real AI Explanation

Open `backend/app/api/explain.py` and replace the body of `_generate_explanations()` with a call to your preferred LLM. The function signature and return type are already stable — the rest of the app needs no changes.

## Development Phases

See `.claude/phase.md` for the full roadmap (Phases 0–15).

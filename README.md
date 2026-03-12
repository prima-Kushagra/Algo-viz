# DSA Visualizer

Interactive code editor for visualizing data structures and algorithms step-by-step.

## Project Structure

```
Code_visuallizer/
├── frontend/           # React + Vite + Monaco Editor + D3.js
│   ├── src/
│   │   ├── components/
│   │   │   ├── Editor/         # Monaco Editor (Phase 1)
│   │   │   ├── Visualization/  # D3 visualizations (Phase 5)
│   │   │   └── Controls/       # Step playback (Phase 6)
│   │   ├── services/           # API calls
│   │   ├── hooks/              # Custom React hooks
│   │   └── utils/              # Helpers
│   └── vite.config.js
│
├── backend/            # Python FastAPI
│   └── app/
│       ├── api/        # REST endpoints
│       ├── core/       # Config
│       ├── tracer/     # sys.settrace engine (Phase 3)
│       └── sandbox/    # Code execution sandbox (Phase 2)
│
├── algorithm-parser/
├── editor-integration/
├── execution-tracer/
└── visualization-engine/
```

## Getting Started

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
python run.py
```

Backend runs at: http://localhost:8000

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:3000

## Tech Stack

| Layer      | Technology                  |
|------------|-----------------------------|
| Frontend   | React 18, Vite, Monaco Editor, D3.js |
| Backend    | Python, FastAPI, Uvicorn    |
| API        | REST (JSON)                 |

## Development Phases

See `.claude/phase.md` for the full roadmap.

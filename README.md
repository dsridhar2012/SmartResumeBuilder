# SmartResumeBuilder

A polished, cross-platform resume editor with a live A4/Letter canvas, guided editing, offline commands, import/export, undo/redo, and an extendable certificate gallery.

![SmartResumeBuilder screenshot](docs/screenshot-placeholder.png)

## Features

- Upload-first startup: import an existing resume before generating editable previews
- Toggle Preview 1 and Preview 2, with the selected preview preserved locally and used for PDF export
- Standalone React editor with sample resume and localStorage auto-save
- Canonical Zod/Pydantic resume schema
- Drag-and-drop section ordering and direct preview editing
- Deterministic AI-style command bar
- TXT, MD, HTML, and JSON import/export in standalone mode
- PDF, DOCX, PDF/DOCX/Pages import, and Playwright PDF rendering through FastAPI
- 3-column certificate gallery with print-safe page breaks

## Quick start

```bash
git clone <repository-url>
cd SmartResumeBuilder
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. No backend or API keys are required.

## Full stack

macOS and Ubuntu:

```bash
./setup.sh
source backend/.venv/bin/activate
uvicorn backend.main:app --reload --port 8000
cd frontend && npm run dev
```

Windows PowerShell:

```powershell
.\setup.ps1
backend\.venv\Scripts\Activate.ps1
uvicorn backend.main:app --reload --port 8000
cd frontend
npm run dev
```

See [HOW_TO_RUN.md](HOW_TO_RUN.md) for platform-specific setup.

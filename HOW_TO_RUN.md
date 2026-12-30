# How to Run SmartResumeBuilder

## Requirements

- Node.js 20 or newer
- npm
- Python 3.10 or newer for full-stack mode
- LibreOffice is optional for Apple Pages conversion
- Internet access is optional for the standalone frontend

## Clone and standalone frontend (all platforms)

```bash
git clone https://github.com/dsridhar2012/SmartResumeBuilder
cd SmartResumeBuilder/frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

The standalone app includes a realistic sample resume, localStorage saving, undo/redo, and client-side JSON, HTML, and Markdown export. Printing from the browser produces PDF. TXT, MD, HTML, and JSON uploads work locally.

On first launch, the app opens one upload screen:

1. Choose or drag in a PDF, DOCX, Pages, RTF, ODT, TXT, MD, HTML, or JSON resume.
2. SmartResumeBuilder extracts available content and creates two editable preview formats.
3. Switch between **Preview 1** and **Preview 2**; the selected preview is preserved locally and used for PDF/browser printing.

When reopened on the same computer, SmartResumeBuilder restores the uploaded resume, editing changes, launch state, and selected preview from local storage.

## macOS: full stack

For a one-click desktop launch after cloning:

```bash
cd SmartResumeBuilder
chmod +x launch-macos.sh
./launch-macos.sh
```

The launcher starts the backend and frontend, waits for them to become ready, and opens `http://127.0.0.1:5173/` in the default browser.

```bash
git clone <repository-url>
cd SmartResumeBuilder
./setup.sh
source backend/.venv/bin/activate
uvicorn backend.main:app --reload --port 8000
```

In a second terminal:

```bash
cd SmartResumeBuilder/frontend
npm run dev
```

Optional Pages conversion:

```bash
brew install --cask libreoffice
```

Optional Playwright browser install is already included by `setup.sh`:

```bash
backend/.venv/bin/python -m playwright install chromium
```

## Ubuntu Linux: full stack

```bash
sudo apt update
sudo apt install -y python3 python3-venv nodejs npm
git clone <repository-url>
cd SmartResumeBuilder
chmod +x setup.sh
./setup.sh
source backend/.venv/bin/activate
uvicorn backend.main:app --reload --port 8000
```

In a second terminal:

```bash
cd SmartResumeBuilder/frontend
npm run dev
```

Optional Pages conversion:

```bash
sudo apt install -y libreoffice
```

## Windows PowerShell: full stack

```powershell
git clone <repository-url>
cd SmartResumeBuilder
.\setup.ps1
backend\.venv\Scripts\Activate.ps1
uvicorn backend.main:app --reload --port 8000
```

In a second PowerShell terminal:

```powershell
cd SmartResumeBuilder\frontend
npm run dev
```

Optional Pages conversion:

```powershell
winget install --id TheDocumentFoundation.LibreOffice
```

Optional Playwright browser install:

```powershell
backend\.venv\Scripts\python.exe -m playwright install chromium
```

## Optional AI enhancement

Copy the environment template and add one provider key:

```bash
cp .env.example .env
```

PowerShell:

```powershell
Copy-Item .env.example .env
```

Set `OPENAI_API_KEY` or `GEMINI_API_KEY`. The frontend command parser remains fully functional offline without a key.

## Build and verification

```bash
cd frontend
npm run build
npx tsc --noEmit
```

```bash
cd backend
python3 -m compileall backend/
pytest -q
```

# FAMONE MEDIAA Workspace

This repository contains two applications: the FAMONEMEDIA video editor and the FAMONE MEDIAA responsive showcase website. The video editor combines a FastAPI backend with a responsive Next.js interface for reverse video analysis, timeline editing, media assets, photo editing, and optional AI video generation. Optional models and external generation services are configured separately.

> **Privacy:** Uploaded media, project databases, generated previews, and exports are local working data. They are intentionally excluded from Git. Do not remove these exclusions or publish user media, credentials, or downloaded model weights without reviewing their rights and contents first.

## Features

- Local video upload and project management
- Video and scene analysis with CPU-oriented processing and heuristic fallbacks
- Timeline, asset-library, and editing workspaces
- Photo editing through the bundled PhotoCraft web application
- Optional AI video generation through a separately configured ComfyUI service
- Timeline and project exports, including OpenTimelineIO, EDL, JSON, SRT, and CSV where supported
- Server-validated media uploads with size limits and path checks
- FastAPI endpoints and a responsive browser-based frontend

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [EDITOR_SCHEMA.md](./EDITOR_SCHEMA.md), and [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for more detail.

## FAMONE MEDIAA showcase

The existing responsive showcase website is preserved in [`artifacts/famone-mediaa/`](./artifacts/famone-mediaa/). It is a separate Vite application in the repository's pnpm workspace; it does not depend on the video editor backend.

From the repository root, install the workspace packages and start or build the showcase:

```powershell
corepack pnpm install
pnpm --filter @workspace/famone-mediaa dev
pnpm --filter @workspace/famone-mediaa build
```

The video editor frontend has its own npm lockfile under `frontend/`; use the video editor setup instructions below for that application.

## Requirements

- Windows 10/11 (the included setup and launcher scripts target Windows)
- Python 3.11 recommended
- Node.js 18.17 or newer and npm
- FFmpeg and FFprobe available on `PATH` for media processing
- Available disk space for dependencies, optional models, and your own media

The application is designed to work without a GPU. Processing speed and the availability of model-backed features depend on your hardware and installed models.

## Quick start (Windows PowerShell)

From the project directory:

```powershell
# Install/check prerequisites, install dependencies, build the frontend,
# and create a synthetic sample video.
.\scripts\setup.ps1

# Start the local backend and frontend.
.\scripts\run.ps1
```

Open <http://localhost:3000>. The API and interactive API documentation are at <http://127.0.0.1:8000> and <http://127.0.0.1:8000/docs>. By default, frontend `/api/*` requests are proxied to the local backend.

The setup script installs Python packages into the currently selected Python environment. For isolation, create and activate a virtual environment first:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
.\scripts\setup.ps1
```

### Manual setup

```powershell
# From the project root; activate your virtual environment first if using one.
python -m pip install -r requirements.txt

Set-Location frontend
npm ci
npm run build
Set-Location ..
```

Run the backend and frontend in separate terminals:

```powershell
# Terminal 1, from the project root
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000

# Terminal 2
Set-Location frontend
npm run dev
```

The frontend development server runs on port `3000`. To run the production frontend after building, use `npm run start` from `frontend`.

## Deployment

The backend stores uploaded media, databases, and generated project data on disk. Deploy it on a service with persistent storage; a serverless frontend deployment alone is not a replacement for the backend or its storage. Install FFmpeg/FFprobe and Python dependencies on the backend host, configure persistent storage for `storage/` and `outputs/`, and bind the API to the host-provided interface (commonly `0.0.0.0`).

For Netlify, keep the site's base directory at the repository root. [`netlify.toml`](./netlify.toml) selects the FAMONE MEDIAA showcase, builds it with pnpm, and publishes its generated `index.html`; it also pins Node.js 24 and Python 3.11. The [`runtime.txt`](./runtime.txt) pin is retained for Netlify installs that use it to select Python. Python 3.14 is not currently compatible with the project's RapidOCR dependency. Trigger a fresh deploy after changing build settings or pushing updates.

For Vercel, import this repository and set the video editor frontend **Root Directory** to `frontend`. Configure:

- `BACKEND_URL` — the public HTTPS URL of the backend, without a trailing slash. Next.js uses this server-side rewrite target for `/api/*`; it is not exposed as a browser variable.
- `NEXT_PUBLIC_API_URL` — optional. Set this only if browser code should call the backend directly instead of going through the rewrite. Since this value is public, never put credentials in it. Configure the backend `CORS_ORIGINS` to allow the deployed frontend origin when using direct browser requests.

The rewrite defaults to `http://127.0.0.1:8000` for local development. Set `BACKEND_URL` in the frontend deployment environment before building/deploying. Verify the deployment at `/api/health`.

AI video generation requires a separately deployed and configured ComfyUI service and its workflows; it is not provided by Vercel. PhotoCraft is served as a static frontend asset bundle. Refer to [the ComfyUI setup guide](./docs/LONGCAT_COMFYUI_SETUP.md) and [the PhotoCraft third-party notices](./photocraft-integration/THIRD_PARTY_NOTICES.md) before enabling or redistributing those integrations. To deploy the showcase site instead, use `artifacts/famone-mediaa` as the Vercel Root Directory.

## Configuration and models

The backend uses local defaults defined in `backend/app/config.py`. To override settings, copy `.env.example` to `.env` and edit the values as needed. Never commit `.env` or put real credentials in `.env.example`.

Optional model weights are not included in this repository. They can take substantial disk space and may have separate licenses and terms. Review those terms before downloading or using them. See [models/README.md](./models/README.md) and run the downloader only for models you need:

```powershell
python scripts\download_models.py --model whisper --whisper-size tiny
```

The downloader and model hosts require an internet connection. Some optional features also need external services; configure and review their privacy and terms before use.

## Tests

Run the backend test scripts from the project root:

```powershell
python tests\test_backend.py
python tests\test_database_and_assets.py
python tests\test_editor.py
python tests\test_make_edit.py
```

Run the frontend production build:

```powershell
Set-Location frontend
npm run build
```

Some tests and setup steps create local database, media, or output files. These are ignored by Git.

## Repository layout

```text
backend/       FastAPI app, analysis pipelines, database, and editing APIs
frontend/      Next.js and TypeScript user interface
artifacts/     Existing pnpm workspace apps, including the FAMONE MEDIAA showcase
lib/           Shared workspace libraries
models/        Model setup documentation; downloaded weights are not committed
scripts/       Windows setup/launcher and sample/model utilities
tests/         Backend and editing workflow tests
storage/       Local uploaded media and database files (not committed)
outputs/       Generated project data, previews, and exports (not committed)
```

## Keeping data private

- Keep API tokens, passwords, private keys, and machine-specific settings out of source control.
- Keep personal or client videos, audio, databases, generated outputs, model weights, and ComfyUI credentials out of commits.
- Before publishing, review the staged file list and scan the exact commit contents for credentials and private data.
- The `.gitignore` rules are safeguards, not a substitute for reviewing every staged change.
- A public backend exposes upload and processing endpoints to the internet; use appropriate authentication, rate limiting, resource limits, and access controls before hosting it publicly.

## License

The root `package.json` declares the project license as MIT. Review and include the applicable license text and attribution before redistribution.

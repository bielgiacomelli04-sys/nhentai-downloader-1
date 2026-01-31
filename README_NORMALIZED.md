# nhentai Downloader

A self-hosted solution for downloading and browsing doujinshi from nhentai.net. Consists of three independent components: a Python scraper, a Node.js API backend, and a Vue/Vite web frontend.

---

## Project Classification

| Attribute | Value |
|-----------|-------|
| **Category** | Internal Tool / Self-Hosted Application |
| **Intended Audience** | Personal Use, Collectors |
| **Strategic Role** | Utility Tool, AI Experiment (frontend/backend AI-generated) |
| **Maturity Level** | Production-Ready (scraper), MVP (web components) |

---

## What Problem This Solves

Browsing doujinshi online has limitations:
- **Dependency on external sites**: Content can disappear at any time
- **No offline access**: Requires internet connection
- **Limited organization**: No personal library management

**This application solves these problems** by enabling users to:
1. Download content locally with metadata preservation
2. Self-host a browsable library with a modern web interface
3. Export entries as PDF or ZIP archives

---

## Key Features

### Scraper (Python)
- Asynchronous downloads from nhentai.net
- Saves individual folders with JSON metadata
- Configurable download targets in `main.py`
- User-agent rotation for reliability

### Backend (Node.js)
- REST API serving local manga files
- PDF and ZIP generation on-demand
- Library statistics endpoint
- API key authentication

### Frontend (Vue/Vite)
- Responsive web UI for browsing
- Download as PDF or ZIP from browser
- Password protection option
- Docker-ready deployment

---

## Architecture Overview

```mermaid
graph TD
    subgraph "Data Acquisition"
        Scraper[Python Scraper] --> |Downloads| MangaFolder[manga/ folder]
    end

    subgraph "Backend API"
        MangaFolder --> Backend[Node.js Express API]
        Backend --> |GET /api/manga| ListEndpoint[List All]
        Backend --> |GET /api/manga/:id/pdf| PDFExport[PDF Generation]
        Backend --> |GET /api/manga/:id/archive| ZIPExport[ZIP Archive]
        Backend --> |POST /api/rescan| Rescan[Rebuild Cache]
    end

    subgraph "Frontend"
        Frontend[Vue/Vite SPA] --> |HTTP + Auth| Backend
        Frontend --> Browser[User Browser]
    end

    subgraph "Deployment"
        DockerBackend[Docker: Backend]
        DockerFrontend[Docker: Frontend + Nginx]
    end
```

### Component Independence

| Component | Can Run Standalone | Dependencies |
|-----------|-------------------|--------------|
| Scraper | ✅ Yes | Python 3.11+ |
| Backend | ✅ Yes (needs manga/ folder) | Node.js 20+ |
| Frontend | ❌ Requires backend API | Vite build → static files |

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| **Scraper** | Python 3.11-3.13, aiohttp, asyncio |
| **Backend** | Node.js 20+, Express 5, pdf-lib, archiver |
| **Frontend** | Vite 5, Vue.js, Axios |
| **Containerization** | Docker, docker-compose |
| **Web Server** | Nginx (production frontend) |

---

## Getting Started

### Prerequisites
- Python 3.11+ (scraper)
- Node.js 20+ (backend/frontend)
- Docker (optional, for deployment)

### 1. Scrape Content

```bash
cd scraper
pip install -r requirements.txt
# Edit main.py to configure what to download
python main.py
```

Downloaded files appear in `manga/` at repository root.

### 2. Install Web Dependencies

```bash
npm run install:all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Edit .env files to set API_KEY and optional PASSWORD
```

### 3. Development Mode

```bash
npm run dev
```

- Frontend: http://localhost:8787
- Backend API: http://localhost:5173

### 4. Production Build

```bash
npm run build
# Serve frontend/dist via static host
# Run backend: cd backend && npm run prod
```

### Docker Deployment

```bash
# Backend
cd backend && docker compose up -d

# Frontend
cd frontend && docker compose up -d
```

---

## API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/manga` | GET | List all entries |
| `/api/manga/:id/archive` | GET | Download as ZIP |
| `/api/manga/:id/pdf` | GET | Download as PDF |
| `/api/rescan` | POST | Rebuild cache after adding files |
| `/api/stats` | GET | Library statistics (pages, size) |
| `/manga/*` | GET | Static image serving |

All requests require `Authorization` header with API key from `backend/.env`.

---

## Project Structure

```
nhentai-downloader/
├── scraper/                    # Python scraper (hand-crafted)
│   ├── main.py                 # Entry point
│   ├── nhentai_scraper.py      # Core logic (30KB)
│   ├── parsers.py              # HTML parsing
│   ├── cleanup.py              # Maintenance utilities
│   └── requirements.txt
├── backend/                    # Node.js API (AI-generated)
│   ├── server.js               # Express server (9.5KB)
│   ├── Dockerfile
│   └── docker-compose.yml
├── frontend/                   # Vue/Vite SPA (AI-generated)
│   ├── src/
│   ├── index.html
│   ├── vite.config.js
│   ├── Dockerfile
│   └── docker-compose.yml
└── manga/                      # Downloaded content (gitignored)
```

---

## TODO / Technical Debt

### 🔴 Critical Priority

| Issue | Description | Impact |
|-------|-------------|--------|
| **No input validation** | API endpoints don't sanitize user input | Potential security risk |
| **Hardcoded paths** | `manga/` path assumed in multiple places | Inflexible deployment |
| **No rate limiting** | API lacks request throttling | Vulnerable to abuse |

### 🟡 Medium Priority

| Issue | Description | Suggested Fix |
|-------|-------------|---------------|
| **No tests** | Zero test coverage across all components | Add pytest (scraper), Jest (backend) |
| **No error pages** | Frontend has no 404/500 handling | Add Vue error components |
| **Sync PDF generation** | Large PDFs block the event loop | Use worker threads |
| **No TypeScript** | Frontend uses plain JavaScript | Migrate to TypeScript |

### 🟢 Low Priority / Future Enhancements

| Enhancement | Description |
|-------------|-------------|
| Reading progress | Track last-read page per entry |
| Favorites/tags | Personal organization features |
| Batch download | Queue multiple entries at once |
| Mobile app | React Native or PWA version |
| Search/filter | Full-text search on metadata |

### AI Generation Notes

Per the original README, the **frontend and backend were generated entirely by AI** (OpenAI Codex). Only the scraper was hand-crafted. This explains:
- Simpler code patterns in web components
- Less idiomatic Vue.js usage
- Potential edge cases not handled

---

## Limitations & Known Issues

1. **Legal considerations** – Users are responsible for compliance with local laws
2. **No encryption** – Downloaded content stored as plain files
3. **Single-user design** – No multi-user accounts
4. **Manual scraper configuration** – Requires editing `main.py` directly
5. **No incremental sync** – Re-scraping duplicates existing content

---

## Related Documentation

- [README.md](./README.md) – Original project README

---

## License

GNU General Public License v3 (GPL-3.0)

---

*Last updated: 2026-01-08*

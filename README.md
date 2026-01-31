<!--
Tone: Technical / Minimalist
Project Type: CLI Tool
Vault Link: [[04_Projects/Project_nHentaiDownloader]]
-->

# nHentai Downloader

> **Reliable archiving utility for doujinshi galleries.**

![Status](https://img.shields.io/badge/status-stable-green)
![Tech](https://img.shields.io/badge/tech-Python-blue)
![Scope](https://img.shields.io/badge/scope-CLI-black)

---

## Project Overview

**Problem Solved:** Online galleries differ in structure and stability. Manual saving is tedious.

**Solution:** A **Python CLI** that accepts gallery IDs and downloads all pages into structured folders.

### Key Features
- 🚀 **Bulk Download:** Handle entire galleries at once.
- ⚡ **Concurrent:** Multi-threaded image fetching.
- 📂 **Organized:** Auto-naming based on gallery metadata.

---

## LLM-Friendly Context (Agent-Ready)

```
nHentai Downloader is a Python Script.
Path: `C:\repos\nhentai-downloader`.
Entry Point: `main.py` (or equivalent).
Context: Standard scraping logic with requests/bs4.
```

---

## Visual Representation

```mermaid
graph TD
    CLI -->|ID| Scraper
    Scraper -->|Fetch| Gallery
    Gallery -->|Images| Saver
    Saver -->|Files| Folder
```

---

## Quick Start / Installation

### Prerequisites
- Python 3.8+

### Minimum Commands

```bash
# 1. Clone
git clone ...

# 2. Run
python downloader.py 177013
```

**Result:** Gallery downloaded to `./downloads/177013`.

---

## Technical Overview

| Category | Technology |
|----------|------------|
| **Language** | Python |
| **Network** | Requests |

### Known Constraints
- **Cloudflare:** May require `cf_clearance` cookies if the site is under attack mode.

---

## Usage & Examples

### Downloading a Gallery

```bash
python main.py [ID]
```

---

## Constraints & Non-Goals

| Non-Goal | Reason |
|----------|--------|
| Viewer | This is strictly a downloader |

---

## Maintenance Status & Roadmap

**Current Maturity:** 🟢 Stable

| Feature | Status |
|---------|--------|
| Multi-thread | ✅ Stable |
| PDF Output | ❌ Planned |

---

## Contributing

1. Fork.
2. PR fix for handling new site structure.

---

## License

**MIT**

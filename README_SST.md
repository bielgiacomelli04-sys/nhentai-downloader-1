# nHentai Downloader — Single Source of Truth

## 0. Context Bridge

- **Vault Path:** `C:\obsidian\Logs`
- **Documentation Home:** [00_Home](file:///c:/obsidian/Logs/00_Home) | [Schema](file:///c:/obsidian/Logs/00_Home/Bimodal_Vault_Schema_Dictionary.md)
- **Vault Link:** `[[04_Projects/Project_nHentaiDownloader]]` *(create if missing)*
- **Research Branch:** Validates "Python Scraper Architecture" and "Async IO" patterns.

---

## A. Project Overview
**nHentai Downloader** is a command-line utility for archiving doujinshi from nhentai.net. It allows bulk downloading via CLI arguments.

**Intended Use Cases:**
*   **Archivists:** Local backup of galleries.
*   **Data Hoarders:** Bulk collection.

**Current Maturity:** Stable.

## B. Technical Overview
**Functionality:**
Python script that scrapes gallery pages and downloads images concurrently.

**Architecture:**
*   **Language:** Python 3.
*   **Libs:** Requests, BeautifulSoup (presumed).

**How to Run:**
1.  `python main.py [gallery_id]`

## C. Decision Context
**Why this exists:**
To provide a reliable, automatable way to archive content that might disappear.

## D. Constraints & Non-Goals
*   **Respect Rate Limits:** Must handle Cloudflare protection (often requires cookies).

## E. Signal Value
Proves:
*   **Scraping:** Handling complex image galleries.
*   **Concurrency:** Threaded downloading.

## F. Project Classification
*   **Category:** Archival Tool.
*   **Intended Audience:** Archivists.
*   **Strategic Role:** Utility.

## G. Disclosure Level
*   **Public-safe:** ✅ Yes (Tool code only).
*   **Can be mentioned:** Yes.

## H. Lifecycle Intent
*   **Condition for Completion:** Functional downloader.

## I. TODO / Technical Debt
*   **Cloudflare Bypass:** Likely broken by CF changes; needs maintenance.

## J. Architecture Diagram

```mermaid
graph TD
    User -->|CLI Args| Script
    Script -->|Request| Site
    Site -->|HTML| Script
    Script -->|Parse| Images
    Script -->|Download| Disk
```

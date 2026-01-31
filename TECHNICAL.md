# Technical Documentation: nHentai Downloader

## Architecture
**Type:** CLI Utility.
**Stack:** Python 3.8+.
**Core:** Scraper Logic (likely `requests` + `BeautifulSoup`).

## Data Flow
1.  **Input:** User provides Gallery ID.
2.  **Fetch:** Script requests gallery page (bypassing Cloudflare if cookies provided).
3.  **Parse:** Extracts image URLs from metadata.
4.  **Download:** Multithreaded fetch of image binaries.
5.  **Save:** Writes files to filesystem.

## Technical Debt
-   **Cloudflare:** Anti-bot protection is the main point of failure. Requies cookie maintenance.
-   **Legal/ToS:** Scraping is gray-area. No rate limiting built-in?

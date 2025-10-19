# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Commands
- Build: none. This is a plain MV3 extension (no bundler/package manager).
- Develop: edit files in `src/` and `manifest.json`, then reload via Chrome Extensions.
  - chrome://extensions → enable Developer mode → Load unpacked → select this folder → Reload after changes.
- Lint/Format: none configured.
- Tests: none configured.

## Architecture and structure
- manifest.json (MV3)
  - content_scripts: runs at `document_start` on `<all_urls>` and loads:
    - `src/common.js` (defines detection logic and attaches `window.PhishGuard`)
    - `src/content.js` (executes detection and injects the banner)
    - `src/styles.css` (styles for the banner)
  - No background/service worker; no permissions beyond default.

- src/common.js
  - Exposes `window.PhishGuard.assessHost(hostname)` returning:
    - `{ host, apex, bestBrand, score, reasons, isLikelyPhish }`
  - Heuristics (client-side only):
    - Punycode/IDN detection: `xn--` in hostname
    - Non-ASCII/special chars in hostname
    - Apex derivation with a simple eTLD+1 heuristic (uses `SLD_HINTS` for ccTLD handling)
    - Normalization of domain root: remove separators, map digits to letters (e.g., `1→l`, `0→o`), strip common auth words
    - Levenshtein-based similarity against a fixed `POPULAR_DOMAINS` list
    - Thresholds:
      - Very similar if score ≥ 0.85 and normalized ≠ brand root → likely phish
      - Similar if 0.7 ≤ score < 0.85 → suspicious
    - Additional signal: digits present in apex root

- src/content.js
  - Guards on `window.PhishGuard` presence, runs `assessHost(location.hostname)`.
  - If `isLikelyPhish`, injects a fixed banner at page top with:
    - Message including the best-matching brand (if any) and joined `reasons`
    - Dismiss button; restores body `margin-top` on dismiss
  - Inserts at DOMContentLoaded or immediately, adjusting `body` top margin to avoid overlap

- src/styles.css
  - Styles the fixed warning banner (`.phishguard-banner`) and dismiss button, with high z-index.

## Notable extension points
- Tuning sensitivity: adjust similarity thresholds in `src/common.js` (`0.85`/`0.7`) or the `DIGIT_MAP` and normalization regexes.
- Expanding coverage: add to `POPULAR_DOMAINS` in `src/common.js`.
- Visuals: modify `src/styles.css` and banner markup in `src/content.js`.
- Domain parsing: `getApex` is intentionally simple; replace with a PSL-based approach if accuracy is required.

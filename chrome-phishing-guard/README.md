# PhishGuard: Phishing Domain Detector

A simple Chrome extension that flags suspicious or lookalike domains and shows a warning banner on-page.

## Features
- Detects punycode/IDN (e.g., `xn--`), non-ASCII, and digit-for-letter substitutions.
- Compares domains against popular brands (google.com, chatgpt.com, etc.) using similarity.
- Injects an in-page warning banner when a site looks suspicious.

## Install (Load Unpacked)
1. Open Chrome and go to `chrome://extensions/`.
2. Enable "Developer mode" (top-right).
3. Click "Load unpacked" and select this folder.
4. Visit a site to see detection in action.

## How it works
- A content script runs on all pages, computes heuristics for the current hostname, and injects a banner if suspicious.
- Heuristics include punycode detection, unusual characters, digit-letter substitutions, and string similarity to known brands.

## Development
- Edit files in `src/` and `manifest.json`.
- Reload the extension from `chrome://extensions/` after changes.

## Notes
- eTLD+1 parsing is simplified (best-effort). For production, consider a Public Suffix List library.
- No network requests; all detection is client-side.

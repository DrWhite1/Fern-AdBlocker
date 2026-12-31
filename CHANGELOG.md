# Changelog

## 2.3.1 — 2026-12-31

- Fixed a popup syntax error that prevented site detection and checkbox handlers from starting.
- Saved filter choices locally and restored them after extension updates.
- Applied the per-site cosmetic switch to the current page and restored the element picker.
- Kept rule checks and tab initialization responsive when browser APIs are slow.

## 2.3.0 — 2026-12-31

- Content scripts now run at `document_start`. Cosmetic CSS is injected as early as possible to reduce ad flash.
- Per-site toggle to disable automatic ad-space hiding while keeping network blocking (stored locally as `noCosmetic:<host>`).
- Options page warns on very broad domains (google.com, facebook.com, etc.) and shows a short +added / −removed summary on save.
- Popup records a simple local total of recent block matches (resettable by clearing extension storage).
- Additional YouTube-related cosmetic selectors.
- Minor robustness notes in the element picker (prefer stable data attributes and short unique classes).

## 2.2.0

- Strict mode with seven optional categories and side-effect warnings.
- Full options page with import/export and conflict detection.
- Safer pause (no automatic reload).
- Punycode/IDN domain support, rule ID offsets, CI with Playwright, MIT license, screenshots, and ready-to-use ZIP.

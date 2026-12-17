# Changelog

## v1.2.0 — first public release (2026-12-17)

Packages: `dsh-peak-indicator@1.2.0`, `dsh-peak-host@1.0.0`.

- Added a compact DeepSeek peak/off-peak chip below the conversation composer.
- Added a click-to-open popup with live countdown, next switch time, schedule and current CNY prices.
- The chip no longer renders a ticking countdown; the per-second clock exists only while the popup is open, and is cleaned up on close.
- Popup restyled to match DSH status-card surfaces using theme tokens only.
- Failed boundary refreshes now retry after 30 seconds instead of getting stuck on a stale period.
- Added manifest compatibility declarations for DSH `^0.3.0-rc.3`.
- Added automated tests, build script, CI and bilingual documentation.

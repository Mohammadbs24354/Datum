# Datum — Product & Engineering Roadmap

This roadmap describes a practical, incremental direction for Datum. Priorities are proposals, not promises; each phase should be shipped only after its acceptance checks pass.

## Product principles

- **Local-first by default:** personal tasks, notes, favorites, events and preferences remain in the browser unless the user explicitly exports them.
- **Trustworthy data:** show the source, last-updated time and stale/error state instead of presenting old or partial data as live.
- **Resilient without a backend:** core navigation and previously cached shell content should remain useful offline.
- **Accessible and responsive:** keyboard operation, clear focus, semantic labels, readable contrast and reduced-motion support are baseline requirements.
- **Small, testable modules:** new capabilities should have clear boundaries and deterministic tests.

## Priority 0 — Stabilize the current release

1. Repair the calendar-export regression test and keep the RFC 5545 folding/escaping behavior covered.
2. Run the complete Playwright suite on every change; keep the deployment workflow separate from test status.
3. Verify the deployed GitHub Pages URL after each publish and document the expected deployment source.
4. Review startup behavior and external-data failures: no uncaught errors, endless loading indicators or misleading “connected” status.
5. Check service-worker cache versioning whenever shell assets or module paths change.

**Acceptance:** all browser tests pass; the production URL serves the latest commit; offline shell loads; failed external requests produce understandable status messages.

## Priority 1 — Data reliability and user confidence

- Add request timeouts, safe retry/backoff for transient failures, and explicit loading/success/stale/error states to weather, currency, news and holiday providers.
- Display provider attribution and a “last updated” timestamp beside each data panel.
- Preserve the last successful response where appropriate, label it as cached, and never silently represent it as current.
- Validate API payloads at module boundaries before rendering; handle missing fields and provider schema changes safely.
- Add a small provider-status diagnostics view that explains which services are unavailable without exposing secrets or collecting personal data.

**Acceptance:** tests cover offline mode, timeouts, malformed payloads, empty results and recovery after a failed request.

## Priority 2 — Everyday dashboard improvements

- **Multi-city comparison:** compare local time, weather and daylight for selected cities in one compact view.
- **Saved views:** named dashboard layouts for work, travel and daily use, with import/export through the existing backup format.
- **Calendar quality:** edit events, duplicate events, filter by timezone/category, and add reminders that are opt-in and browser-permission aware.
- **Travel enhancements:** compare multiple destination time zones and show a clear day-change indicator for arrival times.
- **Currency clarity:** show rate timestamp, base currency and a note that reference rates are not transaction quotes.

**Acceptance:** features work on mobile, persist locally, and have tests for empty states, invalid input and storage recovery.

## Priority 3 — PWA and offline experience

- Add an explicit offline/online banner and a clear explanation of which panels require internet access.
- Provide a deliberate “refresh app” path when a new service-worker version is waiting.
- Review cache policies so the app shell is cached reliably while API responses are not accidentally treated as permanently fresh.
- Add install guidance for supported browsers and verify update behavior after a release.

**Acceptance:** install, update, reload and offline scenarios are covered in browser tests; cached data is visibly labeled.

## Priority 4 — Accessibility, quality and maintainability

- Audit all controls for accessible names, keyboard navigation, focus visibility and sensible dialog behavior.
- Add automated accessibility checks and visual smoke tests for desktop and narrow mobile viewports.
- Add unit tests for timezone conversion, DST edge cases, ICS escaping/folding, backup validation and currency formatting.
- Pin dependencies with a lockfile and use reproducible CI installs; review dependency updates regularly.
- Add lightweight error reporting to the UI (local and privacy-preserving), not third-party tracking by default.

**Acceptance:** no critical accessibility violations in key flows; deterministic tests run in CI; dependency installation is reproducible.

## Suggested delivery sequence

| Order | Deliverable | Priority |
|---|---|---|
| 1 | Stabilize CI and calendar export | P0 |
| 2 | Data freshness, timeouts and error states | P1 |
| 3 | Multi-city comparison | P2 |
| 4 | Saved dashboard views and event editing | P2 |
| 5 | Offline/update experience | P3 |
| 6 | Accessibility and broader test coverage | P4 |

## Scope boundaries

- Do not add accounts, cloud sync or a server database until there is a clear user need and a documented privacy/security design.
- Do not add push notifications without explicit opt-in and a useful permission-denied fallback.
- Do not add analytics or transmit personal dashboard data by default.
- Keep provider-specific code replaceable so a service outage does not compromise the rest of the dashboard.

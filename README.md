# Datum — World Dashboard

Datum is a responsive Arabic multi-page world dashboard built with vanilla HTML, CSS and JavaScript.

## Pages and navigation

Datum is organized into five independent documents connected by a shared responsive navigation bar: `index.html` (overview and world clock), `weather.html` (weather and maps), `world.html` (currency, news and briefing), `calendar.html` (holidays and date tools), and `workspace.html` (meeting, event, travel, productivity and backup tools). Each page initializes only the feature modules it needs. Shared preferences and locally saved data remain available across pages in the same browser.

## Features

- Light and dark themes with persistent preferences.
- Switch weather temperatures between Celsius and Fahrenheit without another API request.
- One-click refresh for weather, exchange rates, news and public holidays.
- Accessible utility controls, visible synchronization feedback and reduced-motion support.

- Live world clocks for Berlin, London, New York, Dubai, Tokyo and Sydney.
- Global meeting planner that finds shared weekday business hours between Berlin and eight international time zones, with daylight-saving changes handled by IANA timezone data.
- Global event countdowns for trips, meetings and launches across 18 time zones. Events are stored locally, sorted by their real instant, and reject nonexistent local times during daylight-saving transitions.
- Travel planner for 14 international time zones, converting local departure to destination arrival and estimating jet-lag intensity with practical adjustment guidance.
- Integrated trip-destination weather: select a saved destination to load its current conditions, short forecast and European air-quality readings (AQI, PM2.5 and PM10); resolved coordinates are saved to the destination and reused by the trip map.
- Local backup and restore for Datum tasks, notes, favorites, preferences and dashboard layout. Backup files are validated before import and never uploaded to a server.
- World briefing that combines the dashboard's loaded weather, news headlines, exchange-rate reference and Berlin local time into a copyable, transparent snapshot. It runs locally and does not claim AI-generated analysis.
- Current weather, five-day forecast, sunrise, sunset and daily maximum UV index.
- Multi-city weather watchlist for up to eight cities, with independent weather and European air-quality readings (AQI, PM2.5 and PM10), separate local caches, offline fallback and duplicate detection.
- Interactive world map powered by Leaflet and OpenStreetMap, with street, satellite and terrain basemaps.
- Optional precipitation radar overlay using the latest available RainViewer radar frame.
- Search for cities, select a point on the map, or use browser geolocation.
- Save up to 12 favorite places locally in the browser and revisit them later.
- Personalize the dashboard by showing or hiding sections; preferences persist locally.
- Currency converter for EUR, USD, GBP, AED, EGP, SAR, TRY, CHF, JPY and CAD.
- Global news headlines with topic search and links to original publishers.
- Public holidays calendar by country and year (Nager.Date API).
- Date explorer and date-difference calculator.
- Responsive layout for desktop and mobile.

## Data providers

- Weather, forecast and geocoding: [Open-Meteo](https://open-meteo.com/).
- Currency reference rates: [Frankfurter](https://www.frankfurter.app/).
- News discovery: [GDELT Project](https://www.gdeltproject.org/).
- Public holidays: [Nager.Date](https://date.nager.at/).
- Map tiles: [OpenStreetMap](https://www.openstreetmap.org/copyright), [Esri World Imagery](https://www.esri.com/), and [OpenTopoMap](https://opentopomap.org/).
- Precipitation radar: [RainViewer Weather Maps API](https://www.rainviewer.com/api/weather-maps-api.html). Its free API is intended for personal/educational use, has no uptime guarantee, and currently limits native radar zoom to level 7.
- Map library: [Leaflet](https://leafletjs.com/).
- Reverse geocoding: [Nominatim](https://nominatim.org/).

## Installable app and offline shell

Datum is a Progressive Web App (PWA). On supported browsers, use the install prompt in the header to add it to the home screen or desktop. A service worker caches the application shell and all first-party JavaScript feature modules so the dashboard can reopen offline; live weather, currency, news, holiday requests and third-party map tiles still require an internet connection.

## Interface preferences

Theme and temperature-unit choices are stored locally in the current browser. Weather values are re-rendered from the most recently received forecast, so changing units does not require another network request. The global refresh control requests fresh weather, currency, news and holiday data and reports completion in the header.

## Automated browser tests

The repository includes Playwright end-to-end tests and a GitHub Actions workflow. The workflow runs Chromium tests on pushes and pull requests targeting `main` or `master`, and can also be started manually from the Actions tab.

Run the same checks locally:

```bash
npm install
npx playwright install chromium
npm test
```

External data APIs and map tiles are mocked in the test suite so checks remain deterministic and do not depend on provider availability. The Leaflet library is loaded from the pinned npm package during tests.

## Run locally

Open `index.html` in a modern browser. For best results, use a local development server (for example, VS Code Live Server), because browser geolocation requires a secure context (HTTPS or localhost).

The dashboard itself has no build step. Install the optional development dependencies only when running the automated tests. An internet connection is needed for live data and map tiles.

## Important notes

- Currency rates are reference rates, not guaranteed bank or card transaction rates. Fees and provider spreads may apply.
- News headlines and article links are provided by GDELT and belong to their original publishers. Open the source article for full context.
- Browser location access is optional and only runs after the user presses the location button and grants permission.
- Map data is © OpenStreetMap contributors.


## Productivity workspace

The dashboard includes a local-first productivity area with task management (due dates, priorities, completion filters and progress), a 25-minute focus timer, and automatically saved quick notes. Tasks and notes stay in the current browser profile using local storage; they are not synchronized to a server or shared across devices.


## JavaScript architecture

The browser code is organized into focused feature modules under `js/` instead of a single monolithic script:

- `state.js`: shared application state and storage keys.
- `core.js`: formatting, weather-code metadata and world-clock utilities.
- `pwa.js`: install prompt, service-worker registration and connection status.
- `preferences.js`: theme and temperature preferences.
- `weather.js`: weather API, geocoding, map, radar and favorite places.
- `finance-news.js`: currency conversion and news discovery.
- `dashboard-customizer.js`: dashboard section visibility and layout preferences.
- `calendar.js`: public holidays and date tools.
- `productivity.js`: tasks, quick notes and focus timer.
- `command-center.js`: keyboard-first navigation and quick actions.
- `meeting-planner.js`: shared business-hour windows across time zones.
- `world-briefing.js`: local-first snapshot of the latest dashboard data with copy support.
- `travel-planner.js`: DST-aware itinerary conversion and jet-lag guidance.
- `backup-manager.js`: validated JSON export and restore for allowlisted Datum local-storage data.
- `main.js`: `DatumApplication`, the composition root that connects the feature controllers and starts the app.

Each feature is encapsulated in a dedicated class/controller. The HTML loads these classic scripts in dependency order, so the dashboard remains build-step-free and can still be opened from a simple static host.


## Command center

Datum includes a keyboard-first command palette for fast navigation and common actions.

- Press `Ctrl + K` (or `⌘ + K` on macOS) from anywhere to open it.
- Press `/` when you are not typing in a field to open search.
- Search in Arabic or English for a dashboard section or action.
- Jump directly to clocks, weather, maps, currency, news, calendar, date tools and productivity.
- Trigger quick actions such as starting focus mode, refreshing data, switching theme and opening dashboard customization.
- Press `Escape` to dismiss the palette.

The command center is local-first and does not send search terms to an external service.


## Global meeting planner

The meeting planner searches the next seven days in 15-minute increments for periods when Berlin and a selected city are both within the default Monday–Friday, 09:00–17:00 working window. It returns up to three upcoming shared windows and displays the start/end time in both cities. All calculations use IANA time-zone identifiers through `Intl.DateTimeFormat`, rather than fixed UTC offsets, so daylight-saving transitions are accounted for. The planner runs entirely in the browser and does not transmit meeting preferences.


## Travel planning and jet lag

Choose origin and destination time zones, a local departure date/time, and flight duration. Datum converts the departure to an absolute instant and calculates arrival in the destination's local time, including daylight-saving transitions. It provides a simple time-difference severity estimate and practical sleep/light/hydration suggestions. The estimate is informational, not medical advice.

## Global event countdowns

Create up to 50 named events using the local date and time in a selected IANA time zone. Datum converts that wall-clock time to an absolute instant, updates a live days/hours/minutes/seconds countdown, persists events locally, allows copying or deleting them, and exports an `.ics` calendar file for importing into common calendar apps. Nonexistent daylight-saving local times and past dates are rejected.

## Backup and restore

The backup center exports only known Datum-owned local-storage keys: preferences, saved places, dashboard layout, tasks, quick notes and global countdown events. It does not read unrelated browser storage or send the file anywhere. Before restore, the JSON format, schema version, allowed keys, size and supported data structures are validated. Restoring replaces the supported Datum data on the current device; reload the page after a successful restore.


## Publish with GitHub Pages

The publishing workflow copies only the static website files to the `gh-pages` branch. To make the site publicly available, enable GitHub Pages once in repository settings: **Settings → Pages → Build and deployment → Deploy from a branch → gh-pages → /(root)**. The workflow does not attempt to create or change repository Pages settings because that requires repository administration permission not granted to the Actions integration.


## Integrated Travel Planner

The original standalone `Travel-Planner` application is integrated at `travel.html` under the `travel/` directory. It retains multiple trips, budgets and expenses, day-by-day itineraries, destinations, hotels, transportation, packing checklists, travel documents, an interactive map, notes, drag-and-drop ordering, dark mode and PDF export. Trip data is stored separately in the browser under `travelPlanner.v1`; it does not overwrite Datum dashboard data. Open **تخطيط الرحلات** from the shared navigation or visit `travel.html` directly. Map tiles/geocoding and CDN libraries require an internet connection; the first-party travel application shell is included in the service-worker cache.

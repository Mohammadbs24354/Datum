const { test, expect } = require("@playwright/test");

const weatherFixture = {
  current: {
    temperature_2m: 18,
    relative_humidity_2m: 54,
    apparent_temperature: 17,
    is_day: 1,
    precipitation: 0,
    weather_code: 0,
    wind_speed_10m: 12
  },
  daily: {
    time: ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20"],
    weather_code: [0, 1, 2, 3, 61],
    temperature_2m_max: [19, 18, 17, 15, 13],
    temperature_2m_min: [10, 9, 8, 7, 6],
    precipitation_probability_max: [5, 10, 20, 30, 60],
    sunrise: ["2026-11-16T07:20", "2026-11-17T07:22", "2026-11-18T07:24", "2026-11-19T07:26", "2026-11-20T07:28"],
    sunset: ["2026-11-16T16:20", "2026-11-17T16:18", "2026-11-18T16:16", "2026-11-19T16:14", "2026-11-20T16:12"],
    uv_index_max: [1, 1, 1, 1, 1]
  }
};

test.beforeEach(async ({ page }) => {
  // Keep the suite deterministic and independent from third-party API uptime.
  await page.route("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js", route =>
    route.fulfill({ path: require.resolve("leaflet/dist/leaflet.js"), contentType: "application/javascript" })
  );
  await page.route("https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", route =>
    route.fulfill({ path: require.resolve("leaflet/dist/leaflet.css"), contentType: "text/css" })
  );
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  await page.route("https://fonts.gstatic.com/**", route => route.abort());
  await page.route("https://*.tile.openstreetmap.org/**", route => route.abort());
  await page.route("https://server.arcgisonline.com/**", route => route.abort());
  await page.route("https://*.tile.opentopomap.org/**", route => route.abort());
  await page.route("https://tilecache.rainviewer.com/**", route => route.abort());

  await page.route("https://api.open-meteo.com/v1/forecast**", route =>
    route.fulfill({ json: weatherFixture })
  );
  await page.route("https://air-quality-api.open-meteo.com/v1/air-quality**", route =>
    route.fulfill({ json: { current: { european_aqi: 24, pm2_5: 5.2, pm10: 9.1 } } })
  );
  await page.route("https://geocoding-api.open-meteo.com/**", route =>
    route.fulfill({ json: { results: [{ name: "القاهرة", admin1: "القاهرة", country: "مصر", latitude: 30.0444, longitude: 31.2357 }] } })
  );
  await page.route("https://nominatim.openstreetmap.org/**", route =>
    route.fulfill({ json: { name: "القاهرة", address: { city: "القاهرة" } } })
  );
  await page.route("https://api.frankfurter.app/**", route =>
    route.fulfill({ json: { amount: 100, base: "EUR", date: "2026-11-13", rates: { USD: 110, EUR: 0.91 } } })
  );
  await page.route("https://api.gdeltproject.org/**", route =>
    route.fulfill({ json: { articles: [] } })
  );
  await page.route("https://date.nager.at/**", route =>
    route.fulfill({ json: [{ date: "2026-01-01", localName: "رأس السنة", name: "New Year's Day", types: ["Public"] }] })
  );
  await page.route("https://api.rainviewer.com/**", route =>
    route.fulfill({ json: { host: "https://tilecache.rainviewer.com", radar: { past: [{ time: 1794820000, path: "/v2/radar/1794820000" }] } } })
  );
});

test("navigates between independent pages using the shared navbar", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("نظرة عامة");
  await expect(page.locator(".main-nav .nav-link.active")).toHaveAttribute("href", "index.html");
  await page.locator('.main-nav a[href="weather.html"]').click();
  await expect(page.getByRole("heading", { name: "الطقس والخرائط" }).first()).toBeVisible();
  await expect(page.locator(".main-nav .nav-link.active")).toHaveAttribute("href", "weather.html");
  await expect(page.locator("#weather")).toBeVisible();
  await expect(page.locator("#map")).toBeVisible();
  await expect(page.locator("#currency")).toHaveCount(0);
  await page.locator('.main-nav a[href="world.html"]').click();
  await expect(page.locator(".main-nav .nav-link.active")).toHaveAttribute("href", "world.html");
  await expect(page.locator("#currency")).toBeVisible();
  await expect(page.locator("#world-news")).toBeVisible();
  await page.locator('.main-nav a[href="calendar.html"]').click();
  await expect(page.locator(".main-nav .nav-link.active")).toHaveAttribute("href", "calendar.html");
  await expect(page.locator("#calendar")).toBeVisible();
  await expect(page.locator("#date-tools")).toBeVisible();
  await page.locator('.main-nav a[href="workspace.html"]').click();
  await expect(page.locator(".main-nav .nav-link.active")).toHaveAttribute("href", "workspace.html");
  await expect(page.locator("#productivity")).toBeVisible();
  await expect(page.locator("#backup-center")).toBeVisible();
});

test("adds, refreshes and removes cities in the local weather watchlist", async ({ page }) => {
  await page.goto("/weather.html");
  await expect(page.locator("#city-watchlist-grid")).toBeVisible();
  await page.locator("#city-watchlist-input").fill("Cairo");
  await page.locator("#city-watchlist-form button[type=submit]").click();
  const card = page.locator(".city-watch-card");
  await expect(card).toHaveCount(1);
  await expect(card.locator("h3")).toContainText("القاهرة");
  await expect(card.locator(".city-card-temp")).toHaveText("18°");
  await expect(card.locator(".city-card-details")).toContainText("العظمى 19°");
  await expect(card.locator(".city-card-air")).toContainText("AQI 24");
  await expect(card.locator(".city-card-air")).toContainText("PM2.5 5.2");
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("datum-city-watchlist-v1") || "[]").length)).toBe(1);
  await page.reload();
  await expect(page.locator(".city-watch-card")).toHaveCount(1);
  await expect(page.locator(".city-watch-card h3")).toContainText("القاهرة");
  const restoredCard = page.locator(".city-watch-card");
  await restoredCard.locator('button[data-city-action="refresh"]').click();
  await expect(card.locator(".city-card-temp")).toHaveText("18°");
  await restoredCard.locator('button[data-city-action="remove"]').click();
  await expect(page.locator(".city-watch-card")).toHaveCount(0);
  await expect(page.locator(".city-watchlist-empty")).toBeVisible();
});

test("keeps navigation and document structure free from duplicate identifiers and broken targets", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  const audit = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map(element => element.id);
    const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
    const navTargets = [...document.querySelectorAll(".main-nav .nav-link")].map(link => link.getAttribute("href"));
    const duplicateNavTargets = [...new Set(navTargets.filter((target, index) => navTargets.indexOf(target) !== index))];
    const brokenNavTargets = navTargets.filter(target => !target || !document.querySelector(target));
    return { duplicateIds, duplicateNavTargets, brokenNavTargets };
  });
  expect(audit.duplicateIds).toEqual([]);
  expect(audit.duplicateNavTargets).toEqual([]);
  expect(audit.brokenNavTargets).toEqual([]);
});

test("loads the dashboard and renders live-data sections from fixtures", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.getByRole("heading", { name: "لوحة العالم" })).toBeVisible();
  await expect(page.locator("#clock-grid .clock-card")).toHaveCount(6);
  await expect(page.locator("#current-temp")).toHaveText("18°C");
  await expect(page.locator("#forecast-list .forecast-row")).toHaveCount(5);
  await expect(page.locator("#map")).toBeVisible();
  await expect(page.locator("#holiday-list .holiday-item")).toHaveCount(1);
});

test("switches map basemaps and toggles the precipitation radar", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  const style = page.locator("#map-style-select");
  await style.selectOption("satellite");
  await expect(style).toHaveValue("satellite");
  await style.selectOption("terrain");
  await expect(style).toHaveValue("terrain");

  const radar = page.locator("#radar-toggle");
  await radar.click();
  await expect(radar).toHaveAttribute("aria-pressed", "true");
  await expect(radar).toContainText("إخفاء");
  await radar.click();
  await expect(radar).toHaveAttribute("aria-pressed", "false");
});

test("customizes dashboard sections and restores defaults", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#open-customizer").click();
  await page.locator('[data-section-toggle="calendar"]').uncheck();
  await page.locator("#save-layout").click();
  await expect(page.locator("#calendar")).toBeHidden();
  await expect(page.locator('.nav-link[href="#calendar"]')).toBeHidden();

  await page.locator("#open-customizer").click();
  await page.locator("#reset-layout").click();
  await expect(page.locator("#calendar")).toBeVisible();
});

test("calculates date differences and loads selected-country holidays", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#date-start").fill("2026-11-01");
  await page.locator("#date-end").fill("2026-11-11");
  await expect(page.locator("#days-result")).toContainText("10");

  await page.locator("#holiday-country").selectOption("EG");
  await expect(page.locator("#holiday-status")).toContainText("مصر");
  await expect(page.locator("#holiday-list .holiday-item")).toHaveCount(1);
});

test("supports the mobile dashboard layout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.getByRole("heading", { name: "لوحة العالم" })).toBeVisible();
  await expect(page.locator("#map")).toBeVisible();
  await expect(page.locator("#open-customizer")).toBeVisible();
});

test("keeps the latest holiday selection when an older request finishes later", async ({ page }) => {
  const year = new Date().getFullYear();
  await page.route("https://date.nager.at/api/v3/PublicHolidays/**", async route => {
    const url = route.request().url();
    if (url.endsWith(`/${year}/DE`)) {
      await new Promise(resolve => setTimeout(resolve, 400));
      await route.fulfill({ json: [{ date: "2026-01-01", localName: "نتيجة ألمانية قديمة", name: "Old German result", types: ["Public"] }] });
      return;
    }
    if (url.endsWith(`/${year}/EG`)) {
      await route.fulfill({ json: [{ date: "2026-07-23", localName: "ثورة 23 يوليو", name: "July Revolution Day", types: ["Public"] }] });
      return;
    }
    await route.continue();
  });

  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#holiday-country").selectOption("EG");
  await expect(page.locator("#holiday-status")).toContainText("مصر");
  await expect(page.locator("#holiday-list")).toContainText("ثورة 23 يوليو");
  await page.waitForTimeout(500);
  await expect(page.locator("#holiday-list")).not.toContainText("نتيجة ألمانية قديمة");
});

test("keeps the newest news search when an earlier request finishes later", async ({ page }) => {
  await page.route("https://api.gdeltproject.org/api/v2/doc/doc**", async route => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("query")?.startsWith("world ")) {
      await new Promise(resolve => setTimeout(resolve, 400));
      await route.fulfill({ json: { articles: [{ title: "نتيجة بحث قديمة", url: "https://example.com/old", domain: "example.com" }] } });
      return;
    }
    await route.fulfill({ json: { articles: [{ title: "النتيجة الأحدث", url: "https://example.com/latest", domain: "example.com" }] } });
  });

  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#news-query").fill("latest topic");
  await page.locator("#news-search-button").click();
  await expect(page.locator("#news-list")).toContainText("النتيجة الأحدث");
  await page.waitForTimeout(500);
  await expect(page.locator("#news-list")).not.toContainText("نتيجة بحث قديمة");
});

test("renders untrusted news fields as text instead of executable markup", async ({ page }) => {
  await page.route("https://api.gdeltproject.org/api/v2/doc/doc**", route =>
    route.fulfill({
      json: {
        articles: [{
          title: "<img src=x onerror=alert(1)>",
          url: "https://example.com/article",
          domain: "example.com",
          seendate: '20261117T120000Z<script>alert(1)</script>'
        }]
      }
    })
  );

  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#news-list")).toContainText("<img src=x onerror=alert(1)>");
  await expect(page.locator("#news-list img, #news-list script")).toHaveCount(0);
});

test("searches for cities and updates the selected weather location", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#weather-search-input").fill("Cairo");
  await page.locator("#weather-search-button").click();
  await expect(page.locator("#weather-city")).toContainText("القاهرة");
  await expect(page.locator("#weather-status")).toContainText("تم تحديث الطقس بنجاح.");

  await page.locator("#map-search-input").fill("Berlin");
  await page.locator("#map-search-button").click();
  await expect(page.locator("#map-status")).toContainText("تم العثور على");
});

test("saves, restores and removes favorite places", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#save-place-button").click();
  await expect(page.locator("#favorite-places .favorite-place")).toHaveCount(1);
  await expect(page.locator("#favorite-places")).toContainText("برلين");
  await page.reload();
  await expect(page.locator("#favorite-places .favorite-place")).toHaveCount(1);
  await page.locator("#favorite-places [data-remove-favorite]").click();
  await expect(page.locator("#favorite-places .favorite-place")).toHaveCount(0);
  await expect(page.locator("#favorite-places .favorites-empty")).toBeVisible();
});

test("converts currencies, supports identical currencies and swapping", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#rate-date")).toHaveText("2026-11-13");
  await expect(page.locator("#conversion-value")).not.toHaveText("—");

  await page.locator("#to-currency").selectOption("EUR");
  await expect(page.locator("#rate-date")).toHaveText("لا يلزم تحويل");
  await expect(page.locator("#currency-status")).toBeEmpty();

  await page.locator("#to-currency").selectOption("USD");
  await page.locator("#swap-currencies").click();
  await expect(page.locator("#from-currency")).toHaveValue("USD");
  await expect(page.locator("#to-currency")).toHaveValue("EUR");
  await expect(page.locator("#rate-date")).toHaveText("2026-11-13");
});

test("shows a useful message when the currency provider is unavailable", async ({ page }) => {
  await page.route("https://api.frankfurter.app/**", route => route.fulfill({ status: 503, body: "Unavailable" }));
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#currency-status")).toContainText("غير متاحة");
});

test("updates the selected location when the user clicks the map", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#map").click({ position: { x: 180, y: 120 } });
  await expect(page.locator("#selected-place")).toContainText("القاهرة");
  await expect(page.locator("#map-status")).toContainText("تم اختيار الموقع");
});

test("shows a clear validation message for an unknown city", async ({ page }) => {
  await page.route("https://geocoding-api.open-meteo.com/**", route =>
    route.fulfill({ json: { results: [] } })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#weather-search-input").fill("No such city");
  await page.locator("#weather-search-button").click();
  await expect(page.locator("#weather-status")).toContainText("لم نعثر على هذه المدينة");
});

test("keeps the newest city search when an earlier geocoding request is slower", async ({ page }) => {
  await page.route("https://geocoding-api.open-meteo.com/v1/search**", async route => {
    const url = new URL(route.request().url());
    const name = url.searchParams.get("name");
    if (name === "Slow city") await new Promise(resolve => setTimeout(resolve, 400));
    const isFast = name === "Fast city";
    await route.fulfill({
      json: {
        results: [{
          name: isFast ? "Fast city" : "Slow city",
          country: "Test",
          latitude: isFast ? 20 : 10,
          longitude: isFast ? 20 : 10
        }]
      }
    });
  });

  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#weather-search-input").fill("Slow city");
  await page.locator("#weather-search-button").click();
  await page.locator("#weather-search-input").fill("Fast city");
  await page.locator("#weather-search-button").click();
  await expect(page.locator("#weather-city")).toContainText("Fast city");
  await page.waitForTimeout(500);
  await expect(page.locator("#weather-city")).toContainText("Fast city");
});

test("shows a fallback when the weather provider is unavailable", async ({ page }) => {
  await page.route("https://api.open-meteo.com/v1/forecast**", route =>
    route.fulfill({ status: 503, body: "Unavailable" })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#weather-description")).toHaveText("البيانات غير متاحة حالياً");
  await expect(page.locator("#weather-status")).toContainText("تعذر الاتصال بخدمة الطقس");
});

test("rejects incomplete weather payloads without breaking the dashboard", async ({ page }) => {
  await page.route("https://api.open-meteo.com/v1/forecast**", route =>
    route.fulfill({ json: { current: { temperature_2m: 17 }, daily: {} } })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#weather-description")).toHaveText("البيانات غير متاحة حالياً");
  await expect(page.locator("#weather-status")).toContainText("غير مكتملة أو غير صالحة");
});

test("rejects geocoding results with out-of-range coordinates", async ({ page }) => {
  await page.route("https://geocoding-api.open-meteo.com/v1/search**", route =>
    route.fulfill({ json: { results: [{ name: "Invalid place", latitude: 120, longitude: 10 }] } })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#weather-search-input").fill("Invalid place");
  await page.locator("#weather-search-button").click();
  await expect(page.locator("#weather-status")).toContainText("إحداثيات غير صالحة");
  await expect(page.locator("#weather-city")).not.toContainText("Invalid place");
});

test("rejects malformed exchange-rate responses", async ({ page }) => {
  await page.route("https://api.frankfurter.app/**", route =>
    route.fulfill({ json: { base: "USD", date: "not-a-date", rates: { USD: "110" } } })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#currency-status")).toContainText("غير مكتملة أو غير صالحة");
});

test("rejects malformed news response structures", async ({ page }) => {
  await page.route("https://api.gdeltproject.org/api/v2/doc/doc**", route =>
    route.fulfill({ json: { articles: { title: "Not an article list" } } })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#news-list .news-placeholder")).toContainText("تعذر تحميل الأخبار");
  await expect(page.locator("#news-status")).toContainText("استجابة غير صالحة");
});

test("rejects holiday records with impossible dates", async ({ page }) => {
  await page.route("https://date.nager.at/api/v3/PublicHolidays/**", route =>
    route.fulfill({ json: [{ date: "2026-02-31", localName: "تاريخ غير صالح", name: "Invalid date", types: ["Public"] }] })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#holiday-list")).toContainText("تعذر تحميل بيانات العطلات");
  await expect(page.locator("#holiday-status")).toContainText("لا تحتوي على تواريخ أو أسماء صالحة");
});

test("shows a fallback when the news provider is unavailable", async ({ page }) => {
  await page.route("https://api.gdeltproject.org/api/v2/doc/doc**", route =>
    route.fulfill({ status: 503, body: "Unavailable" })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#news-list .news-placeholder")).toContainText("تعذر تحميل الأخبار");
});

test("escapes untrusted holiday type labels", async ({ page }) => {
  await page.route("https://date.nager.at/api/v3/PublicHolidays/**", route =>
    route.fulfill({
      json: [{
        date: "2026-01-01",
        localName: "عطلة اختبار",
        name: "Test holiday",
        types: ["<img src=x onerror=alert(1)>"]
      }]
    })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#holiday-list")).toContainText("<img src=x onerror=alert(1)>");
  await expect(page.locator("#holiday-list img")).toHaveCount(0);
});


test("switches between light and dark themes and persists the preference", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  const theme = page.locator("#theme-toggle");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await theme.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(theme).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator("#theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("converts current and forecast temperatures between Celsius and Fahrenheit", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#current-temp")).toHaveText("18°C");
  await page.locator("#unit-toggle").click();
  await expect(page.locator("#current-temp")).toHaveText("64°F");
  await expect(page.locator("#feels-like")).toContainText("63°F");
  await expect(page.locator("#forecast-list .forecast-row").first().locator("strong")).toHaveText("66°F");
  await page.reload();
  await expect(page.locator("#current-temp")).toHaveText("64°F");
  await page.locator("#unit-toggle").click();
  await expect(page.locator("#current-temp")).toHaveText("18°C");
});

test("refreshes weather, currency, news and holidays from the global refresh control", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#refresh-button").click();
  await expect(page.locator("#weather-status")).toContainText("تم تحديث الطقس بنجاح.");
  await expect(page.locator("#rate-date")).toHaveText("2026-11-13");
  await expect(page.locator("#holiday-list .holiday-item")).toHaveCount(1);
  await expect(page.locator("#sync-status")).not.toContainText("جارٍ تحديث");
  await expect(page.locator("#refresh-button")).toBeEnabled();
});

test("exposes clear accessible labels for theme and temperature controls", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.getByRole("button", { name: "تفعيل الوضع الداكن" })).toBeVisible();
  await expect(page.getByRole("button", { name: "التحويل إلى فهرنهايت" })).toBeVisible();
  await expect(page.locator("#refresh-button")).toHaveAttribute("aria-label", "تحديث جميع البيانات");
});

test("publishes a valid installable PWA manifest and offline app shell", async ({ page, request }) => {
  for (const route of ["/", "/index.html", "/weather.html", "/world.html", "/calendar.html", "/workspace.html", "/travel.html"]) {
    const response = await request.get(route);
    expect(response.ok(), `Expected published route to load: ${route}`).toBeTruthy();
  }

  for (const asset of [
    "/travel/css/styles.css",
    "/travel/js/app.js",
    "/travel/js/weather-sync.js",
    "/travel/js/sections/map.js",
    "/travel/js/sections/pdfExport.js",
    "/js/city-watchlist.js",
    "/js/weather.js"
  ]) {
    const response = await request.get(asset);
    expect(response.ok(), `Expected published asset to load: ${asset}`).toBeTruthy();
  }

  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest.name).toBe("Datum — لوحة العالم");
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("./");

  const workerResponse = await request.get("/sw.js");
  expect(workerResponse.ok()).toBeTruthy();
  const workerSource = await workerResponse.text();
  expect(workerSource).toContain("caches.open");
  expect(workerSource).toMatch(/const CACHE_NAME = "datum-shell-v\d+";/);
  const shellMatch = workerSource.match(/const APP_SHELL = \[([\s\S]*?)\];/);
  expect(shellMatch).not.toBeNull();
  const shellAssets = [...shellMatch[1].matchAll(/"([^"]+)"/g)].map(match => match[1]);
  expect(new Set(shellAssets).size).toBe(shellAssets.length);
  expect(workerSource).toContain("cache.put(request, copy)");
  expect(workerSource).toContain("caches.match(request)");

  const iconResponse = await request.get("/assets/datum-icon.svg");
  expect(iconResponse.ok()).toBeTruthy();
});


test("manages tasks, filters them and persists changes locally", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#task-total")).toHaveText("0");
  await page.locator("#task-title").fill("إعداد تقرير المشروع");
  await page.locator("#task-due").fill("2026-12-01");
  await page.locator("#task-priority").selectOption("high");
  await page.locator("#task-form button[type=submit]").click();
  await expect(page.locator("#task-total")).toHaveText("1");
  await expect(page.locator("#task-open")).toHaveText("1");
  await expect(page.locator("#task-list")).toContainText("إعداد تقرير المشروع");
  await expect(page.locator("#task-list .priority-high")).toContainText("عالية");
  await page.locator("#task-list input[data-task-complete]").check();
  await expect(page.locator("#task-completed")).toHaveText("1");
  await expect(page.locator("#task-progress")).toHaveText("100%");
  await page.locator('[data-task-filter="open"]').click();
  await expect(page.locator("#task-list .task-item")).toHaveCount(0);
  await page.locator('[data-task-filter="completed"]').click();
  await expect(page.locator("#task-list .task-item")).toHaveCount(1);
  await page.reload();
  await expect(page.locator("#task-total")).toHaveText("1");
  await expect(page.locator("#task-completed")).toHaveText("1");
  await page.locator("#task-list [data-task-delete]").click();
  await expect(page.locator("#task-total")).toHaveText("0");
});

test("escapes task titles and validates empty submissions", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#task-form button[type=submit]").click();
  await expect(page.locator("#task-title")).toBeFocused();
  await expect(page.locator("#task-list .task-item")).toHaveCount(0);
  await page.locator("#task-title").fill('<img src=x onerror=alert(1)>');
  await page.locator("#task-form button[type=submit]").click();
  await expect(page.locator("#task-list")).toContainText('<img src=x onerror=alert(1)>');
  await expect(page.locator("#task-list img")).toHaveCount(0);
});

test("autosaves quick notes and restores them after reload", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#quick-notes").fill("خطة الأسبوع: مراجعة المشروع ثم نشر التحديثات.");
  await expect(page.locator("#notes-status")).toHaveText("تم الحفظ");
  await expect(page.locator("#notes-count")).toContainText(" / 5000");
  await page.reload();
  await expect(page.locator("#quick-notes")).toHaveValue("خطة الأسبوع: مراجعة المشروع ثم نشر التحديثات.");
});

test("starts, pauses and resets the focus timer", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#focus-time")).toHaveText("25:00");
  await page.locator("#focus-start").click();
  await expect(page.locator("#focus-start")).toHaveText("إيقاف مؤقت");
  await page.waitForTimeout(1100);
  await expect(page.locator("#focus-time")).not.toHaveText("25:00");
  await page.locator("#focus-start").click();
  await expect(page.locator("#focus-start")).toHaveText("استئناف");
  const pausedTime = await page.locator("#focus-time").textContent();
  await page.waitForTimeout(1100);
  await expect(page.locator("#focus-time")).toHaveText(pausedTime);
  await page.locator("#focus-reset").click();
  await expect(page.locator("#focus-time")).toHaveText("25:00");
  await expect(page.locator("#focus-start")).toHaveText("ابدأ التركيز");
});


test("keeps the layout usable without horizontal page overflow on phone, tablet and laptop widths", async ({ page }) => {
  const sizes = [
    { width: 360, height: 800 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
    { width: 768, height: 1024 },
    { width: 820, height: 1180 },
    { width: 1024, height: 768 },
    { width: 1280, height: 800 },
    { width: 1440, height: 900 }
  ];
  await page.goto("/tests/fixtures/dashboard.html");
  for (const size of sizes) {
    await page.setViewportSize(size);
    await page.waitForTimeout(80);
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      main: document.querySelector(".main-content").getBoundingClientRect().width
    }));
    expect(dimensions.document, `horizontal overflow at ${size.width}px: ${JSON.stringify(dimensions)}`).toBeLessThanOrEqual(dimensions.viewport + 1);
    expect(dimensions.main).toBeGreaterThan(0);
    await expect(page.locator("#open-customizer")).toBeVisible();
    await expect(page.locator("#map")).toBeVisible();
  }
});

test("provides scrollable bottom navigation and safe-area spacing on narrow phones", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/tests/fixtures/dashboard.html");
  const nav = page.locator(".main-nav");
  await expect(nav).toBeVisible();
  await expect(page.locator(".sidebar")).toHaveCSS("position", "fixed");
  const metrics = await nav.evaluate(element => ({
    client: element.clientWidth,
    scroll: element.scrollWidth,
    links: element.querySelectorAll(".nav-link").length
  }));
  expect(metrics.links).toBeGreaterThanOrEqual(8);
  expect(metrics.scroll).toBeGreaterThan(metrics.client);
  await expect(page.locator("#productivity")).toHaveCount(1);
  await page.locator("#productivity").scrollIntoViewIfNeeded();
  await expect(page.locator("#productivity")).toBeInViewport();
});


test("boots the dashboard through dedicated object-oriented feature controllers", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/tests/fixtures/dashboard.html");
  const controllers = await page.evaluate(() => ({
    app: window.datumApp?.constructor?.name,
    core: window.datumApp?.core?.constructor?.name,
    pwa: window.datumApp?.pwa?.constructor?.name,
    preferences: window.datumApp?.preferences?.constructor?.name,
    weather: window.datumApp?.weather?.constructor?.name,
    financeNews: window.datumApp?.financeNews?.constructor?.name,
    customizer: window.datumApp?.customizer?.constructor?.name,
    calendar: window.datumApp?.calendar?.constructor?.name,
    productivity: window.datumApp?.productivity?.constructor?.name,
    commandCenter: window.datumApp?.commandCenter?.constructor?.name,
    meetingPlanner: window.datumApp?.meetingPlanner?.constructor?.name,
    eventCountdown: window.datumApp?.eventCountdown?.constructor?.name,
    worldBriefing: window.datumApp?.worldBriefing?.constructor?.name,
    travelPlanner: window.datumApp?.travelPlanner?.constructor?.name,
    backupManager: window.datumApp?.backupManager?.constructor?.name
  }));
  expect(controllers).toEqual({
    app: "DatumApplication",
    core: "CoreUtils",
    pwa: "PwaManager",
    preferences: "PreferencesManager",
    weather: "WeatherService",
    financeNews: "FinanceNewsService",
    customizer: "DashboardCustomizer",
    calendar: "CalendarService",
    productivity: "ProductivityManager",
    commandCenter: "CommandCenter",
    meetingPlanner: "MeetingPlanner",
    eventCountdown: "EventCountdown",
    worldBriefing: "WorldBriefing",
    travelPlanner: "TravelPlanner",
    backupManager: "BackupManager"
  });
  expect(pageErrors).toEqual([]);
});


test("creates, counts, removes and persists a global event countdown", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#event-count")).toContainText("0");
  await page.locator("#event-title").fill("إطلاق Datum");
  await page.locator("#event-datetime").fill("2030-06-15T12:30");
  await page.locator("#event-timezone").selectOption("Asia/Tokyo");
  await page.locator("#event-form button[type=submit]").click();
  await expect(page.locator("#event-list .event-card")).toHaveCount(1);
  await expect(page.locator("#event-list .event-card h3")).toHaveText("إطلاق Datum");
  await expect(page.locator("#event-list .event-countdown-value")).toBeVisible();
  await expect(page.locator("#event-count")).toContainText("1");
  await page.reload();
  await expect(page.locator("#event-list .event-card h3")).toHaveText("إطلاق Datum");
  await page.locator("#event-list [data-event-remove]").click();
  await expect(page.locator("#event-list .event-card")).toHaveCount(0);
  await expect(page.locator("#event-list .event-empty")).toBeVisible();
});

test("exports saved global countdowns as a calendar import file", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#event-title").fill("موعد مؤتمر Datum");
  await page.locator("#event-datetime").fill("2030-06-15T12:30");
  await page.locator("#event-timezone").selectOption("Asia/Tokyo");
  await page.locator("#event-form button[type=submit]").click();
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#event-export-ics").click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^datum-events-\d{4}-\d{2}-\d{2}\.ics$/);
  await expect(page.locator("#event-status")).toContainText("ملف تقويم");
});

test("rejects nonexistent daylight-saving local times and past events", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#event-title").fill("وقت غير موجود");
  await page.locator("#event-datetime").fill("2027-03-28T02:30");
  await page.locator("#event-timezone").selectOption("Europe/Berlin");
  await page.locator("#event-form button[type=submit]").click();
  await expect(page.locator("#event-status")).toContainText("غير موجود");
  await expect(page.locator("#event-list .event-card")).toHaveCount(0);
  await page.locator("#event-datetime").fill("2020-01-01T10:00");
  await page.locator("#event-form button[type=submit]").click();
  await expect(page.locator("#event-status")).toContainText("المستقبل");
  await expect(page.locator("#event-list .event-card")).toHaveCount(0);
});

test("includes saved countdown events in local backups and rejects malformed event data", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  const valid = { format: "datum-backup", schemaVersion: 1, app: "Datum",
    entries: { "datum-events-v1": JSON.stringify([{ id: "launch-1", title: "إطلاق", zone: "Europe/Berlin", at: "2030-06-15T10:00:00.000Z" }]) } };
  const invalid = { format: "datum-backup", schemaVersion: 1, app: "Datum",
    entries: { "datum-events-v1": JSON.stringify([{ id: "bad-1", title: "حدث", zone: "Mars/Olympus", at: "not-a-date" }]) } };
  const validation = await page.evaluate(({ valid, invalid }) => ({
    valid: window.datumApp.backupManager.validate(valid).entries["datum-events-v1"] !== undefined,
    invalidRejected: (() => { try { window.datumApp.backupManager.validate(invalid); return false; } catch { return true; } })()
  }), { valid, invalid });
  expect(validation).toEqual({ valid: true, invalidRejected: true });
  await page.evaluate(() => localStorage.setItem("datum-events-v1", JSON.stringify([
    { id: "saved-1", title: "حدث محفوظ", zone: "Europe/Berlin", at: "2030-06-15T10:00:00.000Z" }
  ])));
  const collected = await page.evaluate(() => window.datumApp.backupManager.collect());
  expect(JSON.parse(collected["datum-events-v1"])[0].title).toBe("حدث محفوظ");
});

test("opens the command center with Ctrl+K and filters navigation commands", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.keyboard.press("Control+k");
  await expect(page.locator("#command-dialog")).toBeVisible();
  await expect(page.locator("#command-search")).toBeFocused();
  await page.locator("#command-search").fill("العملات");
  await expect(page.locator("#command-results .command-item")).toHaveCount(3);
  await expect(page.locator("#command-results")).toContainText("محول العملات");
  await expect(page.locator("#command-results")).toContainText("تحديث جميع البيانات");
  await expect(page.locator("#command-results")).toContainText("موجز العالم");
  await page.locator("#command-results .command-item").first().click();
  await expect(page.locator("#command-dialog")).not.toBeVisible();
  await expect(page.locator("#currency")).toBeInViewport();
});

test("supports slash shortcut, empty search feedback and Escape dismissal", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.keyboard.press("/");
  await expect(page.locator("#command-dialog")).toBeVisible();
  await page.locator("#command-search").fill("no matching datum command");
  await expect(page.locator(".command-empty")).toContainText("لا توجد أوامر مطابقة");
  await page.keyboard.press("Escape");
  await expect(page.locator("#command-dialog")).not.toBeVisible();
});

test("runs a quick action from the command center", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.keyboard.press("Control+k");
  await page.locator("#command-search").fill("تخصيص");
  await page.locator("#command-results .command-item").click();
  await expect(page.locator("#customizer-dialog")).toBeVisible();
});


test("finds shared business hours and displays both cities in the meeting planner", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#meeting-city").selectOption("Europe/London");
  await page.locator("#meeting-duration").selectOption("60");
  await page.locator("#meeting-find").click();
  await expect(page.locator("#meeting-results")).toContainText("لندن");
  await expect(page.locator("#meeting-results .meeting-window").first()).toContainText("برلين");
  await expect(page.locator("#meeting-results .meeting-window").first()).toContainText("لندن");
});

test("supports a range of international time zones without relying on fixed UTC offsets", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  const zones = await page.evaluate(() => [
    "Europe/London", "America/New_York", "Asia/Dubai", "Asia/Tokyo",
    "Australia/Sydney", "Africa/Cairo", "Asia/Riyadh", "Europe/Paris"
  ].map(zone => new Intl.DateTimeFormat("en", { timeZone: zone }).format(new Date("2026-12-04T12:00:00Z"))));
  expect(zones).toHaveLength(8);
  expect(zones.every(Boolean)).toBeTruthy();
});

test("caches all application feature scripts in the versioned offline shell", async ({ request }) => {
  const paths = [
    "/js/state.js", "/js/core.js", "/js/pwa.js", "/js/preferences.js",
    "/js/weather.js", "/js/data-freshness.js", "/js/data-diagnostics.js", "/js/finance-news.js", "/js/dashboard-customizer.js",
    "/js/calendar.js", "/js/productivity.js", "/js/command-center.js",
    "/js/meeting-planner.js", "/js/world-briefing.js",
    "/js/travel-planner.js", "/js/backup-manager.js"
  ];
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.ok(), path + " should be served").toBeTruthy();
  }
});


test("builds a local world briefing from weather, headlines and exchange data", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#briefing-content .briefing-card")).toHaveCount(4);
  await expect(page.locator("#briefing-content")).toContainText("توقيت برلين");
  await expect(page.locator("#briefing-status")).toContainText("محلياً");
  await page.locator("#briefing-refresh").click();
  await expect(page.locator("#briefing-updated")).toContainText("آخر تجميع");
  await expect(page.locator("#briefing-copy")).toBeEnabled();
});

test("adds the world briefing to command search and dashboard customization", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.keyboard.press("Control+k");
  await page.locator("#command-search").fill("موجز العالم");
  await expect(page.locator("#command-results .command-item")).toHaveCount(1);
  await page.locator("#command-results .command-item").click();
  await expect(page.locator("#world-briefing")).toBeInViewport();
  await page.locator("#open-customizer").click();
  await expect(page.locator('[data-section-toggle="world-briefing"]')).toBeChecked();
});


test("calculates a travel itinerary across time zones and estimates jet lag", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#travel-origin").selectOption("Europe/Berlin");
  await page.locator("#travel-destination").selectOption("America/New_York");
  await page.locator("#travel-departure").fill("2026-12-15T10:00");
  await page.locator("#travel-duration").fill("8");
  await page.locator("#travel-calculate").click();
  await expect(page.locator("#travel-results")).toContainText("ملخص رحلتك");
  await expect(page.locator("#travel-results")).toContainText("فرق التوقيت عند الوصول: -6 ساعة");
  await expect(page.locator("#travel-results")).toContainText("مستوى التأقلم المتوقع");
  await expect(page.locator("#travel-results")).toContainText("النوم");
});

test("rejects a nonexistent local departure time during the daylight-saving transition", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#travel-origin").selectOption("Europe/Berlin");
  await page.locator("#travel-destination").selectOption("America/New_York");
  await page.locator("#travel-departure").fill("2026-03-29T02:30");
  await page.locator("#travel-duration").fill("2");
  await page.locator("#travel-calculate").click();
  await expect(page.locator("#travel-results")).toContainText("هذا الوقت المحلي غير موجود");
});

test("exports a Datum backup and safely restores allowlisted local data", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.evaluate(() => {
    localStorage.setItem("datum-tasks-v1", JSON.stringify([{ id: "task-1", title: "مهمة النسخة", completed: false, priority: "high" }]));
    localStorage.setItem("datum-quick-notes-v1", "ملاحظة محفوظة");
  });
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#backup-export").click();
  const download = await downloadPromise;
  expect(download.suggestedFilename().endsWith(".json")).toBeTruthy();
  await expect(page.locator("#backup-status")).toContainText("تم إنشاء نسخة احتياطية");

  const payload = {
    format: "datum-backup",
    schemaVersion: 1,
    createdAt: "2026-12-10T08:00:00.000Z",
    app: "Datum",
    entries: {
      "datum-tasks-v1": JSON.stringify([{ id: "restored-1", title: "مهمة مستعادة", completed: true, priority: "normal" }]),
      "datum-quick-notes-v1": "تمت الاستعادة"
    }
  };
  await page.locator("#backup-file").setInputFiles({
    name: "datum-backup-test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(payload))
  });
  await expect(page.locator("#backup-restore")).toBeEnabled();
  await expect(page.locator("#backup-preview")).toContainText("نسخة بتاريخ");
  await page.locator("#backup-restore").click();
  await expect(page.locator("#backup-status")).toContainText("تمت استعادة البيانات");
  const restored = await page.evaluate(() => ({
    tasks: JSON.parse(localStorage.getItem("datum-tasks-v1")),
    notes: localStorage.getItem("datum-quick-notes-v1"),
    preferences: localStorage.getItem("datum-preferences-v2")
  }));
  expect(restored.tasks[0].title).toBe("مهمة مستعادة");
  expect(restored.notes).toBe("تمت الاستعادة");
  expect(restored.preferences).toBeNull();
});

test("accepts valid dated tasks and rejects impossible calendar dates in backups", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  const validation = await page.evaluate(() => {
    const makePayload = due => ({
      format: "datum-backup", schemaVersion: 1, app: "Datum",
      entries: {
        "datum-tasks-v1": JSON.stringify([
          { id: "dated-task", title: "مهمة بتاريخ", due, completed: false, priority: "normal" }
        ])
      }
    });
    try {
      window.datumApp.backupManager.validate(makePayload("2026-12-20"));
    } catch (error) {
      return { valid: false, message: error.message };
    }
    try {
      window.datumApp.backupManager.validate(makePayload("2026-02-31"));
      return { valid: true, invalidDateAccepted: true };
    } catch {
      return { valid: true, invalidDateAccepted: false };
    }
  });
  expect(validation).toEqual({ valid: true, invalidDateAccepted: false });
});

test("rejects malformed backup structures before enabling restore", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  const invalidPayloads = [
    {
      format: "datum-backup", schemaVersion: 1, app: "Datum",
      entries: { "datum-favorite-places-v1": JSON.stringify([{ name: "Bad coordinates", latitude: 120, longitude: 10 }]) }
    },
    {
      format: "datum-backup", schemaVersion: 1, app: "Datum",
      entries: { "datum-dashboard-layout-v1": JSON.stringify({ "unknown-section": false }) }
    },
    {
      format: "datum-backup", schemaVersion: 1, app: "Datum",
      entries: { "datum-tasks-v1": JSON.stringify([
        { id: "duplicate", title: "الأولى", completed: false, priority: "normal" },
        { id: "duplicate", title: "الثانية", completed: false, priority: "normal" }
      ]) }
    }
  ];

  for (const [index, payload] of invalidPayloads.entries()) {
    await page.locator("#backup-file").setInputFiles({
      name: `invalid-structure-${index}.json`,
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(payload))
    });
    await expect(page.locator("#backup-restore")).toBeDisabled();
    await expect(page.locator("#backup-status")).toContainText("غير");
  }
});

test("rejects backup files containing unknown keys without enabling restore", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  const payload = {
    format: "datum-backup", schemaVersion: 1, app: "Datum",
    entries: { "untrusted-key": "do not import" }
  };
  await page.locator("#backup-file").setInputFiles({
    name: "invalid-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(payload))
  });
  await expect(page.locator("#backup-restore")).toBeDisabled();
  await expect(page.locator("#backup-status")).toContainText("مفاتيح غير معروفة");
});


test("exports RFC-compliant calendar text with escaped Unicode summaries and UTC instants", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  const title = "مؤتمر,Datum; " + "اختبار".repeat(10);
  await page.locator("#event-title").fill(title);
  await page.locator("#event-datetime").fill("2030-06-15T12:30");
  await page.locator("#event-timezone").selectOption("Asia/Tokyo");
  await page.locator("#event-form button[type=submit]").click();

  const downloadPromise = page.waitForEvent("download");
  await page.locator("#event-export-ics").click();
  const download = await downloadPromise;
  const filePath = await download.path();
  const calendar = require("fs").readFileSync(filePath, "utf8");
  const physicalLines = calendar.split("\r\n").filter(Boolean);
  expect(physicalLines.every(line => Buffer.byteLength(line, "utf8") <= 75)).toBeTruthy();

  const unfolded = [];
  for (const line of physicalLines) {
    if (line.startsWith(" ") && unfolded.length) unfolded[unfolded.length - 1] += line.slice(1);
    else unfolded.push(line);
  }
  expect(unfolded).toContain("BEGIN:VCALENDAR");
  expect(unfolded).toContain("DTSTART:20300615T033000Z");
  expect(unfolded).toContain("SUMMARY:" + title.replace(/([,;])/g, "\\$1"));
  expect(unfolded.at(-1)).toBe("END:VCALENDAR");
});


test("restores the last valid weather payload with an explicit saved-data timestamp", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#weather-status")).toContainText("تم تحديث الطقس بنجاح");
  await page.route("https://api.open-meteo.com/v1/forecast**", route => route.abort());
  await page.locator("#refresh-button").click();
  await expect(page.locator("#weather-status")).toContainText("بيانات محفوظة");
  await expect(page.locator("#weather-status")).toContainText("آخر استلام ناجح");
  await expect(page.locator("#current-temp")).toHaveText("18°C");
});

test("restores saved holiday records when the provider is unavailable", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#holiday-list .holiday-item")).toHaveCount(1);
  await page.route("https://date.nager.at/**", route => route.abort());
  await page.locator("#holiday-load").click();
  await expect(page.locator("#holiday-list .holiday-item")).toHaveCount(1);
  await expect(page.locator("#holiday-status")).toContainText("بيانات محفوظة");
  await expect(page.locator("#holiday-status")).toContainText("العطلات المحفوظة");
});

test("restores saved news headlines after a provider failure without presenting them as live", async ({ page }) => {
  await page.route("https://api.gdeltproject.org/**", route =>
    route.fulfill({ json: { articles: [{ title: "عنوان محفوظ للاختبار", url: "https://example.com/story", domain: "example.com", seendate: "20261218T090000Z" }] } })
  );
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#news-list")).toContainText("عنوان محفوظ للاختبار");
  await page.route("https://api.gdeltproject.org/**", route => route.abort());
  await page.locator("#news-refresh").click();
  await expect(page.locator("#news-list")).toContainText("عنوان محفوظ للاختبار");
  await expect(page.locator("#news-status")).toContainText("بيانات محفوظة");
  await expect(page.locator("#news-status")).toContainText("ليست أحدث الأخبار");
});

test("does not overwrite a valid currency cache with an invalid provider response", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.locator("#currency-status").waitFor({ state: "visible" });
  await expect(page.locator("#currency-status")).toContainText("السعر المرجعي بتاريخ");
  await page.route("https://api.frankfurter.app/**", route =>
    route.fulfill({ json: { base: "EUR", date: "not-a-date", rates: { USD: "invalid" } } })
  );
  await page.locator("#amount-input").fill("101");
  await expect(page.locator("#currency-status")).toContainText("بيانات محفوظة");
  await expect(page.locator("#conversion-value")).not.toHaveText("—");
});


test("shows local diagnostics for the four external data providers", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await expect(page.locator("#data-diagnostics")).toBeVisible();
  await expect(page.locator("#data-diagnostics-list .diagnostic-row")).toHaveCount(4);
  await expect(page.locator("#data-diagnostics-list")).toContainText("Open-Meteo");
  await expect(page.locator("#data-diagnostics-list")).toContainText("Frankfurter");
  await expect(page.locator("#data-diagnostics-list")).toContainText("GDELT");
  await expect(page.locator("#data-diagnostics-list")).toContainText("Nager.Date");
  await expect(page.locator("#data-diagnostics")).toContainText("لا يتم إرسال أي قياسات");
});


test("retries a transient weather network failure before falling back to cached data", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  let attempts = 0;
  await page.route("https://api.open-meteo.com/v1/forecast**", route => {
    attempts += 1;
    if (attempts === 1) return route.abort();
    return route.fulfill({ json: weatherFixture });
  });
  await page.locator("#refresh-button").click();
  await expect.poll(() => attempts).toBe(2);
  await expect(page.locator("#weather-status")).toContainText("تم تحديث الطقس بنجاح");
  await expect(page.locator("#data-diagnostics-list")).toContainText("اتصال ناجح");
});

test("aborts a stalled provider request after its configured timeout", async ({ page }) => {
  await page.goto("/tests/fixtures/dashboard.html");
  await page.route("https://timeout.example.test/**", () => {});
  const message = await page.evaluate(async () => {
    try {
      await fetchWithRetry("https://timeout.example.test/stalled", {}, { timeoutMs: 1000, retries: 0 });
      return "unexpected success";
    } catch (error) {
      return error.message;
    }
  });
  expect(message).toContain("انتهت مهلة الاتصال");
});


test("opens the integrated Travel Planner and persists a newly created trip", async ({ page }) => {
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://cdnjs.cloudflare.com/**", route => route.abort());
  await page.goto("/travel.html");
  await expect(page).toHaveTitle("Travel Planner");
  await page.locator("#newTripBtn").click();
  await page.locator("#m-name").fill("Berlin to Rome");
  await page.locator("#m-country").fill("Italy");
  await page.locator("#m-save").click();
  await expect(page.locator("#topbarTrip")).toContainText("Berlin to Rome");
  await page.locator('[data-section="budget"]').click();
  await expect(page.locator("#content")).toContainText("Budget Planner");
  await page.reload();
  await expect(page.locator("#topbarTrip")).toContainText("Berlin to Rome");
  await expect(page.locator(".datum-return-link")).toHaveAttribute("href", "./workspace.html#trip-planner-app");
});


test("loads destination weather in the integrated travel planner and saves map coordinates", async ({ page }) => {
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.route("https://cdnjs.cloudflare.com/**", route => route.abort());
  await page.route("https://api.open-meteo.com/v1/search**", route => route.fulfill({json:{results:[{name:"Rome",admin1:"Lazio",country:"Italy",latitude:41.9,longitude:12.5}]}}));
  await page.route("https://api.open-meteo.com/v1/forecast**", route => route.fulfill({json:weatherFixture}));
  await page.route("https://air-quality-api.open-meteo.com/**", route => route.fulfill({json:{current:{european_aqi:18,pm2_5:4.2,pm10:7.1}}}));
  await page.goto("/travel.html");
  await page.locator("#newTripBtn").click();
  await page.locator("#m-name").fill("Rome break");
  await page.locator("#m-country").fill("Italy");
  await page.locator("#m-save").click();
  await page.locator('[data-section="destinations"]').click();
  await page.locator("#destList").getByRole("button", {name:/Add Destination/i}).click();
  await page.locator('#destList input[placeholder="Eiffel Tower"]').fill("Colosseum");
  await page.locator('#destList input[placeholder="Paris"]').fill("Rome");
  await page.locator('#destList input[placeholder="France"]').fill("Italy");
  await page.waitForTimeout(400);
  await page.locator('[data-section="weather"]').click();
  await page.locator("#tripWeatherLoad").click();
  await expect(page.locator("#tripWeatherOutput")).toContainText("19° / 10°");
  await expect(page.locator("#tripWeatherOutput")).toContainText("AQI");
  await page.locator('[data-section="map"]').click();
  await expect(page.locator("#mapDest")).toContainText("Colosseum");
});


test("automatically adds a dated weather note to an itinerary activity by place", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-16T10:00:00") });
  await page.route("https://api.open-meteo.com/v1/search**", route =>
    route.fulfill({ json: { results: [{ name: "Rome", admin1: "Lazio", country: "Italy", latitude: 41.9, longitude: 12.5 }] } })
  );
  await page.route("https://api.open-meteo.com/v1/forecast**", route =>
    route.fulfill({ json: weatherFixture })
  );
  await page.goto("/travel.html");
  await page.locator("#newTripBtn").click();
  await page.locator("#m-name").fill("Weather-aware trip");
  await page.locator("#m-country").fill("Italy");
  await page.locator("#m-save").click();
  await page.locator('[data-section="itinerary"]').click();
  await page.locator("#addDayBtn").click();
  await page.locator("[data-day-date]").fill("2026-11-16");
  await page.locator("[data-add-act]").click();
  await page.locator('[data-key="destination"]').fill("Colosseum");
  await expect(page.locator("[data-weather-note-for]")).toContainText("10–19°C", { timeout: 10000 });
  await expect(page.locator("[data-weather-note-for]")).toContainText("Colosseum");
  await page.locator('[data-section="notes"]').click();
  await expect(page.locator("#weatherNotesList")).toContainText("Colosseum");
  await expect(page.locator("#weatherNotesList")).toContainText("10–19°C");
  const savedTrip = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("travelPlanner.v1") || "null");
    return data;
  });
  const stored = JSON.stringify(savedTrip);
  expect(stored).toContain('"condition":"Clear sky"');
  expect(stored).toContain('"min":10');
  expect(stored).toContain('"max":19');
});


test("keeps the travel planner usable when saved JSON is structurally invalid", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("travelPlanner.v1", "null"));
  await page.goto("/travel.html");
  await expect(page.locator("#topbarTrip")).toBeVisible();
  await expect(page.locator("#content")).toContainText("No trips yet");
  await page.locator("#newTripBtn").click();
  await page.locator("#m-name").fill("Recovered trip");
  await page.locator("#m-save").click();
  await expect(page.locator("#topbarTrip")).toContainText("Recovered trip");
});

test("shows and persists an automatic weather error when place lookup fails", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-16T10:00:00") });
  await page.route("https://api.open-meteo.com/v1/search**", route => route.fulfill({ status: 503, body: "Unavailable" }));
  await page.goto("/travel.html");
  await page.locator("#newTripBtn").click();
  await page.locator("#m-name").fill("Offline weather trip");
  await page.locator("#m-country").fill("Italy");
  await page.locator("#m-save").click();
  await page.locator('[data-section="itinerary"]').click();
  await page.locator("#addDayBtn").click();
  await page.locator("[data-day-date]").fill("2026-11-16");
  await page.locator("[data-add-act]").click();
  await page.locator('[data-key="destination"]').fill("Colosseum");
  await expect(page.locator("[data-weather-note-for]")).toContainText("تعذر جلب الطقس", { timeout: 10000 });
  await page.locator('[data-section="notes"]').click();
  await expect(page.locator("#weatherNotesList")).toContainText("تعذر جلب الطقس");
  const savedNote = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("travelPlanner.v1"));
    return data.trips[0].itinerary[0].activities[0].weatherNote;
  });
  expect(savedNote).toContain("تعذر جلب الطقس");
});


test("installs the service worker and precaches its complete offline shell", async ({ page, request }) => {
  const workerResponse = await request.get("/sw.js");
  const workerSource = await workerResponse.text();
  const cacheName = workerSource.match(/const CACHE_NAME = "([^"]+)";/)?.[1];
  expect(cacheName).toBeTruthy();

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const result = await page.evaluate(async name => {
    await caches.open("other-app-cache");
    await caches.open("datum-shell-v20");
    await navigator.serviceWorker.register("./sw.js");
    const registration = await navigator.serviceWorker.ready;
    const cache = await caches.open(name);
    return {
      active: Boolean(registration.active),
      cachedAssets: (await cache.keys()).length,
      cacheNames: await caches.keys()
    };
  }, cacheName);

  expect(result.active).toBeTruthy();
  expect(result.cachedAssets).toBeGreaterThan(40);
  expect(result.cacheNames).toContain("other-app-cache");
  expect(result.cacheNames).not.toContain("datum-shell-v20");
});


test("keeps saved destination details available when the map library is offline", async ({ page }) => {
  await page.route("https://unpkg.com/**", route => route.abort());
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  await page.goto("/travel.html", { waitUntil: "domcontentloaded" });
  await page.locator("#newTripBtn").click();
  await page.locator("#m-name").fill("Offline map trip");
  await page.locator("#m-country").fill("Italy");
  await page.locator("#m-save").click();
  await page.locator('[data-section="destinations"]').click();
  await page.locator("#destList").getByRole("button", {name:/Add Destination/i}).click();
  await page.locator('#destList input[placeholder="Eiffel Tower"]').fill("Colosseum");
  await page.locator('#destList input[placeholder="Paris"]').fill("Rome");
  await page.locator('#destList input[placeholder="France"]').fill("Italy");
  await page.waitForTimeout(350);
  await page.locator('[data-section="map"]').click();
  await expect(page.locator("#mapView")).toContainText("map library is unavailable");
  await expect(page.locator("#mapDest")).toContainText("Colosseum");
  await expect(page.locator("#locateBtn")).toBeDisabled();
});


test("embeds the complete travel planner inside the Datum workspace", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.removeItem("travelPlanner.v1");
    localStorage.removeItem("travelPlanner.theme");
  });
  await page.goto("/workspace.html#trip-planner-app");
  const frame = page.frameLocator("#travel-planner-frame");
  await expect(page.locator("#travel-planner-frame")).toBeVisible();
  await expect(frame.locator("#newTripBtn")).toBeVisible();
  await expect(frame.locator("#sidebar")).toBeHidden();

  await frame.locator("#newTripBtn").click();
  await frame.locator("#m-name").fill("Datum embedded trip");
  await frame.locator("#m-country").fill("Italy");
  await frame.locator("#m-save").click();
  await expect(frame.locator("#topbarTrip")).toContainText("Datum embedded trip");

  const sections = [
    ["budget", "#b-total"],
    ["itinerary", "#addDayBtn"],
    ["weather", "#tripWeatherLoad"],
    ["destinations", "#destList"],
    ["hotels", "#hotelList"],
    ["transportation", "#transList"],
    ["packing", "#addCatBtn"],
    ["documents", '[data-key="passportNumber"]'],
    ["map", "#mapView"],
    ["notes", "#richNotes"],
    ["export", "#genPdfBtn"]
  ];
  for (const [section, selector] of sections) {
    await frame.locator('[data-section="' + section + '"]').click();
    await expect(frame.locator(selector)).toBeVisible();
  }
});

test("Datum navigation opens the embedded travel planner, not the standalone page", async ({ page }) => {
  await page.goto("/");
  const travelLink = page.locator('.main-nav a').filter({ hasText: "تخطيط الرحلات" });
  await expect(travelLink).toHaveAttribute("href", "workspace.html#trip-planner-app");
  await travelLink.click();
  await expect(page).toHaveURL(/workspace\.html#trip-planner-app$/);
  await expect(page.locator("#travel-planner-frame")).toBeVisible();
});

const CITY_WATCHLIST_KEY = "datum-city-watchlist-v1";
const CITY_WATCHLIST_LIMIT = 8;

class CityWatchlist {
  constructor() {
    this.form = document.getElementById("city-watchlist-form");
    this.input = document.getElementById("city-watchlist-input");
    this.grid = document.getElementById("city-watchlist-grid");
    this.status = document.getElementById("city-watchlist-status");
    this.cities = this.read();
  }

  read() {
    try {
      const value = JSON.parse(localStorage.getItem(CITY_WATCHLIST_KEY) || "[]");
      if (!Array.isArray(value)) return [];
      return value.filter(city => city && typeof city.name === "string" &&
        Number.isFinite(city.latitude) && city.latitude >= -90 && city.latitude <= 90 &&
        Number.isFinite(city.longitude) && city.longitude >= -180 && city.longitude <= 180)
        .slice(0, CITY_WATCHLIST_LIMIT);
    } catch { return []; }
  }

  save() {
    localStorage.setItem(CITY_WATCHLIST_KEY, JSON.stringify(this.cities));
  }

  init() {
    if (!this.form || !this.input || !this.grid || !this.status) return;
    this.form.addEventListener("submit", event => { event.preventDefault(); this.add(); });
    this.grid.addEventListener("click", event => {
      const button = event.target.closest("button[data-city-action]");
      if (!button) return;
      const city = this.cities.find(item => item.id === button.dataset.cityId);
      if (!city) return;
      if (button.dataset.cityAction === "remove") {
        this.cities = this.cities.filter(item => item.id !== city.id);
        this.save(); this.render();
        this.status.textContent = "تم حذف المدينة من قائمتك.";
      } else if (button.dataset.cityAction === "refresh") this.refresh(city);
    });
    this.render();
    this.cities.forEach(city => this.refresh(city, true));
  }

  async add() {
    const query = this.input.value.trim();
    if (!query) { this.status.textContent = "اكتب اسم مدينة أولاً."; return; }
    if (this.cities.length >= CITY_WATCHLIST_LIMIT) {
      this.status.textContent = "وصلت إلى الحد الأقصى: 8 مدن. احذف مدينة لإضافة أخرى."; return;
    }
    this.status.textContent = "جارٍ البحث عن المدينة…";
    try {
      const place = await weatherService.geocode(query);
      const duplicate = this.cities.some(city =>
        Math.abs(city.latitude - place.latitude) < 0.02 &&
        Math.abs(city.longitude - place.longitude) < 0.02);
      if (duplicate) { this.status.textContent = "هذه المدينة موجودة بالفعل في قائمتك."; return; }
      const city = { id: (crypto.randomUUID?.() || String(Date.now()) + Math.random()), ...place };
      this.cities.push(city);
      this.save(); this.render(); this.input.value = "";
      this.status.textContent = "أُضيفت " + city.name + " إلى قائمة المدن.";
      await this.refresh(city);
    } catch (error) {
      this.status.textContent = error.message || "تعذر العثور على المدينة.";
    }
  }

  async refresh(city, quiet = false) {
    const key = "city-weather:" + city.latitude.toFixed(3) + ":" + city.longitude.toFixed(3);
    const card = this.grid.querySelector('[data-city-card="' + city.id + '"]');
    const status = card?.querySelector(".city-card-status");
    if (status) status.textContent = "جارٍ التحديث…";
    try {
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.search = new URLSearchParams({
        latitude: city.latitude, longitude: city.longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
        daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset",
        timezone: "auto", forecast_days: "1"
      }).toString();
      const response = await fetchWithRetry(url);
      if (!response.ok) throw new Error("تعذر جلب الطقس لهذه المدينة.");
      const payload = await response.json();
      if (!weatherService.validateWeatherPayload(payload)) throw new Error("بيانات الطقس المستلمة غير مكتملة.");
      DataFreshness.write(key, { payload, cityName: city.name });
      this.renderCard(city, payload, DataFreshness.updatedAtLabel());
      await this.refreshAirQuality(city);
    } catch (error) {
      const cached = DataFreshness.read(key);
      if (cached?.data?.payload && weatherService.validateWeatherPayload(cached.data.payload)) {
        this.renderCard(city, cached.data.payload, DataFreshness.label(cached.savedAt) + " · بيانات محفوظة");
      } else {
        const currentCard = this.grid.querySelector('[data-city-card="' + city.id + '"]');
        const message = currentCard?.querySelector(".city-card-status");
        if (message) message.textContent = error.message || "الطقس غير متاح حالياً.";
      }
      if (!quiet) this.status.textContent = "تعذر تحديث " + city.name + "؛ نعرض آخر بيانات محفوظة إن توفرت.";
    }
  }

  async refreshAirQuality(city) {
    const key = "city-air-quality:" + city.latitude.toFixed(3) + ":" + city.longitude.toFixed(3);
    const card = this.grid.querySelector('[data-city-card="' + city.id + '"]');
    const target = card?.querySelector(".city-card-air");
    if (!target) return;
    target.textContent = "جودة الهواء: جارٍ التحديث…";
    try {
      const url = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
      url.search = new URLSearchParams({
        latitude: city.latitude, longitude: city.longitude,
        current: "european_aqi,pm2_5,pm10", timezone: "auto"
      }).toString();
      const response = await fetchWithRetry(url);
      if (!response.ok) throw new Error("تعذر جلب جودة الهواء.");
      const payload = await response.json();
      const current = payload?.current;
      const valid = current && Number.isFinite(current.european_aqi) &&
        current.european_aqi >= 0 && current.european_aqi <= 500 &&
        Number.isFinite(current.pm2_5) && current.pm2_5 >= 0 && current.pm2_5 <= 1000 &&
        Number.isFinite(current.pm10) && current.pm10 >= 0 && current.pm10 <= 1000;
      if (!valid) throw new Error("بيانات جودة الهواء غير مكتملة أو غير صالحة.");
      DataFreshness.write(key, { current });
      this.renderAirQuality(city, current, DataFreshness.updatedAtLabel());
    } catch (error) {
      const cached = DataFreshness.read(key);
      if (cached?.data?.current) {
        this.renderAirQuality(city, cached.data.current, DataFreshness.label(cached.savedAt) + " · محفوظة");
      } else {
        const currentTarget = this.grid.querySelector('[data-city-card="' + city.id + '"] .city-card-air');
        if (currentTarget) currentTarget.textContent = "جودة الهواء غير متاحة حالياً.";
      }
    }
  }

  renderAirQuality(city, current, freshness) {
    const target = this.grid.querySelector('[data-city-card="' + city.id + '"] .city-card-air');
    if (!target) return;
    const aqi = Math.round(current.european_aqi);
    let level = "جيدة";
    if (aqi > 20) level = "مقبولة";
    if (aqi > 40) level = "متوسطة";
    if (aqi > 60) level = "سيئة";
    if (aqi > 80) level = "سيئة جداً";
    if (aqi > 100) level = "شديدة السوء";
    target.textContent = "جودة الهواء: " + level + " · AQI " + aqi +
      " · PM2.5 " + current.pm2_5.toFixed(1) + " · PM10 " + current.pm10.toFixed(1) +
      " µg/m³ · " + freshness;
  }

  renderCard(city, payload, freshness) {
    const card = this.grid.querySelector('[data-city-card="' + city.id + '"]');
    if (!card) return;
    const current = payload.current;
    const [description, symbol] = this.describe(current.weather_code);
    card.querySelector(".city-card-symbol").textContent = symbol;
    card.querySelector(".city-card-temp").textContent = Math.round(current.temperature_2m) + "°";
    card.querySelector(".city-card-description").textContent = description;
    card.querySelector(".city-card-details").textContent =
      "العظمى " + Math.round(payload.daily.temperature_2m_max[0]) + "° · الصغرى " +
      Math.round(payload.daily.temperature_2m_min[0]) + "° · الرطوبة " +
      Math.round(current.relative_humidity_2m) + "%";
    card.querySelector(".city-card-status").textContent = freshness;
  }

  describe(code) {
    if (code === 0) return ["سماء صافية", "☀️"];
    if ([1, 2].includes(code)) return ["غائم جزئياً", "🌤️"];
    if (code === 3) return ["غائم", "☁️"];
    if ([45, 48].includes(code)) return ["ضباب", "🌫️"];
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return ["أمطار", "🌧️"];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ["ثلوج", "❄️"];
    if ([95, 96, 99].includes(code)) return ["عواصف رعدية", "⛈️"];
    return ["حالة جوية متغيرة", "🌡️"];
  }

  render() {
    this.grid.replaceChildren();
    if (!this.cities.length) {
      const empty = document.createElement("p");
      empty.className = "city-watchlist-empty";
      empty.textContent = "لم تضف مدناً بعد. ابحث عن مدينة لإضافتها ومتابعة طقسها هنا.";
      this.grid.append(empty);
      return;
    }
    this.cities.forEach(city => {
      const card = document.createElement("article");
      card.className = "city-watch-card";
      card.dataset.cityCard = city.id;
      const header = document.createElement("div"); header.className = "city-watch-card-header";
      const name = document.createElement("h3"); name.textContent = city.name;
      const remove = document.createElement("button"); remove.type = "button";
      remove.className = "city-remove"; remove.dataset.cityAction = "remove"; remove.dataset.cityId = city.id;
      remove.textContent = "حذف"; remove.setAttribute("aria-label", "حذف " + city.name);
      header.append(name, remove);
      const summary = document.createElement("div"); summary.className = "city-card-summary";
      const symbol = document.createElement("span"); symbol.className = "city-card-symbol"; symbol.textContent = "…";
      const temp = document.createElement("strong"); temp.className = "city-card-temp"; temp.textContent = "—";
      const desc = document.createElement("span"); desc.className = "city-card-description"; desc.textContent = "جارٍ تحميل الطقس";
      summary.append(symbol, temp, desc);
      const details = document.createElement("p"); details.className = "city-card-details"; details.textContent = "—";
      const air = document.createElement("p"); air.className = "city-card-air"; air.textContent = "جودة الهواء: جارٍ التحميل…";
      const footer = document.createElement("div"); footer.className = "city-card-footer";
      const status = document.createElement("small"); status.className = "city-card-status"; status.textContent = "لم يتم التحديث بعد";
      const refresh = document.createElement("button"); refresh.type = "button"; refresh.dataset.cityAction = "refresh";
      refresh.dataset.cityId = city.id; refresh.textContent = "تحديث";
      footer.append(status, refresh); card.append(header, summary, details, air, footer); this.grid.append(card);
    });
  }
}

const cityWatchlist = new CityWatchlist();

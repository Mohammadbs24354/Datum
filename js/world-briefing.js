// Local-first briefing assembled from the dashboard's already loaded data.
// This is a transparent summary, not an AI-generated news analysis.
class WorldBriefing {
  constructor() {
    this.container = document.getElementById("briefing-content");
    this.status = document.getElementById("briefing-status");
    this.updated = document.getElementById("briefing-updated");
    this.refreshButton = document.getElementById("briefing-refresh");
    this.copyButton = document.getElementById("briefing-copy");
    this.observer = null;
    this.lastText = "";
  }

  getWeatherSignals() {
    const current = latestWeatherPayload?.current;
    const daily = latestWeatherPayload?.daily;
    if (!current) return ["الطقس", "لا تتوفر بيانات الطقس بعد. حدّث الطقس لبدء الملخص.", "neutral"];

    const temperature = Math.round(current.temperature_2m);
    const rain = daily?.precipitation_probability_max?.[0];
    const uv = daily?.uv_index_max?.[0];
    const wind = Math.round(current.wind_speed_10m || 0);
    const description = document.getElementById("weather-description")?.textContent || "حالة الطقس";
    const details = [temperature + "°", description, Number.isFinite(rain) ? "احتمال المطر " + rain + "%" : "", Number.isFinite(uv) ? "UV " + uv : "", "الرياح " + wind + " كم/س"].filter(Boolean).join(" · ");
    const signals = [];
    if (Number.isFinite(rain) && rain >= 60) signals.push("احمل مظلة؛ احتمال الهطول مرتفع (" + rain + "%).");
    if (Number.isFinite(uv) && uv >= 6) signals.push("مؤشر الأشعة فوق البنفسجية مرتفع؛ قلّل التعرض المباشر للشمس.");
    if (temperature <= 3) signals.push("الطقس بارد؛ خطط للملابس والتنقل وفقاً لذلك.");
    if (temperature >= 30) signals.push("الطقس حار؛ انتبه للترطيب وفترات الراحة.");
    if (!signals.length) signals.push("لا توجد إشارة طقس استثنائية وفق البيانات الحالية.");
    return ["الطقس في " + (document.getElementById("weather-city")?.textContent || "الموقع المحدد"), details + " — " + signals.join(" "), rain >= 60 || uv >= 6 ? "warning" : "positive"];
  }

  getNewsSignals() {
    const titles = [...document.querySelectorAll("#news-list .news-card h3")]
      .map(node => node.textContent.trim()).filter(Boolean).slice(0, 3);
    if (!titles.length) return ["الأخبار", "لم تُحمّل عناوين إخبارية بعد. افتح قسم أخبار العالم أو حدّثه.", "neutral"];
    return ["أبرز العناوين", titles.map((title, index) => (index + 1) + ". " + title).join("  |  "), "info"];
  }

  getFinanceSignals() {
    const date = document.getElementById("rate-date")?.textContent?.trim();
    const rate = document.getElementById("conversion-rate")?.textContent?.trim();
    if (!date || date === "—" || !rate) return ["الأسواق والعملات", "لم يكتمل تحميل سعر الصرف المرجعي بعد.", "neutral"];
    return ["العملات", rate + " · تاريخ السعر المرجعي: " + date + ". الأسعار إرشادية وليست أسعار تنفيذ مصرفية.", "info"];
  }

  createCard(title, body, tone) {
    const article = document.createElement("article");
    article.className = "briefing-card briefing-" + tone;
    const heading = document.createElement("h3");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = body;
    article.append(heading, paragraph);
    return article;
  }

  buildText(cards, timestamp) {
    return ["DATUM — موجز العالم", "آخر تجميع: " + timestamp, ...cards.map(([title, body]) => title + ": " + body)].join("\n\n");
  }

  render() {
    const now = new Date();
    const timestamp = new Intl.DateTimeFormat("ar", {
      timeZone: "Europe/Berlin", dateStyle: "full", timeStyle: "short"
    }).format(now);
    const cards = [this.getWeatherSignals(), this.getNewsSignals(), this.getFinanceSignals()];
    const context = ["توقيت برلين", new Intl.DateTimeFormat("ar", {
      timeZone: "Europe/Berlin", weekday: "long", hour: "2-digit", minute: "2-digit", day: "numeric", month: "long"
    }).format(now) + " · " + (navigator.onLine ? "الاتصال بالإنترنت متاح" : "أنت غير متصل؛ قد تكون البيانات المعروضة قديمة."), navigator.onLine ? "positive" : "warning"];
    cards.push(context);
    this.container.replaceChildren(...cards.map(card => this.createCard(...card)));
    this.updated.textContent = "آخر تجميع: " + timestamp;
    this.lastText = this.buildText(cards, timestamp);
    this.status.textContent = "تم تجميع الموجز محلياً من بيانات اللوحة المتاحة؛ لا يُنشئ تنبؤات أو تحليلات غير موثقة.";
  }

  async copy() {
    if (!this.lastText) this.render();
    try {
      await navigator.clipboard.writeText(this.lastText);
      this.status.textContent = "تم نسخ موجز العالم.";
    } catch {
      this.status.textContent = "تعذر النسخ تلقائياً. يمكنك تحديد النص من الموجز ونسخه يدوياً.";
    }
  }

  init() {
    if (!this.container || !this.status || !this.refreshButton || !this.copyButton) return;
    this.refreshButton.addEventListener("click", () => this.render());
    this.copyButton.addEventListener("click", () => this.copy());
    this.render();
    const targets = ["weather-status", "news-list", "rate-date", "conversion-rate"];
    this.observer = new MutationObserver(() => this.render());
    targets.forEach(id => {
      const target = document.getElementById(id);
      if (target) this.observer.observe(target, { childList: true, subtree: true, characterData: true });
    });
    window.addEventListener("online", () => this.render());
    window.addEventListener("offline", () => this.render());
  }
}

const worldBriefing = new WorldBriefing();

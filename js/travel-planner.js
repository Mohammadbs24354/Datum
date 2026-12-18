// Travel time-zone planner with DST-aware local-time conversion and practical jet-lag guidance.
class TravelPlanner {
  constructor() {
    this.lastSummary = "";
    this.zones = [
      ["Europe/Berlin", "برلين · ألمانيا"], ["Europe/London", "لندن · المملكة المتحدة"],
      ["America/New_York", "نيويورك · الولايات المتحدة"], ["America/Los_Angeles", "لوس أنجلوس · الولايات المتحدة"],
      ["Asia/Dubai", "دبي · الإمارات"], ["Asia/Riyadh", "الرياض · السعودية"],
      ["Africa/Cairo", "القاهرة · مصر"], ["Asia/Amman", "عمّان · الأردن"],
      ["Asia/Tokyo", "طوكيو · اليابان"], ["Asia/Singapore", "سنغافورة"],
      ["Australia/Sydney", "سيدني · أستراليا"], ["America/Toronto", "تورونتو · كندا"],
      ["Europe/Paris", "باريس · فرنسا"], ["Europe/Istanbul", "إسطنبول · تركيا"]
    ];
  }

  localParts(date, zone) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(date);
    return Object.fromEntries(parts.map(part => [part.type, Number(part.value)]));
  }

  localDateTimeToInstant(value, zone) {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
    if (!match) return null;
    const target = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]));
    let candidate = target;
    for (let attempt = 0; attempt < 5; attempt++) {
      const p = this.localParts(new Date(candidate), zone);
      const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
      const delta = target - represented;
      if (delta === 0) break;
      candidate += delta;
    }
    const check = this.localParts(new Date(candidate), zone);
    if (check.year !== Number(match[1]) || check.month !== Number(match[2]) ||
        check.day !== Number(match[3]) || check.hour !== Number(match[4]) ||
        check.minute !== Number(match[5])) return null;
    return new Date(candidate);
  }

  offsetMinutes(date, zone) {
    const p = this.localParts(date, zone);
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - date.getTime()) / 60000;
  }

  format(date, zone) {
    return new Intl.DateTimeFormat("ar", {
      timeZone: zone, weekday: "long", day: "numeric", month: "long",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).format(date);
  }

  guidance(hours) {
    const absolute = Math.abs(hours);
    if (absolute < 2) return { level: "خفيف", tone: "positive", advice: ["فرق التوقيت محدود؛ غالباً يكفي الالتزام بموعد النوم المحلي.", "حافظ على شرب الماء وخذ استراحات أثناء الرحلة."] };
    if (absolute < 5) return { level: "متوسط", tone: "warning", advice: ["ابدأ بتحريك موعد نومك واستيقاظك تدريجياً قبل السفر.", "اضبط ساعتك على توقيت الوجهة بعد الصعود إلى الطائرة.", "تعرض لضوء النهار في توقيت الوجهة وتجنب القيلولة الطويلة."] };
    return { level: "مرتفع", tone: "danger", advice: ["ابدأ تعديل النوم تدريجياً قبل الرحلة بعدة أيام إن أمكن.", "حاول النوم أو الاستراحة بما يتوافق مع ليل الوجهة أثناء الرحلة.", "بعد الوصول، اتبع دورة النهار والليل المحلية وتجنب القيادة إذا كنت مرهقاً.", "امنح جسمك وقتاً للتأقلم؛ التقدير إرشادي وليس تشخيصاً طبياً."] };
  }

  render() {
    this.lastSummary = "";
    const origin = document.getElementById("travel-origin").value;
    const destination = document.getElementById("travel-destination").value;
    const departureValue = document.getElementById("travel-departure").value;
    const duration = Number(document.getElementById("travel-duration").value);
    const results = document.getElementById("travel-results");
    results.replaceChildren();
    if (origin === destination) return this.showMessage(results, "اختر منطقتين زمنيتين مختلفتين.");
    if (!departureValue || !Number.isFinite(duration) || duration <= 0 || duration > 24) return this.showMessage(results, "أدخل موعد مغادرة ومدة رحلة بين 0.5 و24 ساعة.");
    const departure = this.localDateTimeToInstant(departureValue, origin);
    if (!departure) return this.showMessage(results, "هذا الوقت المحلي غير موجود بسبب تغيير التوقيت الصيفي. اختر وقتاً آخر.");
    const arrival = new Date(departure.getTime() + duration * 3600000);
    const offset = Math.round((this.offsetMinutes(arrival, destination) - this.offsetMinutes(arrival, origin)) / 60);
    const jetlag = this.guidance(offset);
    const originName = this.zones.find(item => item[0] === origin)?.[1] || origin;
    const destinationName = this.zones.find(item => item[0] === destination)?.[1] || destination;
    const card = document.createElement("article");
    card.className = "travel-result-card";
    const title = document.createElement("h3");
    title.textContent = "ملخص رحلتك";
    const times = document.createElement("div");
    times.className = "travel-time-grid";
    [[ "المغادرة · " + originName, this.format(departure, origin) ],
     [ "الوصول · " + destinationName, this.format(arrival, destination) ],
     [ "الوقت عند المغادرة في الوجهة", this.format(departure, destination) ],
     [ "الوقت عند الوصول في بلد المغادرة", this.format(arrival, origin) ]].forEach(([label, value]) => {
      const item = document.createElement("div");
      const small = document.createElement("span");
      small.textContent = label;
      const strong = document.createElement("strong");
      strong.textContent = value;
      item.append(small, strong);
      times.append(item);
    });
    const badge = document.createElement("p");
    badge.className = "jetlag-level jetlag-" + jetlag.tone;
    badge.textContent = "فرق التوقيت عند الوصول: " + (offset > 0 ? "+" : "") + offset + " ساعة · مستوى التأقلم المتوقع: " + jetlag.level;
    const advice = document.createElement("ul");
    advice.className = "travel-advice";
    jetlag.advice.forEach(line => {
      const li = document.createElement("li");
      li.textContent = line;
      advice.append(li);
    });
    card.append(title, times, badge, advice);
    results.append(card);
    this.lastSummary = [title.textContent, "المغادرة: " + this.format(departure, origin), "الوصول: " + this.format(arrival, destination), badge.textContent, ...jetlag.advice].join("\n");
  }

  showMessage(container, message) {
    const p = document.createElement("p");
    p.className = "travel-empty";
    p.textContent = message;
    container.append(p);
  }

  async copy() {
    if (!this.lastSummary) return this.showMessage(document.getElementById("travel-results"), "احسب الرحلة أولاً.");
    try {
      await navigator.clipboard.writeText(this.lastSummary);
      document.getElementById("travel-status").textContent = "تم نسخ ملخص الرحلة.";
    } catch {
      document.getElementById("travel-status").textContent = "تعذر النسخ تلقائياً؛ يمكنك تحديد الملخص ونسخه.";
    }
  }

  init() {
    const origin = document.getElementById("travel-origin");
    if (!origin) return;
    const destination = document.getElementById("travel-destination");
    this.zones.forEach(([zone, name]) => {
      [origin, destination].forEach(select => {
        const option = document.createElement("option");
        option.value = zone;
        option.textContent = name;
        select.append(option);
      });
    });
    origin.value = "Europe/Berlin";
    destination.value = "America/New_York";
    const now = new Date();
    const parts = this.localParts(now, origin.value);
    const local = [parts.year, String(parts.month).padStart(2, "0"), String(parts.day).padStart(2, "0")].join("-") +
      "T" + String(parts.hour).padStart(2, "0") + ":" + String(parts.minute).padStart(2, "0");
    document.getElementById("travel-departure").value = local;
    document.getElementById("travel-calculate").addEventListener("click", () => this.render());
    document.getElementById("travel-copy").addEventListener("click", () => this.copy());
    origin.addEventListener("change", () => {
      if (origin.value === destination.value) destination.selectedIndex = (destination.selectedIndex + 1) % destination.options.length;
      this.render();
    });
    destination.addEventListener("change", () => this.render());
    document.getElementById("travel-duration").addEventListener("change", () => this.render());
    this.render();
  }
}

const travelPlanner = new TravelPlanner();

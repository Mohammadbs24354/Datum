// Find shared weekday business-hour windows using each city's real IANA timezone.
class MeetingPlanner {
  constructor() {
    this.homeZone = "Europe/Berlin";
    this.formatters = new Map();
    this.stepMinutes = 15;
  }

  partsAt(date, zone) {
    if (!this.formatters.has(zone)) {
      this.formatters.set(zone, new Intl.DateTimeFormat("en-GB", {
        timeZone: zone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      }));
    }
    const parts = Object.fromEntries(this.formatters.get(zone).formatToParts(date).map(part => [part.type, part.value]));
    return { weekday: parts.weekday, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
  }

  isWorkingTime(date, zone) {
    const local = this.partsAt(date, zone);
    return ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(local.weekday) &&
      local.minutes >= 9 * 60 && local.minutes < 17 * 60;
  }

  findWindows(targetZone, durationMinutes) {
    const now = new Date();
    const stepMs = this.stepMinutes * 60 * 1000;
    const start = Math.ceil(now.getTime() / stepMs) * stepMs;
    const end = start + 7 * 24 * 60 * 60 * 1000;
    const windows = [];
    let openStart = null;

    for (let timestamp = start; timestamp <= end; timestamp += stepMs) {
      const instant = new Date(timestamp);
      const available = timestamp < end &&
        this.isWorkingTime(instant, this.homeZone) &&
        this.isWorkingTime(instant, targetZone);
      if (available && openStart === null) openStart = timestamp;
      if (!available && openStart !== null) {
        const length = (timestamp - openStart) / 60000;
        if (length >= durationMinutes) windows.push({ start: new Date(openStart), end: new Date(timestamp), length });
        openStart = null;
      }
    }
    return windows.slice(0, 3);
  }

  format(date, zone) {
    return new Intl.DateTimeFormat("ar", {
      timeZone: zone, weekday: "short", day: "numeric", month: "short",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).format(date);
  }

  render() {
    const city = document.getElementById("meeting-city");
    const duration = Number(document.getElementById("meeting-duration").value);
    const results = document.getElementById("meeting-results");
    const zone = city.value;
    const cityName = city.options[city.selectedIndex].text;
    results.replaceChildren();

    const heading = document.createElement("p");
    heading.className = "meeting-result-summary";
    heading.textContent = "الأوقات المشتركة مع " + cityName + " خلال الأيام السبعة القادمة:";
    results.append(heading);

    const windows = this.findWindows(zone, duration);
    if (!windows.length) {
      const empty = document.createElement("p");
      empty.className = "meeting-empty";
      empty.textContent = "لم نعثر على فترة متصلة بهذه المدة. جرّب تقليل مدة الاجتماع.";
      results.append(empty);
      return;
    }

    const list = document.createElement("div");
    list.className = "meeting-window-list";
    windows.forEach((window, index) => {
      const card = document.createElement("article");
      card.className = "meeting-window";
      const rank = document.createElement("span");
      rank.className = "meeting-window-rank";
      rank.textContent = index === 0 ? "الأقرب" : "خيار " + (index + 1);
      const times = document.createElement("div");
      times.className = "meeting-window-times";
      const berlin = document.createElement("p");
      const berlinLabel = document.createElement("span");
      berlinLabel.textContent = "برلين";
      const berlinTime = document.createElement("strong");
      berlinTime.textContent = this.format(window.start, this.homeZone) + " – " + this.format(window.end, this.homeZone);
      berlin.append(berlinLabel, berlinTime);
      const other = document.createElement("p");
      const otherLabel = document.createElement("span");
      otherLabel.textContent = cityName;
      const otherTime = document.createElement("strong");
      otherTime.textContent = this.format(window.start, zone) + " – " + this.format(window.end, zone);
      other.append(otherLabel, otherTime);
      times.append(berlin, other);
      const length = document.createElement("small");
      length.textContent = "مدة التداخل: " + Math.floor(window.length / 60) + " س " + (window.length % 60 ? window.length % 60 + " د" : "");
      card.append(rank, times, length);
      list.append(card);
    });
    results.append(list);
  }

  init() {
    if (!document.getElementById("meeting-find")) return;
    document.getElementById("meeting-find").addEventListener("click", () => this.render());
    document.getElementById("meeting-city").addEventListener("change", () => this.render());
    document.getElementById("meeting-duration").addEventListener("change", () => this.render());
  }
}

const meetingPlanner = new MeetingPlanner();

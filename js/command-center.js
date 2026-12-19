// Keyboard-first command palette for fast navigation and common actions.
class CommandCenter {
  constructor() {
    this.dialog = document.getElementById("command-dialog");
    this.input = document.getElementById("command-search");
    this.list = document.getElementById("command-results");
    this.commands = [
      { label: "نظرة عامة", detail: "العودة إلى بداية اللوحة", keywords: "home overview", target: "index.html#overview", type: "section" },
      { label: "الساعة العالمية", detail: "مقارنة الوقت حول العالم", keywords: "time clock zones", target: "index.html#world-clock", type: "section" },
      { label: "مخطط الاجتماعات العالمي", detail: "اعثر على وقت عمل مشترك بين برلين ومدن العالم", keywords: "meeting schedule overlap timezone call time", target: "workspace.html#meeting-planner", type: "section" },
      { label: "العد التنازلي العالمي", detail: "تابع الوقت المتبقي لرحلة أو اجتماع أو موعد في أي منطقة زمنية", keywords: "countdown event reminder launch trip deadline timer", target: "workspace.html#event-countdown", type: "section" },
      { label: "مخطط السفر وفرق التوقيت", detail: "احسب الوصول المحلي واستعد للتأقلم مع Jet Lag", keywords: "travel flight jet lag timezone arrival departure trip", target: "workspace.html#travel-planner", type: "section" },
      { label: "الطقس والتوقعات", detail: "افتح حالة الطقس", keywords: "weather forecast", target: "weather.html#weather", type: "section" },
      { label: "الخريطة التفاعلية", detail: "استكشف الأماكن والمواقع", keywords: "map places location", target: "weather.html#map-section", type: "section" },
      { label: "محول العملات", detail: "تحويل بين العملات", keywords: "currency money exchange", target: "world.html#currency", type: "section" },
      { label: "أخبار العالم", detail: "ابحث في الأخبار", keywords: "news world", target: "world.html#world-news", type: "section" },
      { label: "موجز العالم", detail: "ملخص الطقس والأخبار والعملات في شاشة واحدة", keywords: "briefing intelligence report overview", target: "world.html#world-briefing", type: "section" },
      { label: "التقويم والعطلات", detail: "العطلات الرسمية", keywords: "calendar holidays", target: "calendar.html#calendar", type: "section" },
      { label: "أدوات التاريخ", detail: "حساب الأيام والتواريخ", keywords: "date days", target: "calendar.html#date-tools", type: "section" },
      { label: "مركز الإنتاجية", detail: "المهام والملاحظات والتركيز", keywords: "tasks notes focus productivity", target: "workspace.html#productivity", type: "section" },
      { label: "مركز النسخ الاحتياطي", detail: "صدّر بياناتك أو استعد نسخة سابقة محلياً", keywords: "backup restore export import data json", target: "workspace.html#backup-center", type: "section" },
      { label: "بدء جلسة تركيز", detail: "ابدأ مؤقت Pomodoro لمدة 25 دقيقة", keywords: "focus pomodoro timer", target: "#focus-start", type: "action" },
      { label: "تحديث جميع البيانات", detail: "الطقس والعملات والأخبار والعطلات", keywords: "refresh sync update", target: "#refresh-button", type: "action" },
      { label: "تبديل المظهر", detail: "التبديل بين الوضع الفاتح والداكن", keywords: "theme dark light appearance", target: "#theme-toggle", type: "action" },
      { label: "تخصيص لوحة التحكم", detail: "إظهار الأقسام أو إخفاؤها", keywords: "customize layout settings", target: "#open-customizer", type: "action" }
    ];
    this.activeIndex = 0;
  }

  render(query = "") {
    const normalized = query.trim().toLocaleLowerCase("ar");
    const matches = this.commands.filter(command =>
      (command.label + " " + command.detail + " " + command.keywords).toLocaleLowerCase("ar").includes(normalized)
    );
    this.activeIndex = 0;
    this.list.replaceChildren();
    if (!matches.length) {
      const empty = document.createElement("li");
      empty.className = "command-empty";
      empty.textContent = "لا توجد أوامر مطابقة. جرّب كلمة أخرى.";
      this.list.append(empty);
      return;
    }
    matches.forEach((command, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "command-item";
      button.dataset.commandIndex = String(index);
      const copy = document.createElement("span");
      copy.className = "command-copy";
      const title = document.createElement("strong");
      title.textContent = command.label;
      const detail = document.createElement("small");
      detail.textContent = command.detail;
      copy.append(title, detail);
      const hint = document.createElement("span");
      hint.className = "command-hint";
      hint.textContent = command.type === "section" ? "انتقال ↵" : "تنفيذ ↵";
      button.append(copy, hint);
      button.addEventListener("click", () => this.execute(command));
      item.append(button);
      this.list.append(item);
    });
  }

  execute(command) {
    this.dialog.close();
    if (command.type === "section") {
      const [page, hash] = command.target.split("#");
      if (page && page !== window.location.pathname.split("/").pop()) { window.location.href = command.target; return; }
      document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" }); return;
    }
    document.querySelector(command.target)?.click();
  }

  open() {
    if (this.dialog.open) return;
    this.dialog.showModal();
    this.input.value = "";
    this.render();
    this.input.focus();
  }

  init() {
    if (!this.dialog || !this.input || !this.list || !document.getElementById("open-command-center")) return;
    document.getElementById("open-command-center").addEventListener("click", () => this.open());
    this.input.addEventListener("input", () => this.render(this.input.value));
    this.input.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.dialog.close();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        const first = this.commands.filter(command =>
          (command.label + " " + command.detail + " " + command.keywords).toLocaleLowerCase("ar")
            .includes(this.input.value.trim().toLocaleLowerCase("ar"))
        )[0];
        if (first) this.execute(first);
      }
    });
    this.dialog.addEventListener("click", event => {
      if (event.target === this.dialog) this.dialog.close();
    });
    document.addEventListener("keydown", event => {
      const typing = event.target instanceof HTMLElement &&
        (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName));
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        this.open();
      } else if (event.key === "/" && !typing && !this.dialog.open) {
        event.preventDefault();
        this.open();
      }
    });
  }
}

const commandCenter = new CommandCenter();
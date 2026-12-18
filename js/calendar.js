const countryNames = { DE: "ألمانيا", EG: "مصر", GB: "المملكة المتحدة", US: "الولايات المتحدة", FR: "فرنسا", AE: "الإمارات", SA: "السعودية", TR: "تركيا", JP: "اليابان", CA: "كندا" };

class CalendarService {
async loadHolidays() {
  const requestId = ++holidayRequestId;
  const country = document.getElementById("holiday-country").value;
  const year = document.getElementById("holiday-year").value;
  const list = document.getElementById("holiday-list");
  const status = document.getElementById("holiday-status");
  list.innerHTML = '<p class="muted">جارٍ تحميل العطلات الرسمية…</p>';
  status.textContent = "";
  const diagnostic = DataDiagnostics.begin("holidays");
  try {
    const response = await fetchWithRetry(`https://date.nager.at/api/v3/PublicHolidays/${encodeURIComponent(year)}/${encodeURIComponent(country)}`);
    if (!response.ok) throw new Error("لم تتوفر بيانات العطلات لهذه الدولة والسنة.");
    const holidays = await response.json();
    if (requestId !== holidayRequestId) return;
    if (!Array.isArray(holidays)) throw new Error("أعادت خدمة العطلات استجابة غير صالحة.");
    const validHolidays = holidays.filter(holiday => {
      if (!holiday || typeof holiday.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(holiday.date)) return false;
      const parsed = new Date(holiday.date + "T00:00:00Z");
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === holiday.date &&
        (typeof holiday.localName === "string" || typeof holiday.name === "string");
    });
    if (holidays.length > 0 && validHolidays.length === 0) {
      throw new Error("بيانات العطلات المستلمة لا تحتوي على تواريخ أو أسماء صالحة.");
    }
    if (validHolidays.length === 0) {
      list.innerHTML = '<p class="muted">لا توجد عطلات مسجلة في هذه الفترة.</p>';
      status.textContent = "لا توجد نتائج.";
      return;
    }
    DataFreshness.write("holidays:" + country + ":" + year, { holidays: validHolidays });
    DataDiagnostics.live(diagnostic);
    this.renderHolidayList(validHolidays, country, year, status, "fresh");

  } catch (error) {
    if (requestId !== holidayRequestId) return;
    const cached = DataFreshness.read("holidays:" + country + ":" + year);
    const holidays = cached?.data?.holidays;
    if (Array.isArray(holidays) && holidays.length && holidays.every(holiday =>
      holiday && typeof holiday.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(holiday.date) &&
      !Number.isNaN(Date.parse(holiday.date + "T00:00:00Z")) &&
      new Date(holiday.date + "T00:00:00Z").toISOString().slice(0, 10) === holiday.date &&
      typeof (holiday.localName || holiday.name) === "string")) {
      DataDiagnostics.cached(diagnostic, error.message);
      this.renderHolidayList(holidays, country, year, status, DataFreshness.label(cached.savedAt));
      return;
    }
    DataDiagnostics.failed(diagnostic, error.message);
    list.innerHTML = '<p class="muted">تعذر تحميل بيانات العطلات حالياً.</p>';
    status.textContent = error.message || "حدث خطأ أثناء تحميل التقويم.";
  }
}

renderHolidayList(validHolidays, country, year, status, freshness) {
    const list = document.getElementById("holiday-list");
    list.innerHTML = validHolidays.map(holiday => {
      const date = new Date(holiday.date + "T12:00:00");
      const formatted = new Intl.DateTimeFormat("ar", { weekday: "long", day: "numeric", month: "long" }).format(date);
      const localName = String(holiday.localName || holiday.name || "عطلة رسمية").replace(/[&<>"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
      const englishName = String(holiday.name || "").replace(/[&<>"]/g, "");
      const types = Array.isArray(holiday.types) ? holiday.types.map(escapeHtml).join(" · ") : "";
      return `<article class="holiday-item"><div class="holiday-date"><strong>${date.getDate()}</strong><span>${new Intl.DateTimeFormat("ar", { month: "short" }).format(date)}</span></div><div class="holiday-description"><b>${localName}</b><span>${englishName}</span></div><small>${formatted} · ${types}</small></article>`;
    }).join("");
    status.textContent = freshness === "fresh"
      ? `تم العثور على ${validHolidays.length} مناسبة رسمية في ${countryNames[country] || country} لعام ${year}. ` + DataFreshness.updatedAtLabel()
      : freshness + " — تعذر الاتصال بالمصدر؛ تُعرض بيانات العطلات المحفوظة.";
}

initDateTools() {
  if (!document.getElementById("date-picker")) return;
  const today = new Date();
  const holidayYearSelect = document.getElementById("holiday-year");
  holidayYearSelect.innerHTML = [0, 1, 2].map(offset => {
    const year = today.getFullYear() + offset;
    return `<option value="${year}">${year}</option>`;
  }).join("");
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  document.getElementById("date-picker").value = localToday;
  document.getElementById("date-start").value = localToday;
  document.getElementById("date-end").value = localToday;
  document.getElementById("date-picker").addEventListener("change", event => {
    if (!event.target.value) return;
    const date = new Date(event.target.value + "T12:00:00");
    document.getElementById("date-result").textContent = new Intl.DateTimeFormat("ar", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
  });
  const calculateDays = () => {
    const start = document.getElementById("date-start").value;
    const end = document.getElementById("date-end").value;
    if (!start || !end) return;
    const difference = Math.round((Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86400000);
    document.getElementById("days-result").textContent = difference >= 0 ? `الفارق: ${difference} يوم` : `تاريخ النهاية يسبق البداية بـ ${Math.abs(difference)} يوم`;
  };
  document.getElementById("date-start").addEventListener("change", calculateDays);
  document.getElementById("date-end").addEventListener("change", calculateDays);
  document.getElementById("date-picker").dispatchEvent(new Event("change"));
  calculateDays();
}
}

const calendarService = new CalendarService();
const loadHolidays = (...args) => calendarService.loadHolidays(...args);
const initDateTools = (...args) => calendarService.initDateTools(...args);
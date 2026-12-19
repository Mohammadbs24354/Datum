/* Local diagnostics for external data providers. No telemetry is sent. */
class DataDiagnosticsService {
  constructor() {
    this.providers = {
      weather: { label: "الطقس · Open-Meteo", state: "unknown", duration: null, checkedAt: null, error: "" },
      currency: { label: "أسعار الصرف · Frankfurter", state: "unknown", duration: null, checkedAt: null, error: "" },
      news: { label: "الأخبار · GDELT", state: "unknown", duration: null, checkedAt: null, error: "" },
      holidays: { label: "العطلات · Nager.Date", state: "unknown", duration: null, checkedAt: null, error: "" }
    };
  }
  begin(key) { return { key, startedAt: performance.now() }; }
  finish(token, state, error = "") {
    if (!token || !this.providers[token.key]) return;
    const item = this.providers[token.key];
    item.state = state;
    item.duration = Math.max(0, Math.round(performance.now() - token.startedAt));
    item.checkedAt = Date.now();
    item.error = String(error || "").slice(0, 180);
    this.render();
  }
  live(token) { this.finish(token, "live"); }
  cached(token, error) { this.finish(token, "cached", error); }
  failed(token, error) { this.finish(token, "error", error); }
  render() {
    const root = document.getElementById("data-diagnostics-list");
    if (!root) return;
    const labels = {
      unknown: "لم يُختبر بعد",
      live: "اتصال ناجح · بيانات مباشرة",
      cached: "تعذر الاتصال · عُرضت بيانات محفوظة",
      error: "المصدر غير متاح · لا توجد بيانات محفوظة"
    };
    root.innerHTML = Object.entries(this.providers).map(([key, item]) => {
      const time = item.checkedAt ? new Intl.DateTimeFormat("ar", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(item.checkedAt)) : "—";
      const duration = item.duration === null ? "—" : item.duration + " ms";
      const detail = item.error ? " · " + item.error.replace(/[&<>"]/g, "") : "";
      return '<article class="diagnostic-row"><div><strong>' + item.label + '</strong><span class="diagnostic-state diagnostic-' + item.state + '">' + labels[item.state] + '</span><small>آخر فحص: ' + time + ' · زمن الطلب: ' + duration + detail + '</small></div></article>';
    }).join("");
  }
  init() { this.render(); }
}
const DataDiagnostics = new DataDiagnosticsService();
document.addEventListener("DOMContentLoaded", () => DataDiagnostics.init());

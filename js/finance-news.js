const currencyNames = { EUR: "اليورو", USD: "الدولار الأمريكي", GBP: "الجنيه الإسترليني", AED: "الدرهم الإماراتي", EGP: "الجنيه المصري", SAR: "الريال السعودي", TRY: "الليرة التركية", CHF: "الفرنك السويسري", JPY: "الين الياباني", CAD: "الدولار الكندي" };
let currencyRequestId = 0;
let newsRequestId = 0;

class FinanceNewsService {
async convertCurrency() {
  const requestId = ++currencyRequestId;
  const amount = Number(document.getElementById("amount-input").value);
  const from = document.getElementById("from-currency").value;
  const to = document.getElementById("to-currency").value;
  const status = document.getElementById("currency-status");
  if (!Number.isFinite(amount) || amount < 0) {
    status.textContent = "أدخل مبلغاً صحيحاً أكبر من أو يساوي صفراً.";
    return;
  }
  if (from === to) {
    document.getElementById("conversion-value").textContent = new Intl.NumberFormat("ar", { maximumFractionDigits: 2 }).format(amount) + " " + to;
    document.getElementById("conversion-rate").textContent = "1 " + from + " = 1 " + to;
    document.getElementById("rate-date").textContent = "لا يلزم تحويل";
    status.textContent = "";
    return;
  }
  status.textContent = "جارٍ تحديث سعر الصرف…";
  const diagnostic = DataDiagnostics.begin("currency");
  try {
    const url = new URL("https://api.frankfurter.app/latest");
    url.search = new URLSearchParams({ amount: "1", from, to }).toString();
    const response = await fetchWithRetry(url);
    if (!response.ok) throw new Error("خدمة أسعار الصرف غير متاحة حالياً.");
    const data = await response.json();
    if (requestId !== currencyRequestId) return;
    const rate = data?.rates?.[to];
    const validDate = typeof data?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.date) &&
      !Number.isNaN(Date.parse(data.date + "T00:00:00Z")) &&
      new Date(data.date + "T00:00:00Z").toISOString().slice(0, 10) === data.date;
    if (data?.base !== from || !Number.isFinite(rate) || rate < 0 || !validDate) {
      throw new Error("أعادت خدمة أسعار الصرف بيانات غير مكتملة أو غير صالحة.");
    }
    DataFreshness.write("currency:" + from + ":" + to, { base: from, to, rate, date: data.date });
    DataDiagnostics.live(diagnostic);
    const converted = amount * rate;
    document.getElementById("conversion-value").textContent = new Intl.NumberFormat("ar", { maximumFractionDigits: 2 }).format(converted) + " " + to;
    document.getElementById("conversion-rate").textContent = `1 ${from} (${currencyNames[from]}) = ${new Intl.NumberFormat("en", { maximumFractionDigits: 5 }).format(rate)} ${to}`;
    document.getElementById("rate-date").textContent = data.date || "—";
    status.textContent = "السعر المرجعي بتاريخ " + (data.date || "غير محدد") + ". " + DataFreshness.updatedAtLabel();
  } catch (error) {
    if (requestId !== currencyRequestId) return;
    const cached = DataFreshness.read("currency:" + from + ":" + to);
    const saved = cached?.data;
    if (saved?.base === from && saved?.to === to && Number.isFinite(saved.rate) && saved.rate >= 0) {
      const converted = amount * saved.rate;
      document.getElementById("conversion-value").textContent = new Intl.NumberFormat("ar", { maximumFractionDigits: 2 }).format(converted) + " " + to;
      document.getElementById("conversion-rate").textContent = `1 ${from} (${currencyNames[from]}) = ${new Intl.NumberFormat("en", { maximumFractionDigits: 5 }).format(saved.rate)} ${to}`;
      document.getElementById("rate-date").textContent = saved.date || "—";
      DataDiagnostics.cached(diagnostic, error.message);
      status.textContent = DataFreshness.label(cached.savedAt) + " — تعذر الاتصال بالمصدر؛ السعر المرجعي قديم.";
      return;
    }
    DataDiagnostics.failed(diagnostic, error.message);
    status.textContent = error.message || "تعذر تحويل العملة.";
  }
}

async loadWorldNews() {
  const requestId = ++newsRequestId;
  const query = document.getElementById("news-query").value.trim() || "world";
  const list = document.getElementById("news-list");
  const status = document.getElementById("news-status");
  list.innerHTML = '<article class="news-placeholder">جارٍ البحث عن أحدث الأخبار…</article>';
  status.textContent = "يتم جلب العناوين من GDELT.";
  const diagnostic = DataDiagnostics.begin("news");
  try {
    const url = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
    url.search = new URLSearchParams({
      query: query + " sourcelang:english",
      mode: "ArtList",
      format: "json",
      maxrecords: "10",
      sort: "DateDesc"
    }).toString();
    const response = await fetch(url);
    if (!response.ok) throw new Error("تعذر الاتصال بخدمة الأخبار.");
    const data = await response.json();
    if (requestId !== newsRequestId) return;
    if (!data || !Array.isArray(data.articles)) throw new Error("أعادت خدمة الأخبار استجابة غير صالحة.");
    const articles = data.articles.filter(article =>
      article && typeof article.title === "string" && article.title.trim() &&
      typeof article.url === "string" && article.url.trim()
    ).slice(0, 10);
    if (!articles.length) {
      list.innerHTML = '<article class="news-placeholder">لم نعثر على نتائج. جرّب موضوعاً أو دولة أخرى.</article>';
      status.textContent = "لا توجد عناوين مطابقة لهذا البحث.";
      return;
    }
    DataFreshness.write("news:" + query.toLowerCase(), { articles });
    DataDiagnostics.live(diagnostic);
    list.innerHTML = this.renderNewsArticles(articles);
    status.textContent = `تم العثور على ${articles.length} عناوين. الأخبار وروابطها من مصادر خارجية. ` + DataFreshness.updatedAtLabel();
  } catch (error) {
    if (requestId !== newsRequestId) return;
    const cached = DataFreshness.read("news:" + query.toLowerCase());
    const articles = cached?.data?.articles;
    const safeArticles = Array.isArray(articles) ? articles.filter(article => {
      if (!article || typeof article.title !== "string" || !article.title.trim() ||
          typeof article.url !== "string" || !article.url.trim()) return false;
      try { const url = new URL(article.url); return url.protocol === "https:" || url.protocol === "http:"; }
      catch { return false; }
    }).slice(0, 10) : [];
    if (safeArticles.length) {
      DataDiagnostics.cached(diagnostic, error.message);
      list.innerHTML = this.renderNewsArticles(safeArticles);
      status.textContent = DataFreshness.label(cached.savedAt) + " — تعذر الاتصال بالمصدر؛ هذه عناوين محفوظة وليست أحدث الأخبار.";
      return;
    }
    DataDiagnostics.failed(diagnostic, error.message);
    list.innerHTML = '<article class="news-placeholder">تعذر تحميل الأخبار الآن. يمكنك المحاولة مرة أخرى لاحقاً.</article>';
    status.textContent = error.message || "حدث خطأ أثناء تحميل الأخبار.";
  }
}

renderNewsArticles(articles) {
    return articles.map(article => {
      const title = String(article.title).replace(/[&<>"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
      const domain = String(article.domain || "مصدر إخباري").replace(/[&<>"]/g, "");
      const date = article.seendate ? String(article.seendate).replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/, "$1-$2-$3 $4:$5") : "";
      const safeDate = date.replace(/[&<>"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
      let safeUrl;
      try {
        safeUrl = new URL(article.url);
        if (safeUrl.protocol !== "https:" && safeUrl.protocol !== "http:") return "";
      } catch { return ""; }
      return `<article class="news-card"><h3>${title}</h3><div class="news-meta"><span>${domain} · ${safeDate}</span><a href="${safeUrl.href}" target="_blank" rel="noopener noreferrer">قراءة الخبر ↗</a></div></article>`;
    }).join("");
  }
}

const financeNewsService = new FinanceNewsService();
const convertCurrency = (...args) => financeNewsService.convertCurrency(...args);
const loadWorldNews = (...args) => financeNewsService.loadWorldNews(...args);
class DataFreshness {
  static prefix = "datum-data-cache-v1:";
  static maxEntryBytes = 500000;

  static read(key) {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      if (!raw || raw.length > this.maxEntryBytes) return null;
      const entry = JSON.parse(raw);
      if (!entry || entry.version !== 1 || !Number.isFinite(entry.savedAt) ||
          !entry.data || typeof entry.data !== "object") return null;
      return entry;
    } catch { return null; }
  }

  static write(key, data) {
    try {
      const raw = JSON.stringify({ version: 1, savedAt: Date.now(), data });
      if (raw.length > this.maxEntryBytes) return false;
      localStorage.setItem(this.prefix + key, raw);
      return true;
    } catch { return false; }
  }

  static updatedAtLabel(timestamp = Date.now()) {
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) return "وقت الاستلام غير متاح";
    return "آخر استلام ناجح على هذا الجهاز: " +
      new Intl.DateTimeFormat("ar", { dateStyle: "medium", timeStyle: "short" }).format(date);
  }

  static label(savedAt) {
    return "بيانات محفوظة — " + this.updatedAtLabel(savedAt);
  }
}

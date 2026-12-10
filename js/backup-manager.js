// Export and restore only Datum-owned local data. No data leaves the device.
const DATUM_BACKUP_KEYS = [
  "datum-preferences-v2",
  "datum-favorite-places-v1",
  "datum-dashboard-layout-v1",
  "datum-tasks-v1",
  "datum-quick-notes-v1"
];
const DATUM_BACKUP_MAX_BYTES = 1024 * 1024;

class BackupManager {
  constructor() {
    this.fileInput = document.getElementById("backup-file");
    this.restoreButton = document.getElementById("backup-restore");
    this.status = document.getElementById("backup-status");
    this.preview = document.getElementById("backup-preview");
    this.pending = null;
  }

  collect() {
    const data = {};
    DATUM_BACKUP_KEYS.forEach(key => {
      const value = localStorage.getItem(key);
      if (value !== null) data[key] = value;
    });
    return data;
  }

  exportBackup() {
    const payload = {
      format: "datum-backup",
      schemaVersion: 1,
      createdAt: new Date().toISOString(),
      app: "Datum",
      entries: this.collect()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "datum-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    const count = Object.keys(payload.entries).length;
    this.status.textContent = "تم إنشاء نسخة احتياطية من " + count + " مجموعات بيانات. احتفظ بالملف في مكان آمن.";
    this.preview.textContent = "آخر نسخة: " + new Intl.DateTimeFormat("ar", { dateStyle: "medium", timeStyle: "short" }).format(new Date(payload.createdAt));
  }

  validate(payload) {
    if (!payload || payload.format !== "datum-backup" || payload.schemaVersion !== 1 ||
        payload.app !== "Datum" || !payload.entries || typeof payload.entries !== "object" ||
        Array.isArray(payload.entries)) throw new Error("ملف النسخة الاحتياطية غير صالح أو غير مدعوم.");
    const keys = Object.keys(payload.entries);
    if (keys.some(key => !DATUM_BACKUP_KEYS.includes(key))) throw new Error("يحتوي الملف على مفاتيح غير معروفة؛ لم يتم استيراد أي بيانات.");
    if (keys.some(key => typeof payload.entries[key] !== "string")) throw new Error("بنية البيانات داخل الملف غير صالحة.");
    keys.forEach(key => {
      const raw = payload.entries[key];
      if (key === "datum-quick-notes-v1") {
        if (raw.length > 5000) throw new Error("الملاحظات في النسخة تتجاوز الحد المسموح.");
        return;
      }
      let value;
      try { value = JSON.parse(raw); }
      catch { throw new Error("تعذر التحقق من بيانات " + key + "."); }
      if (key === "datum-tasks-v1" && (!Array.isArray(value) || value.length > 200 ||
          value.some(task => !task || typeof task.id !== "string" || typeof task.title !== "string" ||
            typeof task.completed !== "boolean" || !["low", "normal", "high"].includes(task.priority)))) {
        throw new Error("قائمة المهام في النسخة الاحتياطية غير صالحة.");
      }
      if (key === "datum-favorite-places-v1" && (!Array.isArray(value) || value.length > 12)) {
        throw new Error("قائمة الأماكن المفضلة في النسخة غير صالحة.");
      }
      if (key === "datum-preferences-v2" && (!value || typeof value !== "object" ||
          !["light", "dark"].includes(value.theme) || !["celsius", "fahrenheit"].includes(value.temperatureUnit))) {
        throw new Error("تفضيلات Datum في النسخة غير صالحة.");
      }
      if (key === "datum-dashboard-layout-v1" && (!value || typeof value !== "object" || Array.isArray(value))) {
        throw new Error("تخطيط اللوحة في النسخة غير صالح.");
      }
    });
    return payload;
  }

  async inspectFile(file) {
    this.pending = null;
    this.restoreButton.disabled = true;
    if (!file) return;
    if (file.size > DATUM_BACKUP_MAX_BYTES) {
      this.status.textContent = "حجم الملف أكبر من الحد المسموح (1 ميغابايت).";
      return;
    }
    try {
      const payload = this.validate(JSON.parse(await file.text()));
      this.pending = payload;
      const count = Object.keys(payload.entries).length;
      const bytes = new Blob([JSON.stringify(payload.entries)]).size;
      const date = payload.createdAt && !Number.isNaN(Date.parse(payload.createdAt))
        ? new Intl.DateTimeFormat("ar", { dateStyle: "medium", timeStyle: "short" }).format(new Date(payload.createdAt))
        : "تاريخ غير محدد";
      this.preview.textContent = "نسخة بتاريخ " + date + " · " + count + " مجموعات · " + Math.ceil(bytes / 1024) + " كيلوبايت";
      this.status.textContent = "تم التحقق من الملف. الاستعادة ستستبدل بيانات Datum المحلية الحالية.";
      this.restoreButton.disabled = false;
    } catch (error) {
      this.status.textContent = error.message || "تعذر قراءة ملف النسخة الاحتياطية.";
    }
  }

  restore() {
    if (!this.pending) return;
    const before = {};
    DATUM_BACKUP_KEYS.forEach(key => { before[key] = localStorage.getItem(key); });
    try {
      DATUM_BACKUP_KEYS.forEach(key => {
        if (Object.prototype.hasOwnProperty.call(this.pending.entries, key)) {
          localStorage.setItem(key, this.pending.entries[key]);
        } else {
          localStorage.removeItem(key);
        }
      });
      this.status.textContent = "تمت استعادة البيانات. أعد تحميل الصفحة لتحديث جميع الأقسام.";
      this.restoreButton.disabled = true;
      this.pending = null;
    } catch {
      DATUM_BACKUP_KEYS.forEach(key => {
        try {
          if (before[key] === null) localStorage.removeItem(key);
          else localStorage.setItem(key, before[key]);
        } catch { /* Best-effort rollback when browser storage is full. */ }
      });
      this.status.textContent = "تعذرت الاستعادة؛ حاولت إعادة البيانات السابقة كما كانت.";
    }
  }

  init() {
    document.getElementById("backup-export").addEventListener("click", () => this.exportBackup());
    this.fileInput.addEventListener("change", () => this.inspectFile(this.fileInput.files?.[0]));
    this.restoreButton.addEventListener("click", () => this.restore());
  }
}

const backupManager = new BackupManager();

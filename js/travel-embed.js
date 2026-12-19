// Resize the embedded travel planner while accepting messages only from its own frame.
(() => {
  const frame = document.getElementById("travel-planner-frame");
  const status = document.getElementById("travel-embed-status");
  if (!frame) return;

  frame.addEventListener("load", () => {
    if (status) status.textContent = "مخطط الرحلات جاهز. تُحفظ بيانات الرحلات محلياً على هذا الجهاز.";
  });

  window.addEventListener("message", event => {
    if (event.origin !== window.location.origin || event.source !== frame.contentWindow) return;
    const message = event.data;
    if (!message || message.type !== "datum:travel-frame-height") return;
    const height = Number(message.height);
    if (!Number.isFinite(height)) return;
    frame.style.height = Math.max(920, Math.min(12000, Math.ceil(height))) + "px";
  });

  frame.addEventListener("error", () => {
    if (status) status.textContent = "تعذر تحميل مخطط الرحلات. تحقق من اتصالك ثم أعد تحميل الصفحة.";
  });
})();

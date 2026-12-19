/* Bounded network requests with timeout and retry for transient failures. */
async function fetchWithRetry(input, init = {}, options = {}) {
  const timeoutMs = Number.isFinite(options.timeoutMs) ? Math.max(1000, options.timeoutMs) : 10000;
  const retries = Number.isInteger(options.retries) ? Math.max(0, Math.min(3, options.retries)) : 2;
  const baseDelayMs = Number.isFinite(options.baseDelayMs) ? Math.max(100, options.baseDelayMs) : 350;
  const retryableStatus = new Set([408, 425, 429, 500, 502, 503, 504]);
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new Error("انتهت مهلة الاتصال.")), timeoutMs);
    try {
      const response = await fetch(input, { ...init, signal: controller.signal });
      if (!retryableStatus.has(response.status) || attempt === retries) return response;
      const retryAfter = Number(response.headers.get("Retry-After"));
      const waitMs = Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(3000, retryAfter * 1000)
        : Math.min(1800, baseDelayMs * (2 ** attempt));
      await new Promise(resolve => setTimeout(resolve, waitMs));
    } catch (error) {
      lastError = error;
      if (attempt === retries) {
        if (error?.name === "AbortError") throw new Error("انتهت مهلة الاتصال بعد " + timeoutMs + " مللي ثانية.");
        throw error;
      }
      await new Promise(resolve => setTimeout(resolve, Math.min(1800, baseDelayMs * (2 ** attempt))));
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError || new Error("تعذر إكمال طلب الشبكة.");
}

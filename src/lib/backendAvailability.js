/**
 * In local Vite dev, relative `/api/*` hits the proxy → 500 when FastAPI is off.
 * Default: skip those calls unless `VITE_API_BASE_URL` is set or proxy is explicitly enabled.
 * Production builds still use same-origin `/api` by default.
 */
export function shouldUseRelativeBackendProxy() {
  if (import.meta.env.PROD) return true;
  if ((import.meta.env.VITE_API_BASE_URL || "").trim()) return true;
  return import.meta.env.VITE_TRY_BACKEND_PROXY === "1";
}

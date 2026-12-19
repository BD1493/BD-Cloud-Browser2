export const HOME = location.pathname.replace(/index\.html$/, "") || "/";

export function replaceUrl() {
  try { history.replaceState(null, "", HOME); } catch {}
}

export function initHistoryGuard() {
  replaceUrl();
  addEventListener("popstate", replaceUrl);
}
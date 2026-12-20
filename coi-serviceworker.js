/* Cross-origin isolation shim for static hosts that cannot send headers. */
const coep = "require-corp";

if (typeof window !== "undefined") {
  if (window.crossOriginIsolated === false && "serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("./coi-serviceworker.js", { scope: "./" })
      .then((r) => {
        const reloadIfControlled = () => {
          if (!sessionStorage.getItem("coiReloaded")) {
            sessionStorage.setItem("coiReloaded", "1");
            location.reload();
          }
        };

        if (r.active && navigator.serviceWorker.controller) {
          reloadIfControlled();
          return;
        }

        navigator.serviceWorker.addEventListener("controllerchange", reloadIfControlled);

        const sw = r.installing || r.waiting;
        if (sw) {
          sw.addEventListener("statechange", () => {
            if (sw.state === "activated") reloadIfControlled();
          });
        }
      })
      .catch(() => {});
  } else {
    sessionStorage.removeItem("coiReloaded");
  }
} else {
  const BASE = new URL("./", self.location.href).pathname;
  const SCRAMJET_PREFIX = `${BASE}scramjet/`;

  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

  self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.cache === "only-if-cached" && req.mode !== "same-origin") return;
    if (req.url.startsWith("data:") || req.url.startsWith("blob:")) return;
    if (new URL(req.url).pathname.startsWith(SCRAMJET_PREFIX)) return;

    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.status === 0) return res;
          const h = new Headers(res.headers);
          h.set("Cross-Origin-Opener-Policy", "same-origin");
          h.set("Cross-Origin-Embedder-Policy", coep);
          h.set("Cross-Origin-Resource-Policy", "cross-origin");
          return new Response(res.body, {
            status: res.status,
            statusText: res.statusText,
            headers: h,
          });
        })
        .catch((err) => new Response(`Network error: ${err}`, { status: 502 }))
    );
  });
}

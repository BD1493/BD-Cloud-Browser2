try {
  importScripts("../scramjet/scramjet.js");
} catch (e) {
  console.warn("scramjet.js not loaded in SW:", e);
}

importScripts("../controller/controller.sw.js");

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const PREFIX = "/scramjet/";
let rules = { hosts: new Set(), allow: new Set(), regex: [] };
let enabled = true;

async function loadRules() {
  try {
    const res = await fetch("../adblock/rules.json", { cache: "no-store" });
    const json = await res.json();
    rules.hosts = new Set(json.hosts || []);
    rules.allow = new Set(json.allow || []);
    rules.regex = (json.regex || []).map((s) => new RegExp(s));
  } catch (e) {
    console.warn("rules load failed", e);
  }
}

loadRules();

self.addEventListener("message", (e) => {
  if (e.data?.type === "reload-rules") loadRules();
  if (e.data?.type === "adblock") enabled = !!e.data.on;
});

function inner(url) {
  const path = new URL(url).pathname;
  if (!path.startsWith(PREFIX)) return url;
  const parts = path.split("/");
  const tail = parts.slice(4).join("/");
  try { return decodeURIComponent(tail); } catch { return tail; }
}

function isBlocked(url) {
  if (!enabled) return false;
  const target = inner(url);
  if (!/^https?:/i.test(target)) return false;
  let host;
  try { host = new URL(target).hostname.toLowerCase(); } catch { return false; }

  for (let h = host; h.includes("."); h = h.slice(h.indexOf(".") + 1)) {
    if (rules.allow.has(h)) return false;
  }
  for (let h = host; h.includes("."); h = h.slice(h.indexOf(".") + 1)) {
    if (rules.hosts.has(h)) return true;
  }
  return rules.regex.some((r) => r.test(target));
}

self.addEventListener("fetch", (event) => {
  if (typeof $scramjetController === "undefined") return;
  if (!$scramjetController.shouldRoute(event)) return;
  if (isBlocked(event.request.url)) {
    return event.respondWith(new Response("", { status: 200, statusText: "OK" }));
  }
  event.respondWith($scramjetController.route(event));
});
const SOURCES = [
  "https://easylist.to/easylist/easylist.txt",
  "https://easylist.to/easylist/easyprivacy.txt",
  "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/filters.txt",
  "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/quick-fixes.txt",
  "https://pgl.yoyo.org/adservers/serverlist.php?hostformat=nohtml",
];

const DB = "bd-filters";
const STORE = "lists";

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function put(key, val) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(val, key);
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error);
  });
}

export async function get(key) {
  const db = await idb();
  return new Promise((res) => {
    const tx = db.transaction(STORE, "readonly");
    const q = tx.objectStore(STORE).get(key);
    q.onsuccess = () => res(q.result);
    q.onerror = () => res(null);
  });
}

export function parse(text, hosts, allow, regex) {
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("!") || line.startsWith("[")) continue;
    if (line.includes("##") || line.includes("#?#") || line.includes("#@#")) continue;

    const isAllow = line.startsWith("@@");
    let rule = isAllow ? line.slice(2) : line;
    const dollar = rule.indexOf("$");
    if (dollar !== -1) rule = rule.slice(0, dollar);

    if (rule.startsWith("/") && rule.endsWith("/") && rule.length > 2) {
      regex.push(rule.slice(1, -1));
      continue;
    }
    if (rule.startsWith("||")) {
      const host = rule.slice(2).replace(/\^$/, "").split("/")[0];
      if (!host || host.includes("*")) continue;
      (isAllow ? allow : hosts).add(host.toLowerCase());
    }
  }
}

export async function refreshFilters() {
  const hosts = new Set(), allow = new Set(), regex = [];
  for (const src of SOURCES) {
    const res = await fetch(src, { cache: "no-store" });
    if (!res.ok) continue;
    parse(await res.text(), hosts, allow, regex);
  }
  if (!hosts.size) throw new Error("no rules");
  await put("rules", {
    v: 1,
    built: Date.now(),
    hosts: [...hosts].sort(),
    allow: [...allow].sort(),
    regex: regex.slice(0, 1500),
  });
  const reg = await navigator.serviceWorker.getRegistration();
  reg?.active?.postMessage({ type: "reload-rules" });
  return hosts.size;
}
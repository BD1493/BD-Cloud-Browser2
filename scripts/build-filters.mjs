import { writeFile } from "node:fs/promises";

const SOURCES = [
  "https://easylist.to/easylist/easylist.txt",
  "https://easylist.to/easylist/easyprivacy.txt",
  "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/filters.txt",
  "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/privacy.txt",
  "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/quick-fixes.txt",
  "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/unbreak.txt",
  "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/badware.txt",
  "https://filters.adtidy.org/extension/ublock/filters/2_without_easylist.txt",
  "https://filters.adtidy.org/extension/ublock/filters/3.txt",
  "https://pgl.yoyo.org/adservers/serverlist.php?hostformat=nohtml",
  "https://small.oisd.nl/domainswild",
];

const KEEP_OPTIONS = new Set(["third-party", "script", "image", "xmlhttprequest", "document", "subdocument"]);
const COSMETIC_DOMAINS = new Set(["youtube.com", "www.youtube.com", "youtu.be", "google.com", "www.google.com"]);
const MAX_REGEX = 1500;

const hosts = new Set(), allow = new Set(), regex = [], cosmetic = new Map();

function parse(text) {
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("!") || line.startsWith("[") || line.startsWith("# ")) continue;

    if (line.includes("##") || line.includes("#?#") || line.includes("#@#")) {
      const idx = line.search(/#\?#|##|#@#/);
      const domain = line.slice(0, idx);
      const sel = line.slice(idx).replace(/^#\?#|^##|^#@#/, "");
      if (!sel || sel.startsWith("^") || sel.includes(":style(")) continue;
      if (domain && ![...COSMETIC_DOMAINS].some((d) => domain.split(",").includes(d))) continue;
      const key = domain || "*";
      if (!cosmetic.has(key)) cosmetic.set(key, new Set());
      cosmetic.get(key).add(sel);
      continue;
    }

    const isAllow = line.startsWith("@@");
    let rule = isAllow ? line.slice(2) : line;
    const dollar = rule.indexOf("$");
    if (dollar !== -1) {
      const opts = rule.slice(dollar + 1).split(",").map((o) => o.replace(/^~/, ""));
      if (!opts.every((o) => KEEP_OPTIONS.has(o) || o === "")) continue;
      rule = rule.slice(0, dollar);
    }
    if (!rule) continue;

    if (rule.startsWith("/") && rule.endsWith("/") && rule.length > 2) {
      if (regex.length < MAX_REGEX) regex.push(rule.slice(1, -1));
      continue;
    }
    if (rule.startsWith("||")) {
      const host = rule.slice(2).replace(/\^.*$/, "").split("/")[0].toLowerCase();
      if (!host || host.includes("*") || !host.includes(".")) continue;
      (isAllow ? allow : hosts).add(host);
    }
  }
}

for (const src of SOURCES) {
  process.stdout.write(`fetch ${src} … `);
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error(res.status);
    const text = await res.text();
    parse(text);
    console.log(`${text.length} bytes`);
  } catch (e) {
    console.log(`FAILED ${e.message}`);
  }
}

const cosmeticCss = [...cosmetic.entries()].map(([domain, sels]) => {
  const list = [...sels];
  if (domain === "*") return `${list.join(",")}{display:none!important}`;
  return domain.split(",").map((d) => list.map((s) => `${d} ${s}`).join(",")).join(",") + "{display:none!important}";
}).join("\n");

await writeFile("adblock/rules.json", JSON.stringify({
  v: 1,
  built: Date.now(),
  hosts: [...hosts].sort(),
  allow: [...allow].sort(),
  regex: regex.slice(0, MAX_REGEX),
}));

await writeFile("adblock/cosmetic.css", cosmeticCss);

console.log(`\nhosts ${hosts.size}  allow ${allow.size}  regex ${Math.min(regex.length, MAX_REGEX)}  cosmetic ${cosmetic.size} groups`);
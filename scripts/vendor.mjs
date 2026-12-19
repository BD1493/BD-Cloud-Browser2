// scripts/vendor.mjs
// Pulls pinned upstream packages straight from the registry, extracts the files
// BD-Cloud-Browser needs, creates every destination folder, writes VERSIONS.
// No npm CLI, no tar binary, no shell dependency.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const REG = "https://registry.npmjs.org";

const TARGETS = [
  {
    pkg: "@mercuryworkshop/scramjet",
    dest: "scramjet",
    wanted: [
      { name: "scramjet.js", out: "scramjet.js", magic: null },
      { name: "scramjet.wasm", out: "scramjet.wasm", magic: "\0asm" },
    ],
  },
  {
    pkg: "@mercuryworkshop/scramjet-controller",
    dest: "controller",
    wanted: [
      { name: "controller.api.js", out: "controller.api.js", magic: null },
      { name: "controller-external.mjs", out: "controller-external.js", magic: null },
      { name: "controller.inject.js", out: "controller.inject.js", magic: null },
      { name: "controller.sw.js", out: "controller.sw.js", magic: null },
    ],
  },
  {
    pkg: "@mercuryworkshop/proxy-transports",
    dest: "transport",
    wanted: [{ name: "index.mjs", out: "index.js", magic: null }],
  },
  {
    pkg: "libcurl.js",
    dest: "libcurl",
    wanted: [
      { name: "libcurl.mjs", out: "index.js", magic: null },
      { name: "libcurl.wasm", out: "libcurl.wasm", magic: "\0asm" },
    ],
  },
];

function cstr(buf, start, len) {
  let end = start;
  const stop = Math.min(start + len, buf.length);
  while (end < stop && buf[end] !== 0) end++;
  return buf.toString("utf8", start, end);
}

function parseTar(buf) {
  const out = [];
  let off = 0;
  while (off + 512 <= buf.length) {
    const header = buf.subarray(off, off + 512);
    const name = cstr(header, 0, 100);
    if (!name) break;
    const size = parseInt(cstr(header, 124, 12).trim() || "0", 8) || 0;
    const type = header[156] === 0 ? "0" : String.fromCharCode(header[156]);
    const prefix = cstr(header, 345, 155);
    const full = prefix ? `${prefix}/${name}` : name;
    off += 512;
    if (type === "0") out.push({ name: full, data: buf.subarray(off, off + size) });
    off += Math.ceil(size / 512) * 512;
  }
  return out;
}

async function get(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { redirect: "follow" });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (i === tries) throw new Error(`${url}\n  ${e.message}`);
      await new Promise((r) => setTimeout(r, 700 * i));
    }
  }
}

async function resolve(pkg) {
  const path = pkg.replace("/", "%2F");
  const meta = JSON.parse((await get(`${REG}/${path}/latest`)).toString("utf8"));
  if (!meta?.dist?.tarball) throw new Error(`${pkg}: registry has no tarball`);
  return { version: meta.version, tarball: meta.dist.tarball };
}

async function vendor(target) {
  const dir = join(ROOT, target.dest);
  await mkdir(dir, { recursive: true });

  const { version, tarball } = await resolve(target.pkg);
  process.stdout.write(`${target.pkg}@${version} -> ${target.dest}/ ... `);

  const entries = parseTar(gunzipSync(await get(tarball)));
  const seen = new Set();

  for (const entry of entries) {
    const want = target.wanted.find((w) => w.name === basename(entry.name));
    if (!want || seen.has(want.name)) continue;
    if (want.magic && entry.data.toString("latin1", 0, want.magic.length) !== want.magic) {
      throw new Error(`${entry.name}: not a wasm binary`);
    }
    await writeFile(join(dir, want.out), entry.data);
    seen.add(want.name);
  }

  const missing = target.wanted.filter((w) => !seen.has(w.name)).map((w) => w.name);
  if (missing.length) {
    const avail = [...new Set(entries.map((e) => basename(e.name)))].join(", ");
    throw new Error(`${target.pkg}@${version} missing: ${missing.join(", ")}\navailable: ${avail}`);
  }

  console.log(`ok (${seen.size} files)`);
  return `${target.pkg} ${version}`;
}

const versions = [];
for (const target of TARGETS) {
  try {
    versions.push(await vendor(target));
  } catch (e) {
    console.error(`\nFAILED ${target.pkg}\n  ${e.message}\n`);
    process.exitCode = 1;
  }
}

if (versions.length) {
  await writeFile(join(ROOT, "VERSIONS"), versions.join("\n") + "\n");
  console.log(`\ndone, ${versions.length}/${TARGETS.length} packages`);
}
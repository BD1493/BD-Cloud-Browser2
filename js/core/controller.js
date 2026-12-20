import { NullTransport } from "./transport.js";

let controller = null;

function ensureScript(src) {
  if ([...document.scripts].some((s) => s.src === src)) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = res;
    s.onerror = () => rej(new Error(`failed to load ${src}`));
    document.head.append(s);
  });
}

function patchScramjetHeaders() {
  const HeadersCls = window.$scramjet?.ScramjetHeaders;
  if (!HeadersCls || HeadersCls.__patched) return;
  const origFromRaw = HeadersCls.fromRawHeaders;
  if (typeof origFromRaw === "function") {
    HeadersCls.fromRawHeaders = function (raw) {
      if (raw && typeof raw === "object" && typeof raw[Symbol.iterator] !== "function") {
        raw = Object.entries(raw);
      }
      return origFromRaw.call(this, raw || []);
    };
  }
  HeadersCls.__patched = true;
}

export async function createController(worker, transport) {
  if (controller) return controller;
  if (!worker) throw new Error("no active service worker");

  await ensureScript(new URL("../../scramjet/scramjet.js", import.meta.url).href);
  if (!window.$scramjet) throw new Error("scramjet.js loaded but $scramjet is missing");

  // Fix controller.inject.js passing `{}` instead of `[]` to ScramjetHeaders.fromRawHeaders
  patchScramjetHeaders();

  await ensureScript(new URL("../../controller/controller.api.js", import.meta.url).href);

  let ns = {};
  try {
    ns = await import(new URL("../../controller/controller-external.js", import.meta.url).href);
  } catch {}

  const Ctor =
    ns.Controller ||
    window.$controller?.Controller ||
    window.$scramjetController?.Controller;

  if (typeof Ctor !== "function") {
    throw new Error(`Controller export not found (stub: ${Object.keys(ns).join(",") || "none"})`);
  }

  const base = new URL("../../", import.meta.url).pathname;
  const prefix = `${base}scramjet/`;
  const files = {
    scramjetPath: `${base}scramjet/scramjet.js`,
    wasmPath: `${base}scramjet/scramjet.wasm`,
    injectPath: `${base}controller/controller.inject.js`,
    wasm: `${base}scramjet/scramjet.wasm`,
    all: `${base}scramjet/scramjet.js`,
    sync: `${base}scramjet/scramjet.js`,
  };

  controller = new Ctor({
    serviceworker: worker,
    transport: transport || new NullTransport(),
    prefix,
    ...files,
    files,
    config: {
      prefix,
      ...files,
      files,
    },
  });

  if (typeof controller.wait === "function") await controller.wait();
  return controller;
}

export function setTransport(transport) {
  controller?.setTransport(transport);
}

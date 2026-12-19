import { makeTransport } from "./transport.js";

export const PRESETS = {
  mercury: { label: "Mercury (public)", url: "wss://wisp.mercurywork.shop/" },
  anura: { label: "Anura (public)", url: "wss://anura.pro/" },
  custom: { label: "Custom", url: "" },
};

const KEY = "bd.wispChain";
const ACTIVE = "bd.wispActive";
const TIMEOUT = 6000;

export function loadChain() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (Array.isArray(raw) && raw.length) return raw;
  } catch {}
  return [
    { id: "mercury", label: PRESETS.mercury.label, url: PRESETS.mercury.url },
    { id: "anura", label: PRESETS.anura.label, url: PRESETS.anura.url },
  ];
}

export function saveChain(chain) {
  localStorage.setItem(KEY, JSON.stringify(chain));
}

// Raw wisp CONNECT, used only for the settings health dots.
// Packet: type(1) streamId(u32 BE) port(u16 BE) hostname
export function probe(url, ms = TIMEOUT) {
  return new Promise((resolve, reject) => {
    let ws;
    let settled = false;
    const finish = (fn, arg) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { ws?.close(); } catch {}
      fn(arg);
    };
    const timer = setTimeout(() => finish(reject, new Error("timeout")), ms);

    try {
      ws = new WebSocket(url, "wisp");
    } catch (e) {
      return finish(reject, e);
    }

    ws.binaryType = "arraybuffer";
    ws.onopen = () => {
      const host = "example.com";
      const buf = new Uint8Array(7 + host.length);
      buf[0] = 0x01;
      buf[1] = 0; buf[2] = 0; buf[3] = 0; buf[4] = 1;
      buf[5] = 0x01; buf[6] = 0xbb;
      for (let i = 0; i < host.length; i++) buf[7 + i] = host.charCodeAt(i);
      ws.send(buf);
    };
    ws.onmessage = (ev) => {
      const d = new Uint8Array(ev.data);
      if (d[0] === 0x02) finish(resolve, url);
      else if (d[0] === 0x03) finish(reject, new Error("refused"));
    };
    ws.onerror = () => finish(reject, new Error("socket error"));
    ws.onclose = () => finish(reject, new Error("closed"));
  });
}

let connecting = null;

export async function connect(chain = loadChain()) {
  if (connecting) return connecting;

  connecting = (async () => {
    const errors = [];
    for (const entry of chain) {
      if (!entry.url) continue;
      try {
        const transport = await makeTransport(entry.url);
        if (typeof transport.init === "function") await transport.init();
        if (transport.ready === false) throw new Error("transport not ready");
        localStorage.setItem(ACTIVE, entry.id);
        return { entry, transport };
      } catch (e) {
        errors.push(`${entry.label}: ${e.message}`);
      }
    }
    throw new Error(`all wisp servers failed\n${errors.join("\n")}`);
  })();

  try {
    return await connecting;
  } finally {
    connecting = null;
  }
}
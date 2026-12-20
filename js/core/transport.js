let transportMod = null;
let libcurlMod = null;

const BASE = location.pathname.replace(/index\.html$/, "");
const PREFIX = `${BASE}scramjet/`;


async function getTransportMod() {
  if (!transportMod) {
    transportMod = await import(new URL("../../transport/index.js", import.meta.url).href);
  }
  return transportMod;
}

async function getLibcurlMod() {
  if (!libcurlMod) {
    libcurlMod = await import(new URL("../../libcurl/index.js", import.meta.url).href);
  }
  return libcurlMod;
}

export class NullTransport {
  ready = true;
  async init() {}
  async request() {
    throw new Error("no transport");
  }
  connect() {
    throw new Error("no transport");
  }
}

export async function makeTransport(wispUrl) {
  const wasmUrl = new URL("../../libcurl/libcurl.wasm", import.meta.url).href;

  // 1. Try @mercuryworkshop/proxy-transports (vendored at transport/index.js)
  try {
    const tm = await getTransportMod();
    const LibcurlTransport = tm.LibcurlTransport || tm.default?.LibcurlTransport;
    if (LibcurlTransport) {
      return new LibcurlTransport({
        wisp: wispUrl,
        wasm: wasmUrl,
      });
    }
  } catch (e) {
    console.warn("proxy-transports fallback to direct libcurl.js:", e);
  }

  // 2. Fallback: direct libcurl.js export (`export const libcurl = ...`)
  const lm = await getLibcurlMod();
  const lc = lm.libcurl || lm.default?.libcurl || lm.default || lm;
  if (!lc || typeof lc.load_wasm !== "function") {
    throw new Error(`libcurl export not found (keys: ${Object.keys(lm).join(", ")})`);
  }

  return {
    ready: false,
    async init() {
      if (!lc.ready) {
        await lc.load_wasm(wasmUrl);
      }
      lc.set_websocket(wispUrl);
      this.ready = true;
    },
    async request(remote, method, body, headers, signal) {
      return lc.fetch(remote.href, { method, body, headers, signal });
    },
    connect(url, protocols, requestHeaders, onopen, onmessage, onclose, onerror) {
      const ws = new lc.WebSocket(url, protocols, { headers: requestHeaders });
      ws.onopen = onopen;
      ws.onmessage = onmessage;
      ws.onclose = onclose;
      ws.onerror = onerror;
      return ws;
    },
  };
}

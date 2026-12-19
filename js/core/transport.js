let mod = null;

async function libcurl() {
  if (!mod) mod = await import(new URL("../../libcurl/index.js", import.meta.url).href);
  return mod;
}

export class NullTransport {
  ready = true;
  async init() {}
  async request() { throw new Error("no transport"); }
  connect() { throw new Error("no transport"); }
}

export async function makeTransport(wispUrl) {
  const m = await libcurl();
  const Ctor = m.Libcurl || m.LibcurlClient || m.default;
  if (!Ctor) throw new Error("libcurl export not found");
  return new Ctor(wispUrl);
}
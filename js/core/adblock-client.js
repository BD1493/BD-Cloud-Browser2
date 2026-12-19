const KEY = "bd.adblock";

export function adblockOn() {
  return localStorage.getItem(KEY) !== "off";
}

export function setAdblock(on) {
  localStorage.setItem(KEY, on ? "on" : "off");
  navigator.serviceWorker.getRegistration()
    .then((r) => r?.active?.postMessage({ type: "adblock", on }))
    .catch(() => {});
}

let css = "";

export async function initAdblockClient() {
  try {
    const base = new URL("../../adblock/", import.meta.url).href;
    css = await (await fetch(`${base}cosmetic.css`)).text();
  } catch {}
  setInterval(apply, 1200);
}

export function apply() {
  if (!adblockOn() || !css) return;
  for (const frame of document.querySelectorAll("#viewport iframe")) {
    try {
      const doc = frame.contentDocument;
      if (!doc || doc.__bdCss) continue;
      const style = doc.createElement("style");
      style.textContent = css;
      (doc.head || doc.documentElement).append(style);
      doc.__bdCss = true;
    } catch {}
  }
}
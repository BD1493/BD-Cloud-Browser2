const KEY = "bd.panicKey";

export function getPanicKey() {
  return localStorage.getItem(KEY) || "`";
}

export function setPanicKey(v) {
  localStorage.setItem(KEY, v);
}

function matches(e, spec) {
  if (!spec) return false;
  const parts = spec.toLowerCase().split("+");
  const key = parts.pop();
  if (e.ctrlKey !== parts.includes("ctrl")) return false;
  if (e.shiftKey !== parts.includes("shift")) return false;
  if (e.altKey !== parts.includes("alt")) return false;
  return e.key.toLowerCase() === key || e.code.toLowerCase() === key;
}

export function initPanic(tabs) {
  addEventListener("keydown", (e) => {
    if (!matches(e, getPanicKey())) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    e.preventDefault();
    const decoy = new URL("../decoy.html", import.meta.url).href;
    for (const t of tabs.tabs.values()) t.iframe.remove();
    tabs.tabs.clear();
    document.getElementById("tabs").textContent = "";
    location.replace(decoy);
  });
}
const KEY = "bd.bookmarks";

export function list() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

function save(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export function add(tab) {
  if (!tab?.url) return false;
  const items = list().filter((b) => b.url !== tab.url);
  items.unshift({ url: tab.url, title: tab.title || tab.url });
  save(items.slice(0, 200));
  return true;
}

export function remove(url) {
  save(list().filter((b) => b.url !== url));
}

export function initBookmarks(tabs) {
  const bar = document.getElementById("bookmarks");

  const render = () => {
    bar.textContent = "";
    for (const bm of list()) {
      const el = document.createElement("div");
      el.className = "bm";
      el.textContent = bm.title;
      el.title = bm.url;
      el.onclick = () => tabs.new({ url: bm.url, activate: true });
      el.oncontextmenu = (e) => { e.preventDefault(); remove(bm.url); render(); };
      bar.append(el);
    }
  };

  document.getElementById("bm-add").onclick = () => {
    const t = tabs.active;
    if (t && add(t)) render();
  };

  render();
  addEventListener("storage", render);
  return render;
}
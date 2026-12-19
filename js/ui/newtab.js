import { loadGames, openGame } from "./games.js";

const LINKS = [
  ["YouTube", "https://www.youtube.com"],
  ["Wikipedia", "https://en.wikipedia.org"],
  ["GitHub", "https://github.com"],
  ["Reddit", "https://www.reddit.com"],
  ["Discord", "https://discord.com/app"],
];

const SOURCE_URL = "https://github.com/yourname/BD-Cloud-Browser";

let clockTimer = null;

export function renderNewTab(tabs, tab) {
  const existing = document.getElementById("newtab-page");
  if (!tab.isNew) {
    if (existing) { clearInterval(clockTimer); existing.remove(); }
    return;
  }
  if (existing) return;

  const page = document.createElement("div");
  page.id = "newtab-page";
  page.innerHTML = `
    <div class="nt-clock"><span id="nt-time"></span><span id="nt-date"></span></div>
    <h1>BD Cloud Browser</h1>
    <form id="nt-form"><input id="nt-input" placeholder="Search DuckDuckGo" autocomplete="off"></form>
    <div id="nt-links"></div>
    <section id="nt-games"><h2>Games</h2><div id="nt-game-grid"></div></section>
    <footer id="nt-foot">
      AGPL-3.0 · <a href="${SOURCE_URL}" target="_blank" rel="noopener">source</a> ·
      <a href="./NOTICE" target="_blank">notices</a>
    </footer>`;

  const tick = () => {
    const now = new Date();
    page.querySelector("#nt-time").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    page.querySelector("#nt-date").textContent = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
  };
  tick();
  clearInterval(clockTimer);
  clockTimer = setInterval(tick, 15000);

  const input = page.querySelector("#nt-input");
  page.querySelector("#nt-form").onsubmit = (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (v) tabs.navigate(tab.id, toUrl(v));
  };

  const links = page.querySelector("#nt-links");
  for (const [name, url] of LINKS) {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => tabs.navigate(tab.id, url);
    links.append(b);
  }

  loadGames().then((games) => {
    const grid = page.querySelector("#nt-game-grid");
    if (!games.length) {
      grid.innerHTML = `<p class="hint">Add entries to games/games.json</p>`;
      return;
    }
    for (const g of games) {
      const card = document.createElement("button");
      card.className = "nt-game";
      card.innerHTML = `<span class="ico"></span><span class="ttl"></span>`;
      card.querySelector(".ico").textContent = g.icon || "\u{1F3AE}";
      card.querySelector(".ttl").textContent = g.title;
      card.onclick = () => openGame(tabs, g);
      grid.append(card);
    }
  });

  document.getElementById("viewport").append(page);
  setTimeout(() => input.focus(), 30);
}

export function toUrl(input) {
  const v = input.trim();
  if (/^https?:\/\//i.test(v)) return v;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v)) return `https://${v}`;
  return `https://duckduckgo.com/?q=${encodeURIComponent(v)}`;
}
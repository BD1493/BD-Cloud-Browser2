export function initFind(tabs) {
  const bar = document.getElementById("findbar");
  const input = document.getElementById("find-input");
  const count = document.getElementById("find-count");
  let hits = 0, index = 0;

  const search = (back = false) => {
    const tab = tabs.active;
    const win = tab?.iframe?.contentWindow;
    if (!win?.find) return;
    const found = win.find(input.value, !back, back, true, false, false, false);
    hits = found ? hits + 1 : 0;
    index = found ? index + 1 : 0;
    count.textContent = `${index}/${Math.max(hits, index)}`;
  };

  const open = () => { bar.hidden = false; input.focus(); input.select(); };
  const close = () => { bar.hidden = true; };

  document.getElementById("find-btn").onclick = open;
  document.getElementById("find-close").onclick = close;
  document.getElementById("find-next").onclick = () => search(false);
  document.getElementById("find-prev").onclick = () => search(true);

  input.oninput = () => { hits = 0; index = 0; search(false); };
  input.onkeydown = (e) => {
    if (e.key === "Enter") { e.preventDefault(); search(e.shiftKey); }
    if (e.key === "Escape") close();
  };

  addEventListener("keydown", (e) => {
    if (e.key === "f" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); open(); }
  });
}
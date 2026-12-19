import { toUrl } from "./newtab.js";

export function initOmnibox(tabs) {
  const input = document.getElementById("omni");
  const form = document.getElementById("omni-form");

  form.onsubmit = (e) => {
    e.preventDefault();
    const v = input.value.trim();
    const tab = tabs.active;
    if (!v || !tab) return;
    tabs.navigate(tab.id, toUrl(v));
    input.blur();
  };

  document.getElementById("back").onclick = () => tabs.back();
  document.getElementById("fwd").onclick = () => tabs.forward();
  document.getElementById("reload").onclick = () => tabs.reload();

  addEventListener("keydown", (e) => {
    if (e.key === "l" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); input.select(); }
    if (e.key === "t" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); tabs.new({ activate: true }); }
    if (e.key === "w" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); tabs.close(tabs.activeId); }
  });
}
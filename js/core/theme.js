const KEY = "bd.theme";

export function current() {
  return localStorage.getItem(KEY) || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
}

export function apply(theme = current()) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(KEY, theme);
  const btn = document.getElementById("theme-btn");
  if (btn) btn.textContent = theme === "light" ? "\u2600" : "\u263E";
}

export function toggle() {
  apply(current() === "light" ? "dark" : "light");
}

export function initTheme() {
  apply();
  document.getElementById("theme-btn").onclick = toggle;
}
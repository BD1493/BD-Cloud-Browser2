const box = () => document.getElementById("diag");

export function diag(msg, fatal = false) {
  const el = box();
  if (!el) return console.error(msg);
  el.hidden = false;
  el.textContent = String(msg).slice(0, 400);
  el.classList.toggle("fatal", fatal);
  console.error(msg);
}

export function initDiag() {
  addEventListener("error", (e) => diag(`${e.message} @ ${e.filename}:${e.lineno}`, true));
  addEventListener("unhandledrejection", (e) => diag(`rejection: ${e.reason?.message || e.reason}`, true));

  if (location.protocol === "file:") {
    diag("Opened over file:// — run `npx serve .` and use http://localhost:3000", true);
  }
}
import { diag } from "./core/diag.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function track(worker, label) {
  if (!worker) return;
  const report = () => diag(`SW ${label}: ${worker.state}`);
  report();
  worker.addEventListener("statechange", report);
}

async function waitActive(reg) {
  if (reg.active) return reg.active;
  track(reg.installing, "installing");
  track(reg.waiting, "waiting");

  for (let i = 0; i < 80 && !reg.active; i++) {
    await sleep(250);
    if (reg.installing && !reg.installing.__tracked) {
      reg.installing.__tracked = true;
      track(reg.installing, "installing");
    }
  }
  return reg.active || navigator.serviceWorker.controller || null;
}

export async function registerSW() {
  if (!("serviceWorker" in navigator)) return null;
  const base = location.pathname.replace(/index\.html$/, "");
  try {
    const reg = await navigator.serviceWorker.register(`${base}scramjet/sw.js`, {
      scope: `${base}scramjet/`,
    });
    const active = await waitActive(reg);
    if (!active) diag("SW registered but never reached 'activated' — check DevTools Application tab");
    return active;
  } catch (e) {
    diag(`SW registration threw: ${e.message}`);
    return null;
  }
}
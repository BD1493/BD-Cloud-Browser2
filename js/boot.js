import { diag, initDiag } from "./core/diag.js";
import { registerSW } from "./sw-register.js";
import { connect as connectWisp } from "./core/wisp.js";
import { createController, setTransport } from "./core/controller.js";
import { TabManager } from "./core/tabs.js";
import { initHistoryGuard } from "./core/history.js";
import { initTheme } from "./core/theme.js";
import { initOmnibox } from "./ui/omnibox.js";
import { initSettings } from "./ui/settings.js";
import { initFind } from "./ui/findbar.js";
import { initPanic } from "./core/panic.js";
import { initFullscreen } from "./core/fullscreen.js";
import { initBookmarks } from "./core/bookmarks.js";
import { initAdblockClient } from "./core/adblock-client.js";
import { toast } from "./ui/toast.js";
import { NullTransport } from "./core/transport.js";

const viewport = document.getElementById("viewport");

initDiag();
initTheme();
initHistoryGuard();

const tabs = new TabManager(viewport, null);

initAdblockClient();
initOmnibox(tabs);
initSettings(tabs);
initFind(tabs);
initBookmarks(tabs);
initPanic(tabs);
initFullscreen();

tabs.new({ activate: true });
document.getElementById("newtab").onclick = () => tabs.new({ activate: true });
document.getElementById("games-btn").onclick = () => tabs.new({ activate: true });

if (!window.crossOriginIsolated) {
  diag("Not cross-origin isolated — waiting for coi-serviceworker reload (libcurl.wasm needs COOP/COEP).");
}

(async () => {
  let worker = null;
  try {
    worker = await registerSW();
    if (!worker) diag("Service worker never activated — proxying will fail.");
  } catch (e) {
    diag(`SW: ${e.message}`);
  }

  let transport = null;
  try {
    const conn = await connectWisp();
    transport = conn.transport;
    toast(`Transport: ${conn.entry.label}`);
  } catch (e) {
    diag(`WISP/Transport failed: ${e.message}`);
  }

  try {
    tabs.controller = await createController(worker, transport);

    for (const t of [...tabs.tabs.values()]) {
      if (!t.plain) continue;
      const url = t.url;
      tabs.close(t.id);
      if (url) tabs.new({ url, activate: false });
    }
    if (!tabs.tabs.size) tabs.new({ activate: true });
    toast("Ready");
  } catch (e) {
    diag(`Engine failed to start: ${e.message}`, true);
  }

  addEventListener("online", async () => {
    try {
      const conn = await connectWisp();
      setTransport(conn.transport);
      toast(`Transport: ${conn.entry.label}`);
    } catch {}
  });
})();

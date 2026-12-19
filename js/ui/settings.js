import { loadChain, saveChain, probe, connect } from "../core/wisp.js";
import { getPanicKey, setPanicKey } from "../core/panic.js";
import { getCloak, setCloak } from "../core/cloak.js";
import { adblockOn, setAdblock } from "../core/adblock-client.js";
import { apply as applyTheme, current as currentTheme } from "../core/theme.js";
import { toast } from "./toast.js";

const PANEL = document.getElementById("settings");

export function initSettings(tabs) {
  document.getElementById("settings-btn").onclick = () => {
    PANEL.hidden = !PANEL.hidden;
    if (!PANEL.hidden) render(tabs);
  };
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !PANEL.hidden) PANEL.hidden = true;
  });
}

function close() {
  PANEL.hidden = true;
}

function render() {
  PANEL.innerHTML = `
    <div class="panel-head">
      <h2>Settings</h2>
      <button class="chrome-btn" id="panel-close" title="Close">&times;</button>
    </div>

    <h3>WISP chain</h3>
    <p class="hint">Tried top to bottom. First one that answers is used.</p>
    <div id="wisp-list"></div>
    <div class="field">
      <input type="text" id="wisp-new" placeholder="wss://your-wisp/">
      <button class="btn" id="wisp-add" style="width:auto;margin:0;padding:5px 10px">Add</button>
    </div>
    <button class="btn" id="wisp-test">Test chain</button>

    <h3>Appearance</h3>
    <div class="field">
      <label for="opt-theme">Theme</label>
      <select id="opt-theme">
        <option value="dark">Dark</option>
        <option value="light">Light</option>
      </select>
    </div>

    <h3>Launch</h3>
    <div class="field">
      <label for="opt-blank">Open in about:blank</label>
      <input type="checkbox" id="opt-blank">
    </div>

    <h3>Privacy</h3>
    <div class="field">
      <label for="opt-adb">Ad blocker</label>
      <input type="checkbox" id="opt-adb">
    </div>
    <button class="btn" id="filters-update">Update filter lists</button>

    <h3>Disguise</h3>
    <div class="field">
      <label for="opt-cloak">Tab cloak</label>
      <select id="opt-cloak">
        <option value="none">None</option>
        <option value="drive">Google Drive</option>
        <option value="gmail">Gmail</option>
        <option value="classroom">Google Classroom</option>
        <option value="docs">Google Docs</option>
      </select>
    </div>
    <div class="field">
      <label for="opt-panic">Panic key</label>
      <input type="text" id="opt-panic" readonly>
    </div>

    <h3>Reset</h3>
    <button class="btn danger" id="wipe">Clear all local data</button>
  `;

  PANEL.querySelector("#panel-close").onclick = close;

  const theme = PANEL.querySelector("#opt-theme");
  theme.value = currentTheme();
  theme.onchange = () => applyTheme(theme.value);

  const blank = PANEL.querySelector("#opt-blank");
  blank.checked = localStorage.getItem("bd.aboutBlank") === "on";
  blank.onchange = () => {
    if (blank.checked) localStorage.setItem("bd.aboutBlank", "on");
    else localStorage.removeItem("bd.aboutBlank");
    toast("Applies on next load");
  };

  const adb = PANEL.querySelector("#opt-adb");
  adb.checked = adblockOn();
  adb.onchange = () => setAdblock(adb.checked);

  const cloak = PANEL.querySelector("#opt-cloak");
  cloak.value = getCloak();
  cloak.onchange = () => setCloak(cloak.value);

  const panic = PANEL.querySelector("#opt-panic");
  panic.value = getPanicKey();
  panic.onclick = () => {
    panic.value = "press a key…";
    const grab = (e) => {
      e.preventDefault();
      const parts = [];
      if (e.ctrlKey) parts.push("ctrl");
      if (e.shiftKey) parts.push("shift");
      if (e.altKey) parts.push("alt");
      if (!["Control", "Shift", "Alt"].includes(e.key)) parts.push(e.key);
      const spec = parts.join("+");
      setPanicKey(spec);
      panic.value = spec;
      removeEventListener("keydown", grab, true);
    };
    addEventListener("keydown", grab, true);
  };

  PANEL.querySelector("#filters-update").onclick = async () => {
    const { refreshFilters } = await import("../core/filters.js");
    try { await refreshFilters(); toast("Filters updated"); }
    catch { toast("Update failed"); }
  };

  PANEL.querySelector("#wipe").onclick = () => {
    localStorage.clear();
    location.reload();
  };

  const list = PANEL.querySelector("#wisp-list");
  const draw = () => {
    const chain = loadChain();
    list.textContent = "";
    chain.forEach((entry, i) => {
      const row = document.createElement("div");
      row.className = "wisp-row";
      row.innerHTML = `<span class="dot"></span><span class="url"></span>
        <button data-a="up">↑</button><button data-a="down">↓</button><button data-a="del">×</button>`;
      row.querySelector(".url").textContent = `${entry.label} — ${entry.url}`;
      row.querySelector("[data-a=up]").onclick = () => {
        if (i === 0) return;
        const c = loadChain();
        [c[i - 1], c[i]] = [c[i], c[i - 1]];
        saveChain(c);
        draw();
      };
      row.querySelector("[data-a=down]").onclick = () => {
        const c = loadChain();
        if (i >= c.length - 1) return;
        [c[i + 1], c[i]] = [c[i], c[i + 1]];
        saveChain(c);
        draw();
      };
      row.querySelector("[data-a=del]").onclick = () => {
        const c = loadChain();
        c.splice(i, 1);
        saveChain(c);
        draw();
      };
      list.append(row);
    });
  };

  PANEL.querySelector("#wisp-add").onclick = () => {
    const inp = PANEL.querySelector("#wisp-new");
    const url = inp.value.trim();
    if (!/^wss?:\/\//.test(url)) return toast("Must start with wss://");
    const c = loadChain();
    c.push({ id: `custom-${Date.now()}`, label: "Custom", url });
    saveChain(c);
    inp.value = "";
    draw();
  };

  PANEL.querySelector("#wisp-test").onclick = async () => {
    const rows = [...list.querySelectorAll(".wisp-row")];
    const chain = loadChain();
    for (let i = 0; i < rows.length; i++) {
      const dot = rows[i].querySelector(".dot");
      dot.className = "dot";
      try { await probe(chain[i].url, 4000); dot.className = "dot ok"; }
      catch { dot.className = "dot bad"; }
    }
    try { await connect(); toast("Connected"); } catch { toast("All servers failed"); }
  };

  draw();
}
import { replaceUrl } from "./history.js";
import { applyCloak } from "./cloak.js";
import { renderNewTab } from "../ui/newtab.js";
import { diag } from "./diag.js";

let seq = 0;
const WATCH_MS = 600;

export class TabManager {
  constructor(viewport, controller) {
    this.viewport = viewport;
    this.controller = controller;
    this.tabs = new Map();
    this.activeId = null;
    this.strip = document.getElementById("tabs");
  }

  new({ url = "", activate = true, plain = false, title = "New Tab" } = {}) {
    const id = `t${++seq}`;
    const el = document.createElement("div");
    el.className = "tab";
    el.dataset.id = id;
    el.innerHTML = `<img class="fav" alt=""><span class="label"></span><button class="x" title="Close">&times;</button>`;
    el.querySelector(".label").textContent = title;
    el.onclick = (e) => { if (!e.target.classList.contains("x")) this.activate(id); };
    el.querySelector(".x").onclick = (e) => { e.stopPropagation(); this.close(id); };
    this.strip.append(el);

    const tab = { id, el, url, title, isNew: !url, plain };

    if (plain || !this.controller) {
      const iframe = document.createElement("iframe");
      iframe.className = "hidden";
      tab.iframe = iframe;
      tab.plain = true;
      if (url) iframe.src = url;
      this.viewport.append(iframe);
    } else {
      const frame = this.controller.createFrame();
      tab.frame = frame;
      tab.iframe = frame.element;
      tab.iframe.classList.add("hidden");
      this.viewport.append(tab.iframe);
      this.watch(tab);
    }

    this.tabs.set(id, tab);
    if (activate) this.activate(id);

    if (url && !plain) this.navigate(id, url);
    if (tab.isNew) renderNewTab(this, tab);

    return id;
  }

  decode(tab, href) {
    const prefix = tab.frame?.prefix;
    if (!prefix) return "";
    const i = href.indexOf(prefix);
    if (i === -1) return "";
    try { return decodeURIComponent(href.slice(i + prefix.length)); } catch { return ""; }
  }

  watch(tab) {
    const iv = setInterval(() => {
      if (!tab.iframe.isConnected) return clearInterval(iv);
      let href, title;
      try { href = tab.iframe.contentWindow.location.href; } catch { return; }
      try { title = tab.iframe.contentDocument.title; } catch {}

      const real = this.decode(tab, href);
      if (real && real !== tab.url) {
        tab.url = real;
        tab.isNew = false;
        replaceUrl();
        if (tab.id === this.activeId) document.getElementById("omni").value = real;
        renderNewTab(this, tab);
      }
      if (title && title !== tab.title) {
        tab.title = title;
        tab.el.querySelector(".label").textContent = title;
        if (tab.id === this.activeId) applyCloak(title);
      }
    }, WATCH_MS);
    tab.watcher = iv;
  }

  navigate(id, url) {
    const tab = this.tabs.get(id);
    if (!tab || !url) return;
    tab.isNew = false;
    renderNewTab(this, tab);

    if (tab.frame) {
      tab.frame.go(url);
    } else {
      if (!this.controller) diag("No engine yet — loading directly, so sites that block framing may appear blank");
      tab.iframe.src = url;
      tab.url = url;
      if (tab.id === this.activeId) document.getElementById("omni").value = url;
    }
  }

  activate(id) {
    const tab = this.tabs.get(id);
    if (!tab) return;
    for (const [tid, t] of this.tabs) {
      const on = tid === id;
      t.el.classList.toggle("active", on);
      t.iframe.classList.toggle("active", on);
      t.iframe.classList.toggle("hidden", !on);
    }
    this.activeId = id;
    document.getElementById("omni").value = tab.url;
    applyCloak(tab.title);
    renderNewTab(this, tab);
    tab.iframe.focus();
  }

  close(id) {
    const tab = this.tabs.get(id);
    if (!tab) return;
    clearInterval(tab.watcher);
    tab.iframe.remove();
    tab.el.remove();
    this.tabs.delete(id);
    if (this.activeId === id) {
      const next = this.tabs.keys().next();
      next.done ? this.new({ activate: true }) : this.activate(next.value);
    }
  }

  get active() { return this.activeId ? this.tabs.get(this.activeId) : null; }
  back() { this.active?.frame?.back(); }
  forward() { this.active?.frame?.forward(); }
  reload() {
    const t = this.active;
    if (!t) return;
    if (t.isNew) renderNewTab(this, t);
    else if (t.frame) t.frame.reload();
    else t.iframe.src = t.iframe.src;
  }
}
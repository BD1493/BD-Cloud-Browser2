const KEY = "bd.cloak";
const META = {
  none: null,
  drive: { title: "My Drive - Google Drive", icon: "drive.svg" },
  gmail: { title: "Inbox - Gmail", icon: "gmail.svg" },
  classroom: { title: "Classes - Google Classroom", icon: "classroom.svg" },
  docs: { title: "Untitled document - Google Docs", icon: "docs.svg" },
};

export function getCloak() {
  return localStorage.getItem(KEY) || "none";
}

export function setCloak(id) {
  localStorage.setItem(KEY, id);
  applyCloak(document.title);
}

export function applyCloak(title) {
  const id = getCloak();
  for (const c of [...document.body.classList]) {
    if (c.startsWith("cloak-")) document.body.classList.remove(c);
  }
  const cloak = META[id];
  if (!cloak) {
    document.title = title || "New Tab";
    setIcon("../../icons/favicon.svg");
    return;
  }
  document.body.classList.add(`cloak-${id}`);
  document.title = cloak.title;
  setIcon(`../../cloak/${cloak.icon}`);
}

function setIcon(rel) {
  let link = document.querySelector("link[rel=icon]");
  if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.append(link); }
  link.href = new URL(rel, import.meta.url).href;
}
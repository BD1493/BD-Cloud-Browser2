export function initFullscreen() {
  const app = document.getElementById("app");
  document.getElementById("fullscreen").onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  document.addEventListener("fullscreenchange", () => {
    app.classList.toggle("chrome-hidden", !!document.fullscreenElement);
  });
}
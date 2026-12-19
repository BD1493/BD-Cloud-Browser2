let cache = null;

export async function loadGames() {
  if (cache) return cache;
  try {
    const res = await fetch(new URL("../../games/games.json", import.meta.url));
    cache = (await res.json()).games || [];
  } catch { cache = []; }
  return cache;
}

export function openGame(tabs, game) {
  const url = new URL(`../../${game.file}`, import.meta.url).href;
  tabs.new({ url, plain: true, activate: true, title: game.title });
}
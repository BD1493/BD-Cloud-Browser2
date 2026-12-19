# BD-Cloud-Browser

Static self-hosted proxy browser. Scramjet + libcurl.js over a WISP chain,
DuckDuckGo search, tabs, bookmarks, panic key, tab cloak, in-SW ad blocker.
No bundler, no server, no runtime npm.

## Build

Local only, output is committed.

    node scripts/vendor.mjs          # pinned scramjet, controller, transports, libcurl
    node scripts/build-filters.mjs   # EasyList et al -> adblock/rules.json

vendor.mjs writes VERSIONS. Scramjet 2.1.0 and scramjet-controller 0.1.0 are a
matched pair; bump both together or the runtime version assert trips.

Vendoring by hand: copy only from a package's dist/. Scramjet is scramjet.js and
scramjet.wasm. The service worker lives in scramjet-controller, not scramjet.

## Deploy

Headers are mandatory. libcurl.wasm needs SharedArrayBuffer, so the origin must be
cross-origin isolated or nothing loads.

  Cloudflare Pages / Netlify   ship _headers as-is
  Vercel                       convert _headers to vercel.json
  GitHub Pages                 coi-serviceworker.js fallback, double cold load
  Neocities / suru.to          won't run libcurl

Subpath deploys work, the worker is scoped to /scramjet/ not /.

## Local dev

    npx wrangler pages dev .
    npx serve .        # uses serve.json for the headers

VS Code Live Server does not send COOP/COEP, libcurl will not start there.

## First run

Settings, put your own WISP on top, Test chain, confirm green dots. Defaults are
public and rate-limited near 500 kB/s per IP.

## Games

Drop files in games/ and list them in games/games.json. They load in a plain
same-origin frame, not through the proxy, so they work offline and without WISP.

## Limits

No Widevine. YouTube plays, DRM content doesn't, quality caps near 1080p.
Turnstile usually clears, interactive challenges can loop, reload the tab.
about:blank launch needs popups allowed and one prior visit to the real URL.
Ad blocking is host-level plus cosmetic, some ads survive. Filter refresh is
manual so lists go stale.

## Privacy

Real URLs never enter history, every navigation is a replaceState to the app root
and frames are no-referrer. Your WISP sees every request it carries, run your own.

## License

AGPL-3.0-or-later, see LICENSE. Third-party terms in NOTICE. Bundled filter lists
are GPLv3 and CC BY-SA so rules.json carries the same terms. Public hosting means
section 13 applies, keep the source link in the home page footer.
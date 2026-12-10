// Static server for the built site, used by the Playwright suite.
//
// It resolves URLs the way GitHub Pages does for the output Astro emits with
// `build.format: "file"`: `/cv` is `cv.html`, `/patents` is `patents.html`.
//
// `/kubrick` and `/photos` are separate apps on the production domain, not part of
// this build, so they are answered with a stub: a test can then check that a tap
// really leaves the page without depending on apps this repo does not own.
//
// With `--rocket` the server also emulates Cloudflare Rocket Loader, which is on
// for gfrison.com: every <script> that does not opt out with
// `data-cfasync="false"` is taken over and executed only after `window.load`.
// That is what the production CDN does to the site's own scripts.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(process.argv[2] ?? "dist");
const port = Number(process.argv[3] ?? 4321);
const rocket = process.argv.includes("--rocket");

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".xml": "application/xml",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain",
  ".pdf": "application/pdf",
  // Pagefind compiles its index with WebAssembly.instantiateStreaming, which
  // only accepts this exact content type. GitHub Pages/Cloudflare serve it in
  // production, so the test server has to as well.
  ".wasm": "application/wasm",
};

const stubs = {
  "/kubrick":
    "<!doctype html><html><head><title>Kubrick</title></head><body><h1>Kubrick</h1></body></html>",
  "/photos":
    "<!doctype html><html><head><title>Photos</title></head><body><h1>Photos</h1></body></html>",
};

// Runs at parse time and replays the parked scripts once the page is loaded,
// which is late: images, fonts and third-party tags all have to settle first. The
// real Rocket Loader has to fetch and parse its own loader before it can replay
// anything, so the replay lags `load` by a moment as well.
const ROCKET_LOADER = `<script data-rocket-loader>
(function () {
  function replay() {
    var parked = [].slice.call(
      document.querySelectorAll('script[type="text/x-rocket-loader"]')
    );
    parked.forEach(function (parked) {
      var el = document.createElement("script");
      var type = parked.getAttribute("data-rocket-type");
      if (type) el.type = type;
      var src = parked.getAttribute("data-rocket-src");
      if (src) el.src = src;
      else el.textContent = parked.textContent;
      parked.replaceWith(el);
    });
  }
  function later() {
    setTimeout(replay, 1000);
  }
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later);
})();
</script>`;

const SCRIPT_TAG = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

function rocketLoad(html) {
  const parked = html.replace(SCRIPT_TAG, (match, attrs, body) => {
    // Rocket Loader leaves a script alone when it opts out, and it never takes
    // over its own loader.
    if (/data-cfasync\s*=\s*["']?false/i.test(attrs)) return match;
    if (/data-rocket-loader/.test(attrs)) return match;
    const type = /\btype\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const kept =
      (type ? ` data-rocket-type="${type}"` : "") +
      (src ? ` data-rocket-src="${src}"` : "");
    return `<script type="text/x-rocket-loader"${kept}>${src ? "" : body}</script>`;
  });
  return parked.replace(/<head\b[^>]*>/i, (head) => head + ROCKET_LOADER);
}

const server = createServer(async (req, res) => {
  const path = decodeURIComponent((req.url ?? "/").split("?")[0]);

  if (path in stubs) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(stubs[path]);
    return;
  }

  const candidates = extname(path)
    ? [path]
    : [`${path.replace(/\/$/, "")}.html`, `${path}/index.html`];
  if (path === "/") candidates.push("/index.html");

  for (const candidate of candidates) {
    const file = join(root, normalize(candidate));
    if (!file.startsWith(root)) continue;
    try {
      let body = await readFile(file);
      const type = mime[extname(file)] ?? "application/octet-stream";
      if (rocket && type.startsWith("text/html")) {
        body = Buffer.from(rocketLoad(body.toString("utf8")));
      }
      res.writeHead(200, { "content-type": type });
      res.end(body);
      return;
    } catch {
      // try the next candidate
    }
  }

  res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
  res.end(
    "<!doctype html><html><head><title>404</title></head><body><h1>404</h1></body></html>",
  );
});

server.listen(port, "127.0.0.1", () =>
  process.stdout.write(
    `static server: http://127.0.0.1:${port} root=${root}${rocket ? " rocket-loader=on" : ""}\n`,
  ),
);

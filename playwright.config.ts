import { defineConfig, devices } from "@playwright/test";

/**
 * Regression tests for the built site, run against a real mobile engine.
 *
 * The suite builds `dist/` and serves it the way the site is actually delivered:
 * GitHub Pages resolves the slash-less URLs Astro emits with
 * `build.format: "file"`, and Cloudflare Rocket Loader sits in front and defers
 * the page's own scripts until after `window.load`. The second server reproduces
 * that deferral, which is what the mobile menu has to survive.
 *
 * `/kubrick` and `/photos` are separate apps on the production domain, so the
 * fixture server answers them with a stub (see tests/serve.mjs).
 */
const PLAIN = 4321;
const CDN = 4322;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PLAIN}`,
  },
  webServer: [
    {
      command: `node tests/serve.mjs dist ${PLAIN}`,
      url: `http://127.0.0.1:${PLAIN}/`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: `node tests/serve.mjs dist ${CDN} --rocket`,
      url: `http://127.0.0.1:${CDN}/`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
  projects: [
    {
      name: "iPhone",
      testMatch: "**/mobile-*.spec.ts",
      use: { ...devices["iPhone 14"], defaultBrowserType: "webkit" },
    },
    {
      name: "desktop",
      testMatch: "**/desktop-*.spec.ts",
      use: { ...devices["Desktop Safari"], defaultBrowserType: "webkit" },
    },
  ],
});

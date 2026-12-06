/**
 * The public address of a page. `astro.config.ts` sets `build.format: "file"`
 * so GitHub Pages serves `/foo` without a trailing-slash redirect, and Astro
 * then emits `foo.html`: strip the extension wherever the URL is displayed,
 * canonicalised, highlighted or shared.
 */
export function cleanUrl(url: string): string {
  return url.replace(/\.html$/, "");
}

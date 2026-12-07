import type { APIRoute } from "astro";

// The photos app is a separate webapp with its own deployment, so its sitemap is
// not part of the one `@astrojs/sitemap` generates here. A `robots.txt` may name
// several sitemaps, and that is how crawlers are told about the photos. The
// address is absolute because the app lives on the production domain only.
const otherSitemaps = ["https://gfrison.com/photos/sitemap.xml"];

const getRobotsTxt = (sitemapURL: URL) => `
User-agent: *
Allow: /

Sitemap: ${sitemapURL.href}
${otherSitemaps.map(sitemap => `Sitemap: ${sitemap}`).join("\n")}
`;

export const GET: APIRoute = ({ site }) => {
  const sitemapURL = new URL("sitemap-index.xml", site);
  return new Response(getRobotsTxt(sitemapURL));
};

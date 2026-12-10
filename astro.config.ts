import {
  defineConfig,
  envField,
  fontProviders,
  svgoOptimizer,
} from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { rehypeHeadingIds, unified } from "@astrojs/markdown-remark";
import rehypeCallouts from "rehype-callouts";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import redirects from "./redirects.json";
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from "@shikijs/transformers";
import { transformerFileName } from "./src/utils/transformers/fileName";
import { rehypeTableWrapper } from "./src/utils/rehypeTableWrapper";
import {
  inlineTocDeprecation,
  rehypeInlineToc,
} from "./src/utils/rehypeInlineToc";
import config from "./gfrison.config";
import { sitemapCustomPages } from "./src/custom/sitemapPages";

// The reserved pagination segment of a folder listing: `/page2`, `/2022/page3`,
// `/patents/page1`. See src/pages/[...slug].astro.
const PAGINATED_PAGE = /\/page\d+$/;

export default defineConfig({
  site: config.site.url,
  // Canonical URLs and links carry no trailing slash: `/2018/06/28/first-steps-evolutionary`,
  // not `/2018/06/28/first-steps-evolutionary/`. The dev server redirects to the
  // slash-less form.
  trailingSlash: "never",
  // Emit `foo.html` instead of `foo/index.html`. GitHub Pages redirects `/foo`
  // to `/foo/` when the directory exists, while the Cloudflare rule for this
  // domain strips the slash again, so the two bounce in a loop (and one hop goes
  // through http). GitHub Pages serves `/foo` from `foo.html` directly, so with
  // this format there is no redirect at all and the URL stays slash-less.
  build: {
    format: "file",
  },
  integrations: [
    mdx(),
    sitemap({
      customPages: sitemapCustomPages,
      // MIGRATION (T8): `redirects.json` holds old addresses — Jekyll-era ones,
      // the photos app's root-level album spellings, retired infrastructure URLs —
      // that are answered by a meta-refresh stub. A stub is not content: only its
      // target belongs to the sitemap, as it was on the Jekyll site.
      //
      // A `pageN` page is one page of a listing whose folder is already in the
      // sitemap, so the pagination pages stay out of it too.
      filter: page => {
        const path = new URL(page).pathname.replace(/\/+$/, "") || "/";
        if (PAGINATED_PAGE.test(path)) {
          return false;
        }
        if (config.features?.showArchives === false && /^\/archives$/.test(path)) {
          return false;
        }
        return !Object.hasOwn(redirects, path);
      },
    }),
    inlineTocDeprecation(),
  ],
  i18n: {
    locales: ["en"],
    defaultLocale: "en",
    routing: {
      prefixDefaultLocale: false,
    },
  },
  markdown: {
    // Deprecated: the theme no longer uses remark-toc or remark-collapse. They
    // stay in package.json so a customised config importing them still builds,
    // and are removed in v8.
    // MIGRATION (T8): the Jekyll site rendered `$…$`, `$$…$$`, `\[…\]` and
    // `\begin{…}` with MathJax (5 posts set `mathjax: true`, but formulas appear
    // in many more). remark-math + rehype-katex do the same job at build time,
    // for every document; the stylesheet comes from src/custom/Head.astro.
    // `tools/verify.py math` fails the build on the `katex-error` class, which is
    // what KaTeX emits for malformed input.
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [
        rehypeHeadingIds,
        rehypeInlineToc,
        rehypeCallouts,
        rehypeTableWrapper,
        rehypeKatex,
      ],
    }),
    shikiConfig: {
      themes: { light: "min-light", dark: "night-owl" },
      defaultColor: false,
      wrap: false,
      // Shiki has no Answer Set Programming grammar; ASP is Prolog-like, so
      // `asp` fences (one patent document) use the Prolog highlighter instead
      // of warning and falling back to plaintext.
      langAlias: { asp: "prolog" },
      transformers: [
        transformerFileName({ style: "v2", hideDot: false }),
        transformerNotationHighlight(),
        transformerNotationWordHighlight(),
        transformerNotationDiff({ matchAlgorithm: "v3" }),
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  fonts: [
    {
      name: "Google Sans Code",
      cssVariable: "--font-google-sans-code",
      provider: fontProviders.google(),
      fallbacks: ["monospace"],
      weights: [300, 400, 500, 600, 700],
      styles: ["normal", "italic"],
      formats: ["woff", "ttf"],
    },
    {
      // Code blocks and inline code: Fira Code carries the programming
      // ligatures (`->`, `=>`, `!=`, …) that Google Sans Code does not.
      name: "Fira Code",
      cssVariable: "--font-fira-code",
      provider: fontProviders.google(),
      fallbacks: ["monospace"],
      weights: [400, 500, 600, 700],
      styles: ["normal"],
      formats: ["woff2", "woff"],
    },
  ],
  env: {
    schema: {
      PUBLIC_GOOGLE_SITE_VERIFICATION: envField.string({
        access: "public",
        context: "client",
        optional: true,
      }),
    },
  },
  experimental: {
    svgOptimizer: svgoOptimizer(),
  },
});

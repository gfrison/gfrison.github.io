import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import config from "@/config";

// MIGRATION (T8): the Jekyll site's URLs are the site's routing contract, so every
// document lives directly under src/content in a tree that mirrors its permalink
// (src/content/2025/01-ai.md -> /2025/01-ai, src/content/cv.md -> /cv).
// `_drafts` and `_archive` are excluded by `pattern`: the glob loader only matches
// files whose every path segment does not start with "_", so unpublished documents
// are never loaded. See tools/jekyll2astro.py for the tree rule.
export const BLOG_PATH = "src/content";

const posts = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: `./${BLOG_PATH}` }),
  schema: z.object({
    author: z.string().default(config.site.author),
    // The Jekyll corpus has page documents (cv, contact, the /patents and
    // /projects hubs and their children) without a publication date: they render
    // through the page layout. See src/custom/docs.ts.
    pubDatetime: z.date().optional(),
    modDatetime: z.date().optional().nullable(),
    title: z.string(),
    featured: z.boolean().optional(),
    draft: z.boolean().optional(),
    tags: z.array(z.string()).default(["others"]),
    // Written by tools/jekyll2astro.py from the Jekyll collection (and a few
    // content rules: pdf documents, /rnd). Drives the listing icon and the
    // future per-type renderer.
    type: z
      .enum(["post", "patent", "project", "pdf", "rnd"])
      .default("post"),
    // Every og_image of the Jekyll corpus points at a file copied verbatim into
    // public/assets, not at a bundler asset, so it stays a plain string: an
    // `image()` schema would try to resolve `/assets/…` through Astro's asset
    // reconciler and fail with `ImageNotFound`.
    ogImage: z.string().optional(),
    // A PDF document (`pdf: /assets/cv.pdf`): src/custom/PdfViewer.astro renders
    // it instead of the (empty) body. Kept from the Jekyll frontmatter, which
    // tools/check.py compares field by field.
    pdf: z.string().optional(),
    description: z.string(),
    // Kept verbatim from the Jekyll frontmatter of page documents: the /patents
    // and /projects entries carry `date` and `last_modified_at` instead of
    // `pubDatetime`/`modDatetime`. Used to order hub listings.
    date: z.coerce.date().optional(),
    last_modified_at: z.coerce.date().optional(),
    canonicalURL: z.string().optional(),
    hideEditPost: z.boolean().optional(),
    hideToc: z.boolean().optional(),
    // `view: grid` marks a hub document: its child documents are listed under it
    // (Jekyll: `entries_layout: grid`). See src/custom/HubList.astro.
    view: z.string().optional(),
    // The filing record of a patent document, rendered by src/custom/PatentMeta.astro
    // in place of the table the Jekyll corpus held in the document body. Only
    // `patents/` documents carry it, and the /patents hub itself does not, so it
    // is optional. `published` is the application-publication date a pending
    // filing has instead of a grant date.
    patent: z
      .object({
        id: z.string(),
        url: z.string().optional(),
        status: z.enum(["granted", "pending", "rejected"]),
        submitted: z.coerce.date(),
        granted: z.coerce.date().optional(),
        published: z.coerce.date().optional(),
        authorship: z.string(),
      })
      .optional(),
    // An empty value means "not set", so the site timezone applies.
    timezone: z
      .string()
      .optional()
      .transform(tz => tz || undefined),
  }),
});

export const collections = { posts };

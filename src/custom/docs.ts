import type { Page } from "astro";
import { type CollectionEntry, getCollection } from "astro:content";
import { getRelativeLocaleUrl } from "astro:i18n";
import redirects from "../../redirects.json";
import config from "@/config";

/**
 * A document of the site's single content collection.
 *
 * The Jekyll corpus held two kinds of page in one URL space, so the migration
 * keeps them in one collection and tells them apart by their frontmatter:
 * postings (`_posts`, and dated `_pages` such as /master-thesis) carry
 * `pubDatetime`, page documents (`cv`, `contact`, the `/patents` and `/projects`
 * hubs and their children) do not. src/utils/postFilter.ts applies the same
 * rule, so listings, tag pages, feeds and pagination only ever see postings.
 */
export type Doc = CollectionEntry<"posts">;

/**
 * A document that belongs to a listing: a feed, tag page, the archive, the
 * paginated index and prev/next navigation all show dated documents only.
 *
 * `pubDatetime` is optional in the schema (page documents have none), so this
 * narrowed shape is what those listings work with once the date is known to be
 * there. `postFilter()` and `isPosting()` are the two ways to obtain it.
 */
export type Posting = Doc & { data: { pubDatetime: Date } };

/** Whether a document is a blog posting and renders through `PostDoc.astro`. */
export function isPosting(doc: Doc): doc is Posting {
  return doc.data.pubDatetime !== undefined;
}

/**
 * The filing record of a patent document (the `patent` frontmatter field), or
 * undefined for every other document — including the `/patents` hub, which
 * aggregates patents without being one.
 */
export type Patent = NonNullable<Doc["data"]["patent"]>;

/** How far a patent got: `granted`, `pending` or `rejected`. */
export type PatentStatus = Patent["status"];

/**
 * A neighbour of a posting in prev/next navigation, or null at either end of
 * the list. `src/custom/post/_components/AdjacentPostNav.astro` draws it.
 */
export type AdjacentPosting = {
  id: string;
  title: string;
  filePath: string | undefined;
} | null;

/**
 * The posting at `index` of a newest-first list, as navigation wants it.
 *
 * It lives here rather than in the route because a `.astro` file's
 * `getStaticPaths` cannot see functions declared alongside it.
 */
export function adjacent(postings: Posting[], index: number): AdjacentPosting {
  const post = postings[index];
  return post
    ? { id: post.id, title: post.data.title, filePath: post.filePath }
    : null;
}

/** Whether a document aggregates the documents nested below it (`view: grid`). */
export function isHub(doc: Doc): boolean {
  return doc.data.view === "grid";
}

/**
 * The document's URL as a param of the root catch-all route: no leading slash,
 * no locale, no Astro base — Astro adds those.
 *
 * A glob-loader id is the document's path under `src/content` without its
 * extension, and tools/jekyll2astro.py writes every document to the folder that
 * mirrors its permalink, so the id *is* the URL (`2008/lets-get-scrum`, `cv`).
 * The two hub documents live in `patents/index.md` / `projects/index.md` and are
 * published at `/patents` and `/projects`, so a trailing `index` is dropped.
 */
export function docParam(doc: Pick<Doc, "id">): string {
  return doc.id.replace(/^\/+/, "").replace(/\/index$/, "");
}

/** The URL a document is served at, including locale and Astro `base` prefixes. */
export function docUrl(
  doc: Pick<Doc, "id">,
  locale: string = config.site.lang
): string {
  return getRelativeLocaleUrl(locale, docParam(doc));
}

/**
 * The creation date of a document, for ordering and for the listing byline.
 *
 * A posting is created when it was published (`pubDatetime`); a Jekyll page
 * document keeps its source `date`. `last_modified_at` is only a fallback for
 * a document that has neither, because an update must never reorder a listing.
 */
export function creationDate(doc: Doc): Date | undefined {
  const { date, pubDatetime, last_modified_at } = doc.data;
  return date ?? pubDatetime ?? last_modified_at;
}

/** The documents a hub page lists below it (Jekyll: `layout: collection` with
 * `sort_by: date`, `sort_order: reverse`), ie. every non-draft document whose
 * URL is nested under the hub's URL, newest first.
 */
export function hubChildren(hub: Doc, docs: Doc[]): Doc[] {
  const prefix = docParam(hub) + "/";
  return docs
    .filter(
      child =>
        child.id !== hub.id &&
        !child.data.draft &&
        docParam(child).startsWith(prefix)
    )
    .sort(
      (a, b) =>
        createdAt(b) - createdAt(a) ||
        a.data.title.localeCompare(b.data.title)
    );
}

/** The folder (URL directory) of a document: `2022/04/26` or `patents`. */
export function folderOf(doc: Pick<Doc, "id">): string {
  const parts = doc.id.split("/");
  parts.pop();
  return parts.join("/");
}

/**
 * Folders whose display name the URL does not spell out; every other segment is
 * simply capitalised (`2022` -> `2022`, `foo-bar` -> `Foo-bar`).
 */
const FOLDER_LABELS: Record<string, string> = {
  patents: "Patents",
  projects: "Projects",
  rnd: "R&D",
};

/** The display name of one folder segment. */
export function folderLabel(segment: string): string {
  const known = FOLDER_LABELS[segment];
  return known ?? segment.charAt(0).toUpperCase() + segment.slice(1);
}

/** The display name of a folder path: `2022/04` -> `2022 / 04`. */
export function folderTitle(folder: string): string {
  return folder.split("/").filter(Boolean).map(folderLabel).join(" / ");
}

/** The document type written by the transformer (post, patent, …). */
export function docType(doc: Pick<Doc, "data">): string {
  return doc.data.type;
}

/**
 * The documents listed under a folder, recursively. A folder's own index
 * document is not part of its listing (the document wins at that path).
 */
export function docsInFolder(docs: Doc[], folder: string): Doc[] {
  const prefix = folder ? folder + "/" : "";
  return docs.filter(doc => {
    if (doc.data.draft) return false;
    if (!folder) return true;
    if (doc.id === folder || doc.id === `${folder}/index`) return false;
    return doc.id.startsWith(prefix);
  });
}

/**
 * Every folder path that has a listing: all ancestors of every document plus
 * the root. A hub document (id `patents`, with children `patents/...`) also
 * names its own folder, because its path is a folder root too.
 */
export function folderPrefixes(docs: Doc[]): string[] {
  const folders = new Set<string>([""]);
  for (const doc of docs) {
    const parts = doc.id.split("/");
    for (let i = 1; i < parts.length; i++) {
      folders.add(parts.slice(0, i).join("/"));
    }
    if (docs.some(other => other.id.startsWith(doc.id + "/"))) {
      folders.add(doc.id);
    }
  }
  return [...folders].sort();
}

/**
 * One page of a listing.
 *
 * This is Astro's own `Page` shape, so the theme's `Pagination.astro` takes it
 * unchanged; it is built by hand (see `paginateDocs`) because Astro's
 * `paginate()` requires the route parameter to be named `page`, while the
 * listings use the old site's `page2`, `page3`, … segments.
 */
export type DocPage = Page<Doc>;

/**
 * Split a listing into pages. `pathFor` returns the route path (without the
 * leading slash) of page n; the caller decides whether page 1 is the folder
 * itself or the reserved `page1` when a document owns the folder root.
 */
export function paginateDocs(
  docs: Doc[],
  pageSize: number,
  pathFor: (page: number) => string
): Array<{ path: string; page: DocPage }> {
  const total = docs.length;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const url = (page: number) => {
    const path = pathFor(page);
    return path ? `/${path}` : "/";
  };

  return Array.from({ length: lastPage }, (_, index) => {
    const currentPage = index + 1;
    const start = index * pageSize;
    const end = Math.min(start + pageSize, total) - 1;
    return {
      path: pathFor(currentPage),
      page: {
        data: docs.slice(start, currentPage * pageSize),
        start,
        end,
        total,
        currentPage,
        size: pageSize,
        lastPage,
        url: {
          current: url(currentPage),
          prev: currentPage > 1 ? url(currentPage - 1) : undefined,
          next: currentPage < lastPage ? url(currentPage + 1) : undefined,
          first: currentPage > 1 ? url(1) : undefined,
          last: currentPage < lastPage ? url(lastPage) : undefined,
        },
      },
    };
  });
}

/**
 * Creation date of a document, in milliseconds (see `creationDate`).
 * Documents with no date at all sort last.
 */
export function createdAt(doc: Doc): number {
  return creationDate(doc)?.getTime() ?? 0;
}

/** Every document of the collection, in a stable (url) order. */
export async function getDocs(): Promise<Doc[]> {
  const docs = await getCollection("posts");
  return docs.sort((a, b) => docParam(a).localeCompare(docParam(b)));
}

/**
 * The documents of the home and posts listings: every non-draft document of any
 * folder (posts, patents, projects, rnd, root pages), newest first by creation
 * date. Both routes use this list so the home's paging link continues it.
 */
export async function getListingDocs(): Promise<Doc[]> {
  const docs = await getDocs();
  return docs
    .filter(doc => !doc.data.draft)
    .sort(
      (a, b) =>
        createdAt(b) - createdAt(a) || a.data.title.localeCompare(b.data.title)
    );
}

/**
 * Old addresses the site must keep answering, from `redirects.json`: the
 * Jekyll `redirect_from` frontmatter, the retired category archive and the
 * old paginated home pages (the migration's own list), plus the addresses
 * Google's coverage report kept flagging as 404: the photos app's albums at
 * their old root-level spellings and the home pagination past the last
 * listing page. Each becomes a meta-refresh stub page, which is what GitHub
 * Pages served before. The /feed.xml and /sitemap.xml stubs live in
 * `public/` instead, as literal files answering those exact addresses.
 */
export function redirectPaths(): Array<{ from: string; to: string }> {
  return Object.entries(redirects as Record<string, string>)
    .map(([from, to]) => ({ from: from.replace(/^\/+/, ""), to }))
    .sort((a, b) => a.from.localeCompare(b.from));
}

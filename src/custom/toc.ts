import type { MarkdownHeading } from "astro";
import { buildTocTree, hasToc, type TocItem } from "@/utils/buildTocTree";

// The theme's TOC lists h2 and h3 only (src/utils/buildTocTree.ts). A Jekyll
// body may outline its sections with h1: the page title is rendered outside the
// article, so those h1s are section headings. Every depth is therefore shifted
// by one and the limit raised: a body without h1 keeps exactly its h2..h3
// outline, while an h1 becomes the top level and a following h2 still nests
// under it. Both TOC renderings (side panel and floating popover) use this, so
// they never disagree.

const MAX_DEPTH = 4;

function outline(headings: MarkdownHeading[]): MarkdownHeading[] {
  return headings.map(heading => ({ ...heading, depth: heading.depth + 1 }));
}

/** The nested TOC entries of a document, h1 included. */
export function tocItems(headings: MarkdownHeading[]): TocItem[] {
  return buildTocTree(outline(headings), MAX_DEPTH);
}

/** Whether the document has enough headings to show a TOC at all. */
export function tocHasEntries(headings: MarkdownHeading[]): boolean {
  return hasToc(outline(headings), MAX_DEPTH);
}

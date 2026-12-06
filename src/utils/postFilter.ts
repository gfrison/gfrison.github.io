import type { CollectionEntry } from "astro:content";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import config from "@/config";
import type { Posting } from "@/custom/docs";
import { resolveTimezone } from "./resolveTimezone";

dayjs.extend(utc);
dayjs.extend(timezone);

/**
 * Determines whether a post is eligible to be listed/rendered.
 *
 * - Excludes page documents, which have no `pubDatetime`
 * - Excludes drafts always
 * - In production, excludes posts whose `pubDatetime` falls on a later calendar
 *   day than the build date, both read in the site (or per-post) timezone
 * - In dev, always shows non-draft posts to make authoring easier
 *
 * Publishing is day-granular by design: a post becomes visible on its
 * `pubDatetime` day, not at a time of day. `Datetime.astro` uses the same
 * timezone, so the byline shows that day unless a later `modDatetime` is set.
 *
 * The result is a type predicate: what survives is a `Posting`, whose
 * `pubDatetime` is a `Date`, which is what every listing sorts and prints.
 */
export function postFilter(
  post: CollectionEntry<"posts">
): post is Posting {
  const { data } = post;

  // MIGRATION (T8): the collection also holds page documents (cv, contact, the
  // /patents and /projects hubs and their children). They have no publication
  // date, so `dayjs(undefined)` would read as "now" and they would leak into
  // listings, tag pages, feeds and pagination. Only dated documents are posts.
  if (!data.pubDatetime) return false;
  if (data.draft) return false;
  if (import.meta.env.DEV) return true;

  const tz = resolveTimezone(data.timezone ?? config.site.timezone);
  const publishDay = dayjs(data.pubDatetime).tz(tz).startOf("day");
  const buildDay = dayjs().tz(tz).startOf("day");

  return !publishDay.isAfter(buildDay);
}

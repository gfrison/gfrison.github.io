import type { CollectionEntry } from "astro:content";

type GroupKey = string | number | symbol;
type GroupFunction<T> = (item: T, index?: number) => GroupKey;

// MIGRATION (T8): the element type is now the caller's. The archive page feeds
// this only dated documents and needs the groups to keep saying so, because
// `pubDatetime` is optional in the collection (page documents have none).
export function getPostsByGroupCondition<T extends CollectionEntry<"posts">>(
  posts: T[],
  groupFunction: GroupFunction<T>
) {
  const result: Record<GroupKey, T[]> = {};

  for (let i = 0; i < posts.length; i++) {
    const item = posts[i];
    const groupKey = groupFunction(item, i);

    if (!result[groupKey]) {
      result[groupKey] = [];
    }

    result[groupKey].push(item);
  }

  return result;
}

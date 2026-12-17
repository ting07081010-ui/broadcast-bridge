import { createHash } from "node:crypto";
import edits from "../../content/blog/reader-edits.json" with { type: "json" };
import { postPath } from "./posts.ts";
import type { Post } from "./types.ts";

type Edit = { sha256: string; ranges: number[][]; notice?: string };
type Copy = { post: Post; notice?: string };
const byPath: Record<string, Edit> = edits;

// This is a display projection. Publication and indexability always use the source post.
export function readingCopy(post: Post, editsByPath: Record<string, Edit> = byPath): Copy {
  const edit = editsByPath[postPath(post)];
  if (post.source !== "notion" || !edit) return { post };
  const digest = createHash("sha256").update(JSON.stringify(post.blocks)).digest("hex");
  if (digest !== edit.sha256) return { post };

  const blocks = [];
  let previous = 0;
  for (const [start, end] of edit.ranges) {
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < previous ||
      end <= start ||
      end > post.blocks.length
    )
      return { post };
    blocks.push(...post.blocks.slice(start, end));
    previous = end;
  }
  return blocks.length ? { post: { ...post, blocks }, notice: edit.notice } : { post };
}

/// <reference types="node" />
import { detectInternalContamination } from "../src/lib/blog/contamination.ts";
import { readFileSync, existsSync } from "node:fs";
import { isPublic, postPath, validatePost } from "../src/lib/blog/posts.ts";
import type { BlogSnapshot } from "../src/lib/blog/types.ts";

const now = new Date();
const load = (path: string): BlogSnapshot => JSON.parse(readFileSync(path, "utf8"));
function audit(snapshot: BlogSnapshot) {
  const posts = snapshot.posts;
  const published = posts.filter((p) => isPublic(p, now));
  const missing = new Set<string>();
  const paths = new Set<string>();
  const collisions: string[] = [];
  for (const p of published) {
    const path = postPath(p);
    if (paths.has(path)) collisions.push(path);
    paths.add(path);
    for (const b of p.blocks)
      if (b.type === "image" && b.src.startsWith("/blog/media/") && !existsSync("public" + b.src))
        missing.add(b.src);
  }
  const invalid = posts.filter((p) => validatePost(p).length).map((p) => p.id);
  const ageHours = snapshot.syncedAt
    ? Math.floor((now.getTime() - Date.parse(snapshot.syncedAt)) / 3600000)
    : null;
  console.log({
    syncedAt: snapshot.syncedAt,
    ageHours,
    checkFreshness: ageHours === null || ageHours > 48,
    total: posts.length,
    review: published.filter((p) => detectInternalContamination(p).contaminated).length,
    public: published.length,
    latest: published
      .map((p) => p.date)
      .sort()
      .at(-1),
    invalid,
    collisions,
    missingMedia: [...missing],
  });
  if (invalid.length || collisions.length || missing.size) process.exitCode = 1;
  return new Map(published.map((p) => [p.id, p]));
}
const baseline = audit(load("src/content/blog/snapshot.json"));
if (process.argv[2]) {
  const candidate = audit(load(process.argv[2]));
  console.log({
    added: [...candidate.values()]
      .filter((p) => !baseline.has(p.id))
      .map((p) => [p.date, p.topic, postPath(p)]),
    removed: [...baseline.keys()].filter((id) => !candidate.has(id)),
    changed: [...candidate.values()]
      .filter((p) => baseline.has(p.id) && JSON.stringify(p) !== JSON.stringify(baseline.get(p.id)))
      .map((p) => p.id),
  });
}

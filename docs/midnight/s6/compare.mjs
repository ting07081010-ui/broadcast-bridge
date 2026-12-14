import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { sameSnapshotPosts } from "../../../scripts/sync-dedup.ts";

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 128 * 1024 * 1024 }).trim();
function load(sha) {
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error("Expected a full Git commit SHA");
  const snapshot = JSON.parse(git("show", sha + ":src/content/blog/snapshot.json"));
  const byId = new Map(snapshot.posts.map((p) => [p.id, JSON.stringify(p)]));
  if (byId.size !== snapshot.posts.length) throw new Error("Duplicate post ID in " + sha);
  const media = new Map(
    git("ls-tree", "-r", sha, "--", "public/blog/media")
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [object, path] = line.split("\t");
        return [path, object];
      }),
  );
  return { snapshot, byId, media };
}
function compare(old, current) {
  let removed = 0,
    changed = 0;
  for (const [key, value] of old) {
    if (!current.has(key)) removed++;
    else if (current.get(key) !== value) changed++;
  }
  return [current.size - old.size + removed, removed, changed];
}
// Input is a frozen list of open PR heads. The first row is the comparison target.
const rows = readFileSync(new URL("./heads.tsv", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((line) => line.split("\t"));
const target = load(rows[0][1]);
const seen = new Map();
console.log("PR\tposts\tadded\tremoved\tchanged\tmediaAdded\tmediaRemoved\tmediaChanged\tsameAs");
for (const [pr, sha] of rows) {
  const current = load(sha);
  const mediaTree = git("rev-parse", sha + ":public/blog/media");
  const candidates = seen.get(mediaTree) ?? [];
  const duplicate = candidates.find((row) =>
    sameSnapshotPosts(load(row.sha).snapshot, current.snapshot),
  );
  if (!duplicate) seen.set(mediaTree, [...candidates, { pr, sha }]);
  console.log(
    [
      pr,
      current.byId.size,
      ...compare(current.byId, target.byId),
      ...compare(current.media, target.media),
      duplicate?.pr ?? "-",
    ].join("\t"),
  );
}

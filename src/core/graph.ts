import { names, reachable } from "./repository";
import type { Repo } from "./repository";
import type { Commit } from "./objects";
export type Node = { commit: Commit; col: number; lane: number; labels: string[] };
export function graph(r: Repo) {
  const commits = reachable(r).reverse();
  const lanes = new Map<string, number>();
  let total = 0;
  // Lay each first-parent chain on its own row. Prioritize the current checkout.
  for (const start of [r.head, ...[...commits].reverse().map((c) => c.oid)]) {
    let id = start;
    if (!id || lanes.has(id)) continue;
    while (id && !lanes.has(id)) {
      lanes.set(id, total);
      id = r.commits.get(id)!.parents[0];
    }
    total++;
  }
  const nodes = commits.map((commit, col) => ({
    commit,
    col,
    lane: lanes.get(commit.oid)!,
    labels: names(r, commit.oid),
  }));
  const index = new Map(nodes.map((n) => [n.commit.oid, n]));
  const edges = nodes.flatMap((node) =>
    node.commit.parents.map((oid) => ({ from: index.get(oid)!, to: node })),
  );
  return { nodes, edges, total };
}

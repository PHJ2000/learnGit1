// Git-compatible object identifiers for interchange, not a trust or signing mechanism.
import { sha1 } from "@noble/hashes/legacy.js";
import { bytesToHex, concatBytes, hexToBytes } from "@noble/hashes/utils.js";
import { zlibSync } from "fflate";
import { utf8, sortBytes, need } from "./files";
import type { Files } from "./files";

export type Author = "learner" | "peer";
export type Commit = {
  oid: string;
  tree: string;
  files: Files;
  parents: string[];
  message: string;
  by: Author;
  at: number;
};
type ObjectKind = "commit" | "tree" | "blob";
type Sink = (oid: string, type: ObjectKind, payload: Uint8Array) => void;
const identity: Record<Author, string> = {
  learner: "Galpi Student <student@example.invalid>",
  peer: "Galpi Partner <partner@example.invalid>",
};
const numbers: Record<ObjectKind, number> = { commit: 1, tree: 2, blob: 3 };
function object(type: ObjectKind, bytes: Uint8Array, put?: Sink) {
  const prefix = utf8(type + " " + bytes.length + "\0");
  const id = bytesToHex(sha1(concatBytes(prefix, bytes)));
  put?.(id, type, bytes);
  return id;
}
export const blob = (s: string, put?: Sink) => object("blob", utf8(s), put);
type Entry = { name: string; item: string; dir: boolean };
export function treeId(files: Files, put?: Sink) {
  function visit(rows: [string, string][]): string {
    const dirs = new Map<string, [string, string][]>();
    const entries: Entry[] = [];
    for (const [path, body] of rows) {
      const cut = path.indexOf("/");
      if (cut < 0) entries.push({ name: path, item: blob(body, put), dir: false });
      else {
        const key = path.slice(0, cut);
        const group = dirs.get(key) ?? [];
        group.push([path.slice(cut + 1), body]);
        dirs.set(key, group);
      }
    }
    for (const [name, nested] of dirs) entries.push({ name, dir: true, item: visit(nested) });
    const sortKey = (e: Entry) => e.name + (e.dir ? "/" : "");
    entries.sort((a, b) => sortBytes(sortKey(a), sortKey(b)));
    const packed = entries.flatMap(({ name, item, dir }) => [
      utf8((dir ? "40000 " : "100644 ") + name + "\0"),
      hexToBytes(item),
    ]);
    return object("tree", concatBytes(...packed), put);
  }
  return visit([...files]);
}
export function createCommit(
  files: Files,
  parents: string[],
  message: string,
  by: Author,
  at: number,
  put?: Sink,
): Commit {
  const tree = treeId(files, put);
  const stamp = identity[by] + " " + at + " +0000";
  const data = [
    "tree " + tree,
    ...parents.map((id) => "parent " + id),
    "author " + stamp,
    "committer " + stamp,
    "",
    message,
    "",
  ].join("\n");
  const oid = object("commit", utf8(data), put);
  return { oid, tree, files, parents, message, by, at };
}
// A packed entry stores four low size bits along with the object type, then
// seven more size bits per continuation byte. No deltas or prerequisites.
function packEntry(type: ObjectKind, payload: Uint8Array) {
  let n = payload.length;
  const parts = [(numbers[type] << 4) | (n & 15)];
  n = Math.floor(n / 16);
  while (n) {
    parts[parts.length - 1] |= 0x80;
    parts.push(n & 127);
    n = Math.floor(n / 128);
  }
  return concatBytes(Uint8Array.from(parts), zlibSync(payload, { level: 6 }));
}
export function bundleBytes(commits: Commit[], refs: Map<string, string>) {
  const byId = new Map<string, Uint8Array>();
  const emit: Sink = (oid, kind, data) => {
    if (!byId.has(oid)) byId.set(oid, packEntry(kind, data));
  };
  for (const c of commits) {
    const stored = createCommit(c.files, c.parents, c.message, c.by, c.at, emit);
    need(stored.oid === c.oid, "커밋을 확인하지 못했습니다.");
  }
  const header = new Uint8Array(12);
  header.set(utf8("PACK"));
  const d = new DataView(header.buffer);
  d.setUint32(4, 2, false);
  d.setUint32(8, byId.size, false);
  const pack = concatBytes(header, ...byId.values());
  const lines = ["# v2 git bundle", ...[...refs].map(([k, v]) => v + " " + k), "", ""];
  return concatBytes(utf8(lines.join("\n")), pack, sha1(pack));
}

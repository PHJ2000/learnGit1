import type { Files, Refs } from "./files";
import {
  need,
  compare,
  checkFiles,
  pathOf,
  content,
  apply,
  same,
  paths,
  code,
  limits,
  message,
  assertRefFree,
  refName,
} from "./files";
import { createCommit, bundleBytes } from "./objects";
import type { Commit, Author } from "./objects";
import { ignored } from "./ignore";

export type Clash = {
  ours: string | undefined;
  theirs: string | undefined;
  base: string | undefined;
  mark: "UU" | "AA" | "DU" | "UD";
};
export type Merge = { name: string; other: string; conflicts: ReadonlyMap<string, Clash>; prior: Files };
export type Repo = {
  initialized: boolean;
  branch: string | null;
  head: string;
  branches: Refs;
  tags: Refs;
  index: Files;
  work: Files;
  commits: ReadonlyMap<string, Commit>;
  merging: Merge | null;
  remote: boolean;
  peer: Refs;
  tracking: Refs;
  upstream: Refs;
};
export function newRepo(initialized = true, remote = false): Repo {
  return {
    initialized,
    branch: "main",
    head: "",
    branches: new Map(),
    tags: new Map(),
    index: new Map(),
    work: new Map(),
    commits: new Map(),
    merging: null,
    remote,
    peer: new Map(),
    tracking: new Map(),
    upstream: new Map(),
  };
}
const initial: Files = new Map();
export const tip = (r: Repo, id = r.head) => r.commits.get(id);
export const snapshot = (r: Repo, id = r.head): Files => tip(r, id)?.files ?? initial;
export const ready = (r: Repo) => !!r.merging || !same(snapshot(r), r.index);
export const short = (id: string) => id.slice(0, 7);
export const ref = (r: Repo) => r.branch ?? short(r.head);
export const unmerged = (r: Repo) => r.merging?.conflicts.size ?? 0;
export function change(r: Repo, name: string, value: string | null) {
  const path = pathOf(name);
  if (value === null) need(r.work.has(path), "삭제할 파일이 없습니다.");
  const work = new Map(r.work);
  apply(work, path, value === null ? undefined : content(value));
  checkFiles(work);
  r.work = work;
}
export function addCommit(r: Repo, files: Files, parents: string[], subject: string, by: Author = "learner") {
  need(
    r.commits.size < limits.commits,
    "커밋 100개를 채웠습니다. 번들이나 백업을 저장한 뒤 새로 시작하세요.",
  );
  checkFiles(files);
  // A deterministic clock and fictional author keep practices reproducible.
  const at = 1735689600 + r.commits.size * 60;
  const item = createCommit(files, parents, message(subject), by, at);
  r.commits = new Map(r.commits).set(item.oid, item);
  return item.oid;
}
export function advance(r: Repo, id: string) {
  need(r.commits.has(id), "커밋을 찾지 못했습니다.");
  r.head = id;
  if (r.branch) r.branches = new Map(r.branches).set(r.branch, id);
}
export function commit(r: Repo, text: string, amend = false) {
  need(!unmerged(r), "정리가 끝나지 않은 충돌이 있습니다.", "수정한 파일을 git add로 등록하세요.");
  if (amend) need(!r.merging && r.head, "진행 중인 병합을 마치고 커밋이 있는 곳에서 수정하세요.");
  need(ready(r) || amend, "커밋할 변경이 없습니다.", "먼저 파일을 바꾸고 git add 파일로 등록하세요.");
  const parents = amend ? tip(r)!.parents : r.merging ? [r.head, r.merging.other] : r.head ? [r.head] : [];
  advance(r, addCommit(r, r.index, parents, text));
  r.merging = null;
}
export function ancestry(r: Repo, ...ids: string[]) {
  const seen = new Set<string>(),
    stack = ids.filter(Boolean);
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    const c = tip(r, id);
    need(c, "연결된 커밋을 찾지 못했습니다.");
    seen.add(id);
    stack.push(...c.parents);
  }
  return seen;
}
export const ancestor = (r: Repo, base: string, end: string) => !base || ancestry(r, end).has(base);
export function divergence(r: Repo, local: string, other: string) {
  const left = ancestry(r, local),
    right = ancestry(r, other);
  return {
    ahead: [...left].filter((n) => !right.has(n)).length,
    behind: [...right].filter((n) => !left.has(n)).length,
  };
}
export function bases(r: Repo, a: string, b: string) {
  const left = ancestry(r, a),
    right = ancestry(r, b);
  const common = [...left].filter((item) => right.has(item));
  return common.filter((k) => !common.some((m) => k !== m && ancestor(r, k, m)));
}
export function localIds(r: Repo) {
  return [r.head, ...r.branches.values(), ...r.tags.values(), ...r.tracking.values()].filter(Boolean);
}
export function reachable(r: Repo, ids = localIds(r)) {
  const active = ancestry(r, ...ids);
  return [...r.commits.values()].reverse().filter((c) => active.has(c.oid));
}
export function names(r: Repo, id: string) {
  return [
    ...(id === r.head ? ["HEAD"] : []),
    ...[...r.branches].filter(([, oid]) => id === oid).map(([k]) => k),
    ...[...r.tags].filter(([, oid]) => id === oid).map(([k]) => "tag: " + k),
    ...[...r.tracking].filter(([, oid]) => id === oid).map(([k]) => "origin/" + k),
  ];
}
export function resolve(r: Repo, token = "HEAD") {
  const part = token.match(/^([^~^]+)((?:[~^][0-9]{0,3})*)$/);
  need(part && part[2].length <= 40, "커밋 이름이나 참조의 형식을 확인하세요.", "예시 HEAD~1, main, HEAD^2");
  const key = part[1];
  let id =
    key === "HEAD"
      ? r.head
      : key.startsWith("origin/")
        ? r.tracking.get(key.slice(7))
        : (r.branches.get(key) ?? r.tags.get(key));
  if (!id && /^[a-f0-9]{4,40}$/.test(key)) {
    const visible = ancestry(r, ...localIds(r));
    const matches = [...visible].filter((c) => c.startsWith(key));
    need(matches.length < 2, "같은 글자로 시작하는 커밋이 있습니다. ID를 더 길게 쓰세요.");
    id = matches[0];
  }
  need(
    id && r.commits.has(id),
    "해당 커밋이나 브랜치를 찾지 못했습니다.",
    "git branch -a 또는 git log --oneline --all 로 이름을 확인하세요.",
  );
  let current: string = id;
  for (const step of part[2].match(/[~^]\d*/g) ?? []) {
    const n = step.length === 1 ? 1 : Number(step.slice(1));
    if (n === 0) continue;
    for (let i = 0; i < (step[0] === "~" ? n : 1); i++) {
      const earlier = tip(r, current)?.parents[step[0] === "^" ? n - 1 : 0];
      need(earlier, "해당 순서의 부모 커밋이 없습니다.");
      current = earlier;
    }
  }
  return current;
}
export type FileState = {
  path: string;
  x: string;
  y: string;
  mark: string;
  clash?: Clash;
  staged: boolean;
  pending: boolean;
  hidden: boolean;
  plain: boolean;
};
export function fileState(r: Repo, path: string): FileState {
  const before = snapshot(r).get(path),
    stage = r.index.get(path),
    work = r.work.get(path);
  const clash = r.merging?.conflicts.get(path);
  const outside = stage === undefined && work !== undefined;
  const hidden = !clash && outside && ignored(r.work, path);
  const x = code(before, stage);
  const y = outside ? (hidden ? "!" : "?") : code(stage, work);
  const mark = clash?.mark ?? (outside && x === " " ? y + y : x + (outside ? " " : y));
  return {
    path,
    x,
    y,
    mark,
    clash,
    staged: !clash && x !== " ",
    pending: !!clash || (!hidden && y !== " "),
    hidden,
    plain: !clash && mark === "  ",
  };
}
export function states(r: Repo) {
  const todo = new Map([...(r.merging?.conflicts.keys() ?? [])].map((n) => [n, ""]));
  return paths(snapshot(r), r.index, r.work, todo).map((k) => fileState(r, k));
}
export const changes = (r: Repo) => states(r).filter((s) => !s.plain && (!s.hidden || s.staged));
export function statusLines(r: Repo, showIgnored = false) {
  const items = states(r).filter((s) => !s.plain && (!s.hidden || showIgnored || s.staged));
  return items.flatMap((s) => {
    const row = [s.mark + " " + s.path];
    if (s.x === "D" && !s.clash && (s.y === "?" || (s.y === "!" && showIgnored)))
      row.push(s.y.repeat(2) + " " + s.path);
    return row;
  });
}
export function requireBase(r: Repo) {
  need(!r.merging, "먼저 진행 중인 병합을 마치거나 취소하세요.", "git status 또는 git merge --abort");
  need(
    !ready(r) && states(r).every((s) => s.plain || s.y === "?" || s.hidden),
    "이 연습에서는 추적 중인 파일의 변경을 먼저 정리합니다.",
    "git status 로 확인하고 필요한 변경을 커밋하세요.",
  );
}
export function carryFiles(r: Repo, files: Files) {
  const work = new Map(files);
  for (const [name, data] of r.work) {
    if (r.index.has(name)) continue;
    need(!work.has(name), "추적하지 않는 파일과 이름이 겹칩니다. 별도 파일로 저장한 뒤 다시 시도하세요.");
    work.set(name, data);
  }
  checkFiles(work);
  return work;
}
export function moveTo(r: Repo, id: string, branch: string | null) {
  const tree = snapshot(r, id);
  const sameTree = same(tree, snapshot(r));
  need(!r.merging, "진행 중인 병합을 먼저 마치세요.");
  if (!sameTree) {
    requireBase(r);
    r.work = carryFiles(r, tree);
    r.index = tree;
  }
  r.branch = branch;
  advance(r, id);
}
export function createRef(r: Repo, name: string, id: string, kind: "branch" | "tag") {
  const key = refName(name);
  const existing = kind === "branch" ? r.branches : r.tags;
  need(!r.tags.has(key) && !r.branches.has(key), "이미 같은 이름의 브랜치나 태그가 있습니다.");
  assertRefFree(existing, key);
  const next = new Map(existing).set(key, id);
  if (kind === "branch") r.branches = next;
  else r.tags = next;
}
export function exportRefs(r: Repo) {
  const refs = new Map<string, string>();
  if (r.head) refs.set("HEAD", r.head);
  for (const [key, id] of [...r.branches].sort(([a], [b]) => compare(a, b)))
    refs.set("refs/heads/" + key, id);
  for (const [key, id] of [...r.tags].sort(([a], [b]) => compare(a, b))) refs.set("refs/tags/" + key, id);
  return refs;
}
export function bundle(r: Repo) {
  need(
    r.head && r.branch,
    "먼저 브랜치에서 커밋을 만드세요.",
    "분리된 HEAD에서는 git switch -c 보관할이름 으로 브랜치를 만드세요.",
  );
  const refs = exportRefs(r);
  return bundleBytes(reachable(r, [...refs.values()]), refs);
}

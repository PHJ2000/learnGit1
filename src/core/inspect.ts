import { blob } from "./objects";
import { need, paths } from "./files";
import { names, reachable, short, statusLines, ref, unmerged, resolve, snapshot, tip } from "./repository";
import type { Repo } from "./repository";
import { argumentsOf, count } from "./parser";
import { diffText } from "./diff";
import { selectPaths } from "./local";
import { upstreamInfo } from "./remote";
export function describeHead(r: Repo) {
  if (!r.initialized) return "저장소를 만들기 전";
  return r.branch
    ? r.head
      ? "브랜치 " + r.branch
      : r.branch + " · 첫 커밋 전"
    : "분리된 HEAD · " + short(r.head);
}
export function statusReport(r: Repo, args: string[]) {
  const { names, has } = argumentsOf(args, [
    "-s",
    "--short",
    "-b",
    "--branch",
    "-sb",
    "-bs",
    "--ignored",
    "--porcelain",
  ]);
  count(names, 0, 0, "git status --short");
  const rows = statusLines(r, has("--ignored"));
  const upstream = upstreamInfo(r);
  const line = upstream
    ? " · " + upstream.name + "보다 앞 " + upstream.ahead + " / 뒤 " + upstream.behind
    : "";
  if (has("-sb", "-bs", "-b", "--branch")) return ["## " + ref(r) + line, ...rows].join("\n");
  if (has("-s", "--short", "--porcelain")) return rows.join("\n");
  const result = [describeHead(r) + line];
  if (r.merging)
    result.push(
      unmerged(r)
        ? "병합 중 · 충돌 " + unmerged(r) + "개를 정리하세요."
        : "충돌 정리 완료 · 병합 커밋을 남기세요.",
    );
  if (rows.length) result.push(...rows, "첫 칸은 등록된 변경, 둘째 칸은 작업 변경입니다.");
  else result.push("기록하지 않은 변경이 없습니다.");
  return result.join("\n");
}
export function logReport(r: Repo, args: string[]) {
  const {
    names: labels,
    has,
    options,
  } = argumentsOf(args, ["--oneline", "--graph", "--all", "--decorate"], ["-n", "--max-count"]);
  count(labels, 0, 1, "git log --oneline --all");
  const list = reachable(r, has("--all") ? undefined : [resolve(r, labels[0])]);
  const n = Number(options.get("-n") ?? options.get("--max-count") ?? list.length);
  need(Number.isSafeInteger(n) && n > 0 && n <= 100, "표시할 커밋 수를 1~100 사이로 정하세요.");
  return list
    .slice(0, n)
    .map((c) => {
      const tags = names(r, c.oid);
      const prefix = has("--graph") ? (c.parents.length > 1 ? "◆ " : "● ") : "";
      const label = tags.length ? " (" + tags.join(", ") + ")" : "";
      return (
        prefix +
        short(c.oid) +
        label +
        " " +
        c.message +
        (has("--oneline") ? "" : "\n  부모 " + (c.parents.map(short).join(", ") || "없음"))
      );
    })
    .join("\n");
}
export function difference(r: Repo, args: string[]) {
  const { names, has } = argumentsOf(args, ["--cached", "--staged", "--name-only"]);
  const staged = has("--cached", "--staged");
  let left = staged ? snapshot(r) : r.index;
  let right = staged ? r.index : new Map([...r.work].filter(([path]) => r.index.has(path)));
  let all = staged ? paths(left, right) : paths(r.index);
  if (names[0] === "HEAD") {
    names.shift();
    left = snapshot(r, resolve(r));
    all = paths(left, r.index);
  }
  const unmerged = r.merging?.conflicts;
  if (unmerged?.size)
    all = paths(new Map(all.map((n) => [n, ""])), new Map([...unmerged.keys()].map((n) => [n, ""])));
  const targets = names.length ? selectPaths(all, names) : all;
  if (has("--name-only"))
    return targets.filter((name) => unmerged?.has(name) || left.get(name) !== right.get(name)).join("\n");
  if (!unmerged?.size) return diffText(left, right, targets);
  return targets
    .map((name) =>
      unmerged.has(name)
        ? "충돌 해결 전 · " + name + " · 파일 편집에서 양쪽 내용을 비교하세요."
        : diffText(left, right, [name]),
    )
    .filter(Boolean)
    .join("\n");
}
function stages(r: Repo, path: string) {
  const conflict = r.merging?.conflicts.get(path);
  return [r.index.get(path), conflict?.base, conflict?.ours, conflict?.theirs];
}
export function listFiles(r: Repo, args: string[]) {
  const { names, has } = argumentsOf(args, ["-u", "--unmerged", "--stage", "-s"]);
  const only = has("-u", "--unmerged"),
    long = only || has("-s", "--stage");
  const conflicts = new Map([...(r.merging?.conflicts.keys() ?? [])].map((n) => [n, ""]));
  const all = paths(r.index, conflicts);
  const targets = names.length ? selectPaths(all, names) : all;
  return targets
    .flatMap((path) =>
      stages(r, path).flatMap((body, i) => {
        if (body === undefined || (only && i === 0)) return [];
        return [long ? "100644 " + blob(body) + " " + i + "\t" + path : path];
      }),
    )
    .join("\n");
}
export function show(r: Repo, args: string[]) {
  count(args, 0, 1, "git show HEAD 또는 git show main:hello.py");
  const spec = args[0]?.match(/^:([0-3]):([^:]+)$/);
  if (spec) {
    const data = stages(r, spec[2])[Number(spec[1])];
    need(
      data !== undefined,
      "해당 경로에 이 스테이지 버전이 없습니다.",
      "git ls-files -s 로 연결된 버전을 확인하세요.",
    );
    return data;
  }
  const [label, path, ...more] = (args[0] ?? "HEAD").split(":");
  need(!more.length, "파일 한 개를 지정하세요.");
  const rev = label ? tip(r, resolve(r, label)) : null;
  if (path !== undefined) {
    const text = (rev ? rev.files : r.index).get(path);
    need(text !== undefined, "선택한 시점에 해당 파일이 없습니다.");
    return text;
  }
  need(rev, "커밋을 확인하세요.");
  const before = rev.parents.length ? snapshot(r, rev.parents[0]) : new Map<string, string>();
  return [short(rev.oid) + " " + rev.message, diffText(before, rev.files)].join("\n");
}

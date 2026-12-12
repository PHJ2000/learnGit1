import { diffComm, diff3Merge } from "node-diff3";
import { paths, apply, need, checkFiles } from "./files";
import type { Files } from "./files";
import type { Repo, Clash } from "./repository";
import { requireBase, carryFiles, advance, bases, snapshot, resolve, commit, tip } from "./repository";
export const lines = (s: string) => s.match(/[^\n]*\n|[^\n]+$/g) ?? [];
export type Row = { side: "both" | "remove" | "insert"; left: number; right: number; value: string };
export function diffRows(before: string, after: string): Row[] {
  const rows: Row[] = [];
  let a = 0,
    b = 0;
  for (const group of diffComm(lines(before), lines(after))) {
    if (group.common) {
      for (const value of group.common) rows.push({ side: "both", left: ++a, right: ++b, value });
    } else {
      for (const value of group.buffer1) rows.push({ side: "remove", left: ++a, right: 0, value });
      for (const value of group.buffer2) rows.push({ side: "insert", left: 0, right: ++b, value });
    }
  }
  return rows;
}
export function diffText(a: Files, b: Files, files = paths(a, b)) {
  const out: string[] = [];
  for (const k of files) {
    const old = a.get(k),
      next = b.get(k);
    if (old === next) continue;
    out.push(
      "--- " + (old === undefined ? "/dev/null" : "a/" + k),
      "+++ " + (next === undefined ? "/dev/null" : "b/" + k),
    );
    for (const row of diffRows(old ?? "", next ?? "")) {
      const sign = row.side === "insert" ? "+" : row.side === "remove" ? "-" : " ";
      out.push(sign + row.value.replace(/\n$/, ""));
      if (!row.value.endsWith("\n")) out.push("\\ No newline at end of file");
    }
  }
  return out.join("\n");
}
const block = (items: string[]) =>
  items.length && items.at(-1)?.endsWith("\n") === false ? items.join("") + "\n" : items.join("");
export function reconcile(base: Files, ours: Files, theirs: Files, label: string) {
  const index = new Map<string, string>(),
    work = new Map<string, string>(),
    conflicts = new Map<string, Clash>();
  for (const path of paths(base, ours, theirs)) {
    const a = ours.get(path),
      b = theirs.get(path),
      o = base.get(path);
    let value: string | undefined;
    if (a === b || b === o) value = a;
    else if (a === o) value = b;
    else if (a === undefined || b === undefined) {
      value = a ?? b;
      conflicts.set(path, { ours: a, theirs: b, base: o, mark: a === undefined ? "DU" : "UD" });
    } else {
      const result: string[] = [];
      // Different, simultaneous file creations are always a conflict.
      if (o === undefined) {
        conflicts.set(path, { ours: a, theirs: b, base: o, mark: "AA" });
        result.push("<<<<<<< HEAD\n", block([a]), "=======\n", block([b]), ">>>>>>> " + label + "\n");
      } else
        for (const chunk of diff3Merge(lines(a), lines(o), lines(b))) {
          if (chunk.ok) result.push(chunk.ok.join(""));
          else {
            conflicts.set(path, { ours: a, theirs: b, base: o, mark: "UU" });
            result.push(
              "<<<<<<< HEAD\n",
              block(chunk.conflict.a),
              "=======\n",
              block(chunk.conflict.b),
              ">>>>>>> " + label + "\n",
            );
          }
        }
      value = result.join("");
    }
    if (!conflicts.has(path)) apply(index, path, value);
    apply(work, path, value);
  }
  checkFiles(work);
  return { index, work, conflicts };
}
export function integrate(r: Repo, label: string, mode: "auto" | "ff" | "merge" = "auto") {
  requireBase(r);
  const other = resolve(r, label);
  need(r.head, "먼저 첫 커밋을 만들어 주세요.");
  const common = bases(r, r.head, other);
  need(
    common.length === 1,
    common.length
      ? "공통 조상이 여럿인 교차 병합은 이 연습에서 지원하지 않습니다."
      : "공통 조상을 찾지 못했습니다.",
  );
  const base = common[0];
  if (base === other) return "현재 브랜치가 이미 이 커밋을 포함합니다.";
  if (base === r.head && mode !== "merge") {
    const files = snapshot(r, other);
    r.work = carryFiles(r, files);
    r.index = files;
    advance(r, other);
    return "Fast-forward · 기존 이력을 따라 브랜치 포인터가 이동했습니다.";
  }
  need(
    mode !== "ff",
    "두 이력이 갈라져 빨리 감을 수 없습니다.",
    "git log --all --oneline 으로 갈림길을 보고 git merge " + label + " 명령으로 합치세요.",
  );
  const merged = reconcile(snapshot(r, base), snapshot(r), snapshot(r, other), label);
  const prior = r.work;
  r.work = carryFiles(r, merged.work);
  r.index = merged.index;
  r.merging = { name: label, other, prior, conflicts: merged.conflicts };
  if (merged.conflicts.size)
    return (
      "병합을 멈췄습니다. " +
      [...merged.conflicts.keys()].join(", ") +
      " 에 충돌이 있습니다.\n남길 내용을 직접 편집하고 git add로 등록한 뒤 커밋하세요."
    );
  commit(r, "Merge " + label);
  return "수정 내용을 합쳤습니다. 부모가 두 개인 병합 커밋을 만들었습니다.";
}
export function abort(r: Repo) {
  need(r.merging, "진행 중인 병합이 없습니다.");
  const work = new Map(r.merging.prior);
  for (const [path, value] of r.work) {
    if (!r.index.has(path) && !r.merging.conflicts.has(path) && !work.has(path)) work.set(path, value);
  }
  checkFiles(work);
  r.index = snapshot(r);
  r.work = work;
  r.merging = null;
}
export function revert(r: Repo, label: string) {
  requireBase(r);
  need(r.head, "되돌릴 이력이 없습니다.");
  const id = resolve(r, label);
  const target = tip(r, id)!;
  need(target.parents.length <= 1, "여기서는 부모가 하나 이하인 커밋만 되돌릴 수 있습니다.");
  const before = target.parents.length ? snapshot(r, target.parents[0]) : new Map<string, string>();
  const result = reconcile(target.files, snapshot(r), before, "revert");
  need(
    !result.conflicts.size,
    "되돌리는 과정에 충돌이 예상됩니다.",
    "이 연습에서는 겹치지 않는 변경만 되돌립니다.",
  );
  r.work = carryFiles(r, result.work);
  r.index = result.index;
  commit(r, 'Revert "' + target.message.slice(0, 145).replace(/[\uD800-\uDBFF]$/, "") + '"');
}

import { ignored } from "./ignore";
import { apply, need, paths, pathOf, checkFiles } from "./files";
import type { Files } from "./files";
import type { Repo } from "./repository";
import { snapshot } from "./repository";

export function selectPaths(all: string[], tokens: string[]) {
  need(tokens.length, "대상 파일을 지정하세요.", "모두 고르려면 점(.)을 사용할 수 있습니다.");
  const list = new Set<string>();
  for (const token of tokens) {
    if (token === "." || token === "./") {
      for (const k of all) list.add(k);
      continue;
    }
    const name = pathOf(token.replace(/^\.\//, "").replace(/\/$/, ""));
    const matching = all.filter((s) => s === name || s.startsWith(name + "/"));
    need(matching.length, "경로를 찾을 수 없습니다. " + name, "git status 로 파일 이름을 확인하세요.");
    for (const path of matching) list.add(path);
  }
  return [...list];
}
function during(r: Repo) {
  return new Map([...(r.merging?.conflicts.keys() ?? [])].map((n) => [n, ""]));
}
function finish(r: Repo, path: string) {
  if (r.merging?.conflicts.has(path)) {
    const conflicts = new Map(r.merging.conflicts);
    conflicts.delete(path);
    r.merging = { ...r.merging, conflicts };
  }
}
export function stage(r: Repo, tokens: string[], update = false) {
  const available = paths(r.work, r.index, during(r));
  const names = selectPaths(available, tokens);
  const index = new Map(r.index);
  for (const name of names) {
    const value = r.work.get(name);
    const clash = r.merging?.conflicts.has(name);
    if (!index.has(name) && !clash) {
      if (update) continue;
      if (ignored(r.work, name)) {
        need(
          !tokens.some((t) => t.replace(/^\.\//, "") === name),
          "제외 규칙과 일치하는 파일입니다. " + name,
          ".gitignore를 확인하세요.",
        );
        continue;
      }
    }
    if (clash)
      need(
        !value || !/^(<<<<<<< |>>>>>>> |=======$)/m.test(value),
        "충돌 표시가 남아 있습니다.",
        "현재 쪽과 병합할 쪽을 비교하고 최종 내용만 저장하세요.",
      );
    finish(r, name);
    apply(index, name, value);
  }
  checkFiles(index);
  r.index = index;
  return names;
}
type Restore = { staged: boolean; worktree: boolean; side?: "ours" | "theirs"; source?: Files };
export function restore(r: Repo, tokens: string[], opts: Restore) {
  const { staged, worktree, side } = opts;
  need(!side || (!staged && !opts.source), "충돌할 때 --ours 또는 --theirs는 작업 파일에만 적용하세요.");
  if (staged && !opts.source) need(r.head, "첫 커밋 전에는 git rm --cached 파일로 등록을 해제하세요.");
  const source = opts.source ?? (staged ? snapshot(r) : r.index);
  const chosen = selectPaths(paths(source, r.index, during(r)), tokens);
  const index = new Map(r.index),
    work = new Map(r.work);
  for (const name of chosen) {
    const clash = r.merging?.conflicts.get(name);
    if (clash && !side && !staged && !opts.source)
      need(false, "병합할 내용이 남은 파일입니다.", "--ours 또는 --theirs로 가져오거나 직접 편집하세요.");
    if (side) need(clash && clash[side] !== undefined, "이 파일에 선택한 쪽의 충돌 내용이 없습니다.");
    const value = side ? clash?.[side] : source.get(name);
    if (staged) {
      finish(r, name);
      apply(index, name, value);
    }
    if (worktree) apply(work, name, value);
  }
  checkFiles(index);
  checkFiles(work);
  r.index = index;
  r.work = work;
}
export function rm(r: Repo, tokens: string[], cached: boolean, recursive = false) {
  const all = paths(r.index, during(r));
  const names = selectPaths(all, tokens);
  need(
    recursive || tokens.every((t) => all.includes(t.replace(/^\.\//, ""))),
    "폴더 전체를 삭제할 때는 -r 옵션이 필요합니다.",
    "먼저 git ls-files 로 대상 파일을 확인하세요.",
  );
  const index = new Map(r.index),
    work = new Map(r.work);
  for (const name of names) {
    const w = work.get(name),
      i = index.get(name),
      h = snapshot(r).get(name);
    const conflict = r.merging?.conflicts.has(name);
    need(
      conflict || (cached ? i === w || i === h : i === h && (w === undefined || w === i)),
      "아직 기록하지 않은 변경이 있습니다.",
      "변경을 확인한 뒤 먼저 커밋하거나 등록을 취소하세요.",
    );
    finish(r, name);
    index.delete(name);
    if (!cached) work.delete(name);
  }
  r.index = index;
  r.work = work;
}
export function rename(r: Repo, src: string, dst: string) {
  const a = pathOf(src),
    b = pathOf(dst);
  need(
    r.work.has(a) && r.index.has(a) && !r.work.has(b) && !r.index.has(b) && !r.merging?.conflicts.has(b),
    "추적하는 파일 하나와 사용하지 않는 새 이름을 입력하세요.",
  );
  const index = new Map(r.index),
    work = new Map(r.work),
    value = work.get(a)!;
  index.delete(a);
  work.delete(a);
  index.set(b, r.index.get(a)!);
  work.set(b, value);
  checkFiles(index);
  checkFiles(work);
  r.index = index;
  r.work = work;
}

import { need, compare, refName } from "./files";
import { parse, argumentsOf, count } from "./parser";
import type { Invocation } from "./parser";
import { commit, short, ref, tip, change, ancestor, resolve, moveTo, createRef } from "./repository";
import type { Repo } from "./repository";
import { stage, restore, rm, rename } from "./local";
import { abort, integrate, revert } from "./diff";
import { remote, push, pull, fetch, peerEdit, connectClone } from "./remote";
import { logReport, statusReport, difference, show, listFiles } from "./inspect";
export type Action =
  | { type: "git"; line: string }
  | { type: "edit"; path: string; value: string | null }
  | { type: "peer"; path: string; branch: string; value: string; subject: string };
export type Result = { repo: Repo; output: string; verb: string; changed: boolean };
export const issue = (line: string): Action => ({ type: "git", line });
export const edit = (path: string, value: string | null): Action => ({ type: "edit", path, value });
export const label = (a: Action) =>
  a.type === "git"
    ? a.line
    : a.type === "peer"
      ? "동료 작업 · " + a.branch + " · " + a.path
      : (a.value === null ? "파일 삭제 · " : "파일 저장 · ") + a.path;

function listBranches(r: Repo, includeRemote: boolean, onlyRemote: boolean) {
  const list: string[] = [];
  if (!onlyRemote) {
    if (!r.branch) list.push("* (HEAD · " + short(r.head) + ")");
    for (const name of [...r.branches.keys()].sort(compare))
      list.push((r.branch === name ? "* " : "  ") + name);
  }
  if (includeRemote || onlyRemote) {
    for (const name of [...r.tracking.keys()].sort(compare))
      list.push("  " + (onlyRemote ? "" : "remotes/") + "origin/" + name);
  }
  return list.join("\n");
}
function branches(r: Repo, args: string[]) {
  const { names, has } = argumentsOf(args, ["-a", "--all", "-r", "--remotes", "-d", "--delete"]);
  const all = has("-a", "--all"),
    rr = has("-r", "--remotes"),
    drop = has("-d", "--delete");
  need(!(all && rr) && !(drop && (all || rr)), "브랜치 옵션을 한 가지만 골라 주세요.");
  if (drop) {
    count(names, 1, 1, "git branch -d 이름");
    const key = names[0],
      id = r.branches.get(key);
    need(id && key !== r.branch, "현재 브랜치 외에 존재하는 로컬 브랜치를 고르세요.");
    const base = r.upstream.get(key);
    const target = (base && r.tracking.get(base)) || r.head;
    need(ancestor(r, id, target), "합쳐지지 않은 커밋이 있습니다. 먼저 병합하세요.");
    const next = new Map(r.branches),
      up = new Map(r.upstream);
    next.delete(key);
    up.delete(key);
    r.branches = next;
    r.upstream = up;
    return key + " 브랜치를 삭제했습니다.";
  }
  if (!names.length || all || rr) {
    count(names, 0, 0, "git branch -a");
    return listBranches(r, all, rr);
  }
  count(names, 1, 2, "git branch 이름 [시작점]");
  const id = resolve(r, names[1]);
  createRef(r, names[0], id, "branch");
  return names[0] + " 브랜치를 만들었습니다. 현재 위치는 " + ref(r) + "입니다.";
}
function switchBranch(r: Repo, args: string[], checkout: boolean) {
  const { names, has } = argumentsOf(
    args,
    checkout ? ["-b", "--detach"] : ["-c", "--create", "--detach", "-d"],
  );
  const create = has("-c", "--create", "-b"),
    detach = has("--detach", "-d");
  need(!(create && detach), "새 브랜치 만들기와 HEAD 분리 중 하나를 고르세요.");
  count(names, 1, create ? 2 : 1, "git switch 이름 또는 git switch -c 새이름");
  const name = names[0];
  if (create) {
    if (!r.head && names.length === 1) {
      const key = refName(name);
      need(!r.branches.has(key) && !r.merging, "첫 커밋 전에는 새 이름을 골라 주세요.");
      r.branch = key;
      return key + "에서 첫 커밋을 준비합니다.";
    }
    const id = resolve(r, names[1]);
    createRef(r, name, id, "branch");
    moveTo(r, id, name);
  } else if (detach || (checkout && !r.branches.has(name))) {
    moveTo(r, resolve(r, name), null);
    return "분리된 HEAD · " + short(r.head) + "\n새 작업을 이어 가려면 git switch -c 이름 으로 보관하세요.";
  } else {
    const id = r.branches.get(name);
    need(id, "이 이름의 로컬 브랜치가 없습니다.", "새로 만들 때는 git switch -c " + name);
    moveTo(r, id, name);
  }
  return name + " 브랜치로 이동했습니다.";
}
function record(r: Repo, args: string[]) {
  const { names, has, options } = argumentsOf(
    args,
    ["--amend", "--no-edit", "--all", "-a"],
    ["-m", "--message", "-am", "-ma"],
  );
  count(names, 0, 0, 'git commit -m "한 줄 설명"');
  const descriptions = [...options].filter(([k]) => ["-am", "-ma", "-m", "--message"].includes(k));
  need(
    descriptions.length <= 1 && !(descriptions.length && has("--no-edit")),
    "커밋 설명을 하나만 지정하세요.",
  );
  const amend = has("--amend");
  const text =
    descriptions[0]?.[1] ??
    (has("--no-edit") && amend ? tip(r)?.message : r.merging ? "Merge " + r.merging.name : "");
  need(text, "이 연습에서는 커밋 설명이 필요합니다.", 'git commit -m "인사 문구 추가"');
  if (has("--all", "-a", "-am", "-ma")) stage(r, ["."], true);
  commit(r, text, amend);
  return "[" + ref(r) + " " + short(r.head) + "] " + tip(r)!.message;
}
function run(r: Repo, { command: cmd, args }: Invocation): string {
  if (cmd === "init") {
    const { names, options } = argumentsOf(args, [], ["-b", "--initial-branch"]);
    count(names, 0, 0, "git init -b main");
    need(
      [...options.values()].every((v) => v === "main"),
      "실습의 시작 브랜치는 main입니다.",
    );
    if (r.initialized) return "이미 초기화한 저장소입니다.";
    r.initialized = true;
    return "실습 폴더에 저장소를 만들었습니다. 첫 브랜치는 main입니다.";
  }
  if (cmd === "clone") {
    count(args, 1, 1, "git clone origin");
    remote(r, args[0]);
    connectClone(r);
    return "실습용 원격을 복제했습니다. main 브랜치에서 시작합니다.";
  }
  need(r.initialized, "이곳에는 아직 저장소가 없습니다.", r.remote ? "git clone origin" : "git init -b main");
  switch (cmd) {
    case "status":
      return statusReport(r, args);
    case "diff":
      return difference(r, args);
    case "log":
      return logReport(r, args);
    case "show":
      return show(r, args);
    case "rev-parse": {
      const { names, has } = argumentsOf(args, ["--short", "--abbrev-ref"]);
      count(names, 1, 1, "git rev-parse HEAD");
      if (has("--abbrev-ref")) {
        need(names[0] === "HEAD", "여기서는 HEAD의 현재 브랜치만 확인할 수 있습니다.");
        return r.branch || "HEAD";
      }
      const id = resolve(r, names[0]);
      return has("--short") ? short(id) : id;
    }
    case "ls-files":
      return listFiles(r, args);
    case "add": {
      const { names, has, options } = argumentsOf(args, ["-u", "-A", "--all", "--update"]);
      need(options.size <= 1, "등록 옵션을 하나만 사용하세요.");
      stage(r, names.length ? names : options.size ? ["."] : [], has("-u", "--update"));
      return "스테이지를 갱신했습니다. git diff --staged 로 확인하세요.";
    }
    case "restore": {
      const { names, has, options } = argumentsOf(
        args,
        ["-S", "--staged", "-W", "--worktree", "--ours", "--theirs"],
        ["--source", "-s"],
      );
      const source = options.get("--source") ?? options.get("-s");
      const staged = has("-S", "--staged");
      need(!(has("--ours") && has("--theirs")), "두 버전 중 하나를 선택하세요.");
      restore(r, names, {
        staged,
        worktree: !staged || has("-W", "--worktree"),
        source: source ? r.commits.get(resolve(r, source))!.files : undefined,
        side: has("--ours") ? "ours" : has("--theirs") ? "theirs" : undefined,
      });
      return staged && !has("-W", "--worktree")
        ? "스테이지만 복원했습니다. 파일 편집 내용은 남습니다."
        : "지정한 버전을 작업 파일에 반영했습니다.";
    }
    case "rm": {
      const { names, has } = argumentsOf(args, ["--cached", "-r"]);
      rm(r, names, has("--cached"), has("-r"));
      return has("--cached")
        ? "작업 파일을 남기고 스테이지에서 제거했습니다."
        : "작업 공간과 스테이지에서 제거했습니다.";
    }
    case "mv": {
      count(args, 2, 2, "git mv 이전이름 새이름");
      rename(r, args[0], args[1]);
      return "이름을 바꾸고 변경을 등록했습니다.";
    }
    case "commit":
      return record(r, args);
    case "branch":
      return branches(r, args);
    case "switch":
    case "checkout":
      return switchBranch(r, args, cmd === "checkout");
    case "tag": {
      const { names } = argumentsOf(args, []);
      if (!names.length) return [...r.tags.keys()].sort(compare).join("\n");
      count(names, 1, 2, "git tag 이름 [시작점]");
      createRef(r, names[0], resolve(r, names[1]), "tag");
      return names[0] + " 태그를 달았습니다.";
    }
    case "merge": {
      const { names, has, options } = argumentsOf(args, ["--no-ff", "--ff-only", "--abort"]);
      need(options.size <= 1, "병합 옵션은 하나만 고르세요.");
      if (has("--abort")) {
        count(names, 0, 0, "git merge --abort");
        abort(r);
        return "진행 중인 병합을 취소했습니다.";
      }
      count(names, 1, 1, "git merge 브랜치");
      return integrate(r, names[0], has("--no-ff") ? "merge" : has("--ff-only") ? "ff" : "auto");
    }
    case "revert": {
      const { names } = argumentsOf(args, ["--no-edit"]);
      count(names, 1, 1, "git revert HEAD");
      revert(r, names[0]);
      return short(r.head) + " · 변경을 상쇄하는 커밋을 추가했습니다.";
    }
    case "remote": {
      const { names, has } = argumentsOf(args, ["-v"]);
      count(names, 0, 0, "git remote -v");
      return r.remote
        ? has("-v")
          ? "origin  가상 동료 저장소 (fetch)\norigin  가상 동료 저장소 (push)"
          : "origin"
        : "";
    }
    case "fetch": {
      count(args, 0, 2, "git fetch origin");
      remote(r, args[0]);
      return fetch(r, args[1]);
    }
    case "push": {
      const { names, has } = argumentsOf(args, ["-u", "--set-upstream"]);
      count(names, 0, 2, "git push -u origin main");
      remote(r, names[0]);
      return push(r, names[1], has("-u", "--set-upstream"));
    }
    case "pull": {
      const { names, has } = argumentsOf(args, ["--ff-only", "--no-rebase"]);
      need(!(has("--ff-only") && has("--no-rebase")), "이 연습에서는 가져오기 방식을 하나만 선택하세요.");
      count(names, 0, 2, "git pull --ff-only origin main");
      remote(r, names[0]);
      return pull(r, names[1], !has("--no-rebase"));
    }
  }
  need(
    false,
    "이 연습에서 지원하지 않는 명령입니다.",
    "명령 목록에서 예제를 고르거나 git status 를 시도하세요.",
  );
}
export function execute(repo: Repo, a: Action): Result {
  const next = { ...repo };
  let output = "",
    verb: string = a.type;
  if (a.type === "git") {
    const parsed = parse(a.line);
    output = run(next, parsed);
    verb = parsed.command;
  } else if (a.type === "edit") {
    change(next, a.path, a.value);
    output =
      a.value === null
        ? "파일을 작업 공간에서 지웠습니다."
        : "작업 파일을 저장했습니다. 스테이지의 내용은 그대로입니다.";
  } else {
    output = peerEdit(next, a.branch, a.path, a.value, a.subject);
  }
  const changed = (Object.keys(repo) as (keyof Repo)[]).some((k) => repo[k] !== next[k]);
  return { repo: changed ? next : repo, output, verb, changed };
}

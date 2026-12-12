import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFiles, content, LessonError, limits, pathOf, refName, size } from "../src/core/files";
import { execute, edit, issue } from "../src/core/commands";
import type { Action } from "../src/core/commands";
import { parse } from "../src/core/parser";
import {
  newRepo,
  tip,
  snapshot,
  resolve,
  statusLines,
  bundle,
  reachable,
  bases,
  ancestor,
  divergence,
} from "../src/core/repository";
import type { Repo } from "../src/core/repository";
import { graph } from "../src/core/graph";
import { lesson, py, readme, original, extended } from "../src/core/course";
import { upstreamInfo } from "../src/core/remote";
import { diffRows, reconcile } from "../src/core/diff";
import { checkoutInfo } from "../src/core/export";
const start = (id = "play") => lesson(id).initial;
const run = (repo: Repo, ...rows: (string | Action)[]) =>
  rows.reduce<Repo>((r, x) => execute(r, typeof x === "string" ? issue("git " + x) : x).repo, repo);
const inspect = (r: Repo, s: string) => execute(r, issue("git " + s)).output;
const fail = (r: Repo, ...items: (string | Action)[]) => {
  for (const a of items) {
    const copy = structuredClone(r);
    assert.throws(() => run(r, a), LessonError, JSON.stringify(a));
    assert.deepEqual(r, copy);
  }
};
test("a line is a small token list, never a shell invocation", () => {
  assert.deepEqual(parse('git commit -m "새 코드 & 문서"'), {
    command: "commit",
    args: ["-m", "새 코드 & 문서"],
  });
  assert.deepEqual(parse("  git   add   --  README.md "), { command: "add", args: ["--", "README.md"] });
  fail(
    start(),
    "diff --unknown",
    "diff --staged --staged",
    "status -a",
    "status; ls",
    "status\n git add .",
    "status && true",
    "foo",
    "show bad:one:two",
    "add ../hello.py",
    'commit -m "bad',
    'commit -m ""',
    "add . && echo test",
    "branch -r -a",
    "merge --abort main",
    "status ".repeat(100),
  );
  assert.throws(() => parse("hello world"), LessonError);
});
test("filenames and branch names are portable with explicit UTF-8 budgets", () => {
  for (const k of [
    "",
    "/file",
    "./.git",
    "../a",
    "a//b",
    ".Git",
    "CON",
    "Git/PRn.txt",
    "x/aux",
    "LPT1",
    "a/../../b",
    "/",
    "\\a",
    "a\0b",
    "a\nb",
    "a/b/c/d/e",
    ".gitignore/file",
    "file.",
    "a\u202Eb",
    "a".repeat(49),
  ])
    assert.throws(() => pathOf(k), LessonError, k);
  assert.equal(pathOf("연습/파일.md".normalize("NFD")), "연습/파일.md");
  for (const k of [
    "HEAD",
    "ORIG_HEAD",
    "origin/remote",
    "feature/a.lock",
    "a..b",
    "abcdef00",
    "-a",
    "refs/heads/another",
    "branch !",
  ])
    assert.throws(() => refName(k), LessonError, k);
  for (const matrix of [
    ["A", "a"],
    ["docs/one", "docs"],
    ["one", "One/x"],
    ["A/1", "a/2"],
  ])
    assert.throws(() => checkFiles(new Map(matrix.map((name) => [name, "x"]))), LessonError);
  assert.equal(size(content("한".repeat(8192))), limits.fileBytes);
  assert.equal(content("줄\r\n끝\r"), "줄\n끝\n");
  for (const s of ["a\0b", "\u202e", "\uDC00", "x".repeat(24577), "\n".repeat(360)])
    assert.throws(() => content(s), LessonError);
  fail(start(), edit("a", "\u0001"), edit("Hello.py", "test"), edit("hello.py/src", "1"));
});
test("init, switch on unborn branch, unstage, re-stage and commit in an empty repository", () => {
  const before = run(newRepo(false), edit("README", ""));
  fail(before, "status", "remote", "add .", "clone origin");
  const r = run(before, "init -b main", "switch -c first", "add README");
  fail(r, "restore --staged README");
  const v = run(r, "rm --cached README");
  assert.equal(inspect(v, "status -s"), "?? README");
  const next = run(v, "add .", "commit -m first");
  assert.equal(next.branch, "first");
  assert.deepEqual(tip(next)?.parents, []);
  assert.equal(inspect(next, "show HEAD:README"), "");
  assert.equal(inspect(next, "status -s"), "");
});
test("the stage, worktree and commit retain independent contents and do not alias mutations", () => {
  const a = start("select");
  const b = run(a, "add hello.py", edit(py, "new\n"));
  assert.equal(inspect(b, "show :hello.py"), extended);
  assert.equal(inspect(b, "show :0:hello.py"), extended);
  assert.equal(inspect(b, "show HEAD:hello.py"), original);
  assert.match(inspect(b, "diff --cached"), /\+    print_git\(\)/);
  assert.match(inspect(b, "diff"), /\+new/);
  assert.deepEqual(statusLines(b), [" M README.md", "MM hello.py"]);
  fail(
    b,
    "rm hello.py",
    "rm --cached hello.py",
    "add README.md missing",
    "restore --oops hello.py",
    "commit -m one -am two",
  );
  const c = run(b, 'commit -m "add call"');
  assert.equal(snapshot(c).get(py), extended);
  assert.equal(b.work.get(py), "new\n");
  assert.equal(a.work.get(py), extended);
  assert.equal(c.work.get(py), "new\n");
  const d = run(c, "restore hello.py", "restore --source=HEAD~ --staged hello.py");
  assert.equal(d.work.get(py), extended);
  assert.equal(d.index.get(py), original);
});
test("rename and staged deletion distinguish an untracked copy and ignored files", () => {
  const r = run(
    start(),
    edit("x.tmp", "skip"),
    edit("x.md", "a"),
    "add .",
    "commit -m a",
    "rm --cached x.md",
  );
  assert.deepEqual(statusLines(r, true), ["D  x.md", "?? x.md", "!! x.tmp"]);
  assert.equal(inspect(r, "diff --name-only HEAD"), "x.md");
  fail(r, "add x.tmp", "rm .", "mv hello.py x.tmp");
  assert.equal(inspect(run(r, "add ."), "status --porcelain"), "");
  assert.equal(inspect(run(r, "add -u"), "status --porcelain"), "D  x.md\n?? x.md");
  const next = run(r, "restore --staged x.md", edit("x.md", "b"), "mv x.md note.md");
  assert.equal(next.index.get("note.md"), "a");
  assert.equal(next.work.get("note.md"), "b");
});
test("normal, amend, detached, lightweight tags, merged branch deletion and reachable graph", () => {
  const base = start();
  const next = run(base, "tag v1", "switch -c topic", edit("x", "ok"), "add .", "commit -m first");
  const final = run(next, "commit --amend -m second");
  assert.equal(resolve(final, "HEAD~"), base.head);
  assert.equal(resolve(final, "v1"), base.head);
  assert.equal(resolve(final, final.head.slice(0, 10)), final.head);
  assert.ok(!reachable(final).some((c) => c.oid === next.head));
  fail(
    final,
    "branch -d topic",
    "branch topic/more",
    "branch TOPIC",
    "tag topic",
    "switch HEAD~1",
    "branch --delete topic",
  );
  const away = run(final, "switch --detach v1");
  assert.equal(away.branch, null);
  assert.equal(inspect(away, "rev-parse --abbrev-ref HEAD"), "HEAD");
  assert.throws(() => bundle(away), LessonError);
  const merged = run(away, "switch main", "merge --no-ff topic", "branch -d topic");
  assert.equal(resolve(merged, "HEAD^2"), final.head);
  assert.equal(resolve(merged, "HEAD^2~1"), base.head);
  assert.equal(resolve(merged, "HEAD^0"), merged.head);
  assert.equal(resolve(merged, "HEAD~0"), merged.head);
  assert.deepEqual(bases(merged, base.head, final.head), [base.head]);
  fail(merged, "rev-parse HEAD~999", "show HEAD^3", "show HEAD~~^3", "tag v1", "revert HEAD");
  const chart = graph(merged);
  assert.equal(chart.total, 2);
  assert.equal(chart.nodes.length, 5);
  assert.equal(chart.edges.length, 5);
  assert.ok(chart.edges.every((e) => e.from.col < e.to.col));
});
test("fast-forward and switch refuse overwrites and keep untracked files", () => {
  const r = start("fast-forward");
  const dirty = run(r, edit(readme, "mine"));
  fail(dirty, "switch guide", "merge guide");
  const v = run(r, edit("memo", "mine"), "merge --ff-only guide");
  assert.equal(v.work.get("memo"), "mine");
  assert.equal(v.head, r.branches.get("guide"));
  assert.equal(v.commits.size, r.commits.size);
  const overlap = run(
    v,
    "switch -c left",
    "add memo",
    "commit -m memo",
    "switch main",
    edit("memo", "my changes"),
  );
  fail(overlap, "merge left", "switch left", "switch -c other left");
  assert.ok(!overlap.branches.has("other"));
  fail(start("merge"), "merge --ff-only guide", "branch -d guide");
});
test("unresolved paths, sides, untracked files, abort and two parents", () => {
  const seed = run(start("conflict"), edit("mine", "notes"));
  const r = run(seed, "merge welcome");
  assert.equal(inspect(r, "status -s"), "UU README.md\n?? mine");
  assert.equal(inspect(r, "diff --name-only"), readme);
  assert.match(inspect(r, "show :1:README.md"), /Learn Git/);
  assert.match(inspect(r, "show :2:README.md"), /Hello/);
  assert.match(inspect(r, "show :3:README.md"), /Welcome/);
  assert.equal(inspect(r, "ls-files -u").split("\n").length, 3);
  assert.match(inspect(r, "diff"), /충돌 해결 전/);
  fail(
    r,
    "commit -m unresolved",
    "add README.md",
    "merge welcome",
    "restore README.md",
    "switch welcome",
    "revert HEAD",
    "show :0:README.md",
  );
  const yours = run(r, "restore --theirs README.md");
  assert.match(yours.work.get(readme)!, /Welcome/);
  assert.equal(yours.merging?.conflicts.size, 1);
  const aborted = run(yours, "add README.md", "merge --abort");
  assert.deepEqual(aborted, seed);
  const ours = run(r, "restore --ours README.md", "add README.md", "commit --no-edit");
  assert.equal(tip(ours)?.tree, tip(seed)?.tree);
  assert.deepEqual(tip(ours)?.parents, [seed.head, seed.branches.get("welcome")]);
});
test("three-way reconciliation handles deletions, shared changes and independent file additions", () => {
  const base = new Map([
    ["a", "A"],
    ["b", "B"],
    ["c", "C"],
    ["d", "D"],
  ]);
  const ours = new Map([
    ["a", "A1"],
    ["c", "C1"],
    ["new", "1"],
    ["d", "D"],
  ]);
  const theirs = new Map([
    ["b", "B1"],
    ["c", "C1"],
    ["new", "2"],
  ]);
  const v = reconcile(base, ours, theirs, "feature");
  assert.deepEqual(
    [...v.conflicts].map(([name, row]) => [name, row.mark]),
    [
      ["a", "UD"],
      ["b", "DU"],
      ["new", "AA"],
    ],
  );
  assert.deepEqual([...v.index], [["c", "C1"]]);
  assert.equal(v.work.get("new"), "<<<<<<< HEAD\n1\n=======\n2\n>>>>>>> feature\n");
});
test("revert keeps the original commit and later unrelated work", () => {
  const seed = start("revert");
  const r = run(seed, edit("n", "kept"), "add n", "commit -m added", "revert HEAD~1");
  assert.equal(snapshot(r).get("n"), "kept");
  assert.equal(snapshot(r).get(py), original);
  assert.ok(ancestor(r, seed.head, r.head));
  assert.equal(r.commits.size, seed.commits.size + 2);
  fail(r, "revert HEAD~2", "revert bad");
});
test("virtual remotes keep fetch, tracking, divergent push and pull separate", () => {
  const pre = start("clone");
  assert.deepEqual(reachable(pre), []);
  fail(pre, "clone https://example.invalid/x", "clone ../folder", "clone .");
  const r = run(pre, "clone origin");
  assert.equal(r.head, r.peer.get("main"));
  const changes = run(r, { type: "peer", path: "peer.md", branch: "main", value: "v1", subject: "remote" });
  assert.equal(changes.head, r.head);
  assert.equal(changes.tracking.get("main"), r.head);
  assert.equal(reachable(changes).length, 3);
  const inbox = run(changes, "fetch origin main");
  assert.equal(upstreamInfo(inbox)?.behind, 1);
  assert.equal(inbox.head, r.head);
  assert.ok(!inbox.work.has("peer.md"));
  assert.equal(checkoutInfo(inbox).commits, 3);
  const ff = run(inbox, "pull --ff-only");
  assert.equal(ff.work.get("peer.md"), "v1");
  const divergent = run(inbox, edit("hello.py", extended), "commit -am hello");
  assert.deepEqual(divergence(divergent, divergent.head, inbox.peer.get("main")!), { ahead: 1, behind: 1 });
  fail(
    divergent,
    "push",
    "push --force",
    "pull --ff-only",
    "push origin missing",
    "fetch remote",
    "fetch origin absent",
  );
  const synced = run(divergent, "pull --no-rebase", "push");
  assert.equal(synced.peer.get("main"), synced.head);
  assert.equal(synced.tracking.get("main"), synced.head);
  assert.equal(synced.work.get("peer.md"), "v1");
  assert.equal(synced.work.get(py), extended);
  const next = run(synced, "switch -c feature/x");
  fail(next, "push");
  assert.equal(run(next, "push -u origin HEAD").upstream.get("feature/x"), "feature/x");
});
test("byte, count and replay boundaries fail without consuming a commit", () => {
  let r = newRepo();
  for (let i = 0; i < limits.files; i++) r = run(r, edit("f" + i, ""));
  fail(r, edit("over", ""));
  r = run(r, "add .", "commit -m files");
  for (let i = 1; i < limits.refs; i++) r = run(r, "branch task" + i);
  fail(r, "branch extra");
  for (let i = 1; i < limits.commits; i++) r = run(r, edit("f1", String(i)), "commit -am v" + i);
  assert.equal(reachable(r).length, limits.commits);
  fail(r, "commit --amend --no-edit");
  assert.ok(bundle(r).length > 1000);
});
test("diff lines reproduce both text inputs, including duplicates, Unicode and missing trailing newlines", () => {
  let seed = 10;
  const n = () => (seed = (Math.imul(48271, seed) + 23) >>> 0);
  const tokens = ["a", "b", "ᄀ", "한글", "__proto__", "", "🙂", "\t", " "];
  const text = () => Array.from({ length: n() % 35 }, () => tokens[n() % tokens.length]).join("\n");
  for (let i = 0; i < 1500; i++) {
    const a = text(),
      b = text(),
      rows = diffRows(a, b);
    assert.equal(
      rows
        .filter((r) => r.left)
        .map((r) => r.value)
        .join(""),
      a,
    );
    assert.equal(
      rows
        .filter((r) => r.right)
        .map((r) => r.value)
        .join(""),
      b,
    );
    assert.ok(rows.every((r) => r.left >= 0 && r.right >= 0));
  }
});

import { test } from "node:test";
import { strict as assert } from "node:assert";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, rmSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { course } from "../src/core/course";
import { bundle, exportRefs, newRepo, reachable, snapshot, statusLines, tip } from "../src/core/repository";
import { execute, issue, edit } from "../src/core/commands";
import type { Repo } from "../src/core/repository";
import type { Action } from "../src/core/commands";
import { treeId } from "../src/core/objects";
import { ignored } from "../src/core/ignore";

// Only these test fixtures invoke git. No workbook, user repository or network is involved.
function fixture(name: string, fn: (root: string) => void) {
  test(name, (t) => {
    const root = mkdtempSync(join(tmpdir(), "galpi-git-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    git(root, ["init", "--initial-branch=main", "--object-format=sha1", "--template="]);
    fn(root);
  });
}
function git(cwd: string, args: string[], expected = 0, input?: string) {
  const r = spawnSync(
    "git",
    ["-c", "core.quotePath=false", "-c", "core.autocrlf=false", "-c", "core.abbrev=7", ...args],
    {
      cwd,
      encoding: "utf8",
      input,
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        HOME: cwd,
        LANG: "C",
        LC_ALL: "C",
        GIT_CONFIG_GLOBAL: join(cwd, "nonexistent-config"),
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_TERMINAL_PROMPT: "0",
        GIT_ALLOW_PROTOCOL: "file",
        GIT_AUTHOR_NAME: "Galpi Student",
        GIT_AUTHOR_EMAIL: "student@example.invalid",
        GIT_COMMITTER_NAME: "Galpi Student",
        GIT_COMMITTER_EMAIL: "student@example.invalid",
        GIT_AUTHOR_DATE: "1735689600 +0000",
        GIT_COMMITTER_DATE: "1735689600 +0000",
        GIT_MERGE_AUTOEDIT: "no",
      },
    },
  );
  if (r.error) throw r.error;
  assert.equal(r.status, expected, args.join(" ") + " " + r.stderr + " " + r.stdout);
  return r.stdout;
}
function verify(root: string, name: string, r: Repo) {
  const dest = join(root, name);
  const file = dest + ".bundle";
  writeFileSync(file, bundle(r));
  git(root, ["bundle", "verify", file]);
  const refs = git(root, ["bundle", "list-heads", file]).trimEnd().split("\n").sort();
  assert.deepEqual(refs, [...exportRefs(r)].map(([key, id]) => id + " " + key).sort());
  git(root, ["clone", "--template=", "-b", r.branch!, file, dest]);
  git(dest, ["fsck", "--strict", "--full"]);
  assert.equal(git(dest, ["status", "--porcelain"]), "");
  assert.equal(git(dest, ["rev-parse", "HEAD"]).trim(), r.head);
  assert.equal(git(dest, ["write-tree"]).trim(), tip(r)!.tree);
  for (const [path, body] of snapshot(r)) assert.equal(readFileSync(join(dest, path), "utf8"), body);
  const parents = git(dest, ["rev-list", "--all", "--parents"]).trimEnd().split("\n").sort();
  assert.deepEqual(
    parents,
    reachable(r, [...exportRefs(r).values()])
      .map((c) => [c.oid, ...c.parents].join(" "))
      .sort(),
  );
}
fixture("Git can verify, clone, read and fsck the final local history of every lesson", (root) => {
  for (const lesson of course) {
    const r = lesson.goals.reduce((x, g) => execute(x, g.example).repo, lesson.initial);
    verify(root, lesson.id, r);
  }
});
fixture(
  "empty trees, non-ASCII and adjacent directory names, tags and large pack entries interoperate",
  (root) => {
    let r = newRepo();
    for (const row of [
      edit("a/a", ""),
      edit("a.md", "a\r\n"),
      edit("가/나/다/파일", "한글과 🚂".repeat(1000)),
      edit("empty", ""),
      edit("a.c", "x".repeat(24576)),
      edit("a0", "a"),
      edit("__proto__", "old\n"),
      "git add .",
      "git commit -m 최초",
      "git tag v1",
      "git branch feat/원문",
      "git rm -r .",
      "git commit -m 비우기",
    ]) {
      r = execute(r, typeof row === "string" ? issue(row) : row).repo;
      if (r.commits.size === 1 && r.branches.size === 1 && !r.tags.size) {
        for (const [name, text] of snapshot(r)) {
          mkdirSync(dirname(join(root, name)), { recursive: true });
          writeFileSync(join(root, name), text);
        }
        git(root, ["add", "."]);
        git(root, ["commit", "-m", "최초"]);
        assert.equal(git(root, ["rev-parse", "HEAD"]).trim(), r.head);
        verify(root, "initial", r);
      }
    }
    assert.equal(snapshot(r).size, 0);
    verify(root, "empty-history", r);
  },
);
type FixtureStep = string | Action | { conflict: string };
function compare(root: string, rows: FixtureStep[]) {
  let r = newRepo();
  for (const [i, row] of rows.entries()) {
    const conflict = typeof row === "object" && "conflict" in row;
    const event =
      typeof row === "string" ? issue("git " + row) : "conflict" in row ? issue("git " + row.conflict) : row;
    if (event.type === "edit") {
      const path = resolve(root, event.path);
      mkdirSync(dirname(path), { recursive: true });
      if (event.value === null) unlinkSync(path);
      else writeFileSync(path, event.value);
    } else if (event.type === "git") {
      git(root, event.line.split(" ").slice(1), conflict ? 1 : 0);
    } else throw Error("local fixtures only");
    r = execute(r, event).repo;
    const message = "#" + (i + 1) + " " + JSON.stringify(row);
    const status = git(root, [
      "status",
      "--porcelain=v1",
      "--no-renames",
      "--untracked-files=all",
      "--ignored",
    ]).trimEnd();
    assert.deepEqual(statusLines(r, true).sort(), status ? status.split("\n").sort() : [], message);
    if (r.merging?.conflicts.size) {
      for (const flags of ["-s", "-u"]) {
        assert.equal(
          execute(r, issue("git ls-files " + flags)).output,
          git(root, ["ls-files", flags]).trimEnd(),
          message,
        );
      }
      for (const [key, conflict] of r.merging.conflicts) {
        for (const [stage, body] of [undefined, conflict.base, conflict.ours, conflict.theirs].entries()) {
          if (body === undefined) continue;
          const spec = ":" + stage + ":" + key;
          assert.equal(execute(r, issue("git show " + spec)).output, git(root, ["show", spec]), message);
        }
      }
    }
    if (!r.merging?.conflicts.size) {
      assert.equal(treeId(r.index), git(root, ["write-tree"]).trim(), message);
      for (const [k, v] of r.work) assert.equal(readFileSync(join(root, k), "utf8"), v, message);
      for (const args of [[], ["--staged"], ...(r.head ? [["HEAD"]] : [])]) {
        const want = git(root, ["diff", "--no-renames", "--name-only", ...args]).trimEnd();
        const got = execute(r, issue(["git", "diff", "--name-only", ...args].join(" "))).output;
        assert.equal(got, want, message + " diff " + args);
      }
    }
    if (r.head) assert.equal(git(root, ["rev-parse", "HEAD^{tree}"]).trim(), treeId(snapshot(r)), message);
  }
}
fixture(
  "add, update, deletion, re-creation, cached removal, move and restore follow the index in Git",
  (root) => {
    compare(root, [
      edit("one", "one\n"),
      edit("two", "two\n"),
      edit("한글/원문", "a\n"),
      "add .",
      "commit -m base",
      edit("one", "v1\n"),
      "add one",
      edit("one", "v2\n"),
      "mv one other",
      "restore --staged .",
      "add .",
      "commit -m rename",
      edit("new", "1"),
      "add new",
      edit("new", null),
      "add -u",
      "rm --cached two",
      "restore --staged two",
      edit("two", null),
      "add -A",
      edit("two", "2\n"),
      "add .",
      "commit -m again",
      "rm other",
      "restore --source=HEAD --staged --worktree other",
      edit(".gitignore", "*.tmp\n*.log\n"),
      edit("temp.tmp", "t"),
      edit("한글/일지.log", "1"),
      "add .",
      "commit -m ignore",
      edit("two", "hello"),
      "commit -am change",
      "revert --no-edit HEAD",
      "restore --source=HEAD~1 two",
      "restore two",
    ]);
  },
);
fixture("real Git and Galpi agree on merge, abort, conflict sides, resolution and parent trees", (root) => {
  compare(root, [
    edit("a", "A\nB\nC\n"),
    edit("b", "1\n"),
    "add .",
    "commit -m init",
    "switch -c side",
    edit("a", "1\nB\nC\n"),
    "commit -am top",
    "switch main",
    edit("a", "A\nB\n2\n"),
    "commit -am bottom",
    "merge side",
    "switch -c next",
    edit("b", "next\n"),
    "commit -am theirs",
    "switch main",
    edit("b", "main\n"),
    "commit -am ours",
    { conflict: "merge next" },
    "restore --theirs b",
    "merge --abort",
    { conflict: "merge next" },
    edit("b", "final\n"),
    "add b",
    "commit -m resolve",
    "branch -d next",
  ]);
});
fixture("seeded file and staging sequences agree with Git after every operation", (root) => {
  const steps: FixtureStep[] = [edit("start", "A\n"), "add .", "commit -m fixture"];
  let s = 40021;
  const rng = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0);
  const pool = ["a", "b", "c", "d", "문서/설정", "문서/version.md", "note", "__proto__", "font.scss"];
  for (let i = 0; i < 30; i++) {
    for (let n = 0; n < 4; n++) {
      const key = pool[rng() % pool.length];
      steps.push(edit(key, "text " + rng() + "\n" + (rng() % 5 ? "줄\n" : "")));
      if (rng() % 2) steps.push("add " + key);
    }
    steps.push("add .", "commit -m v" + i);
    const k = pool[rng() % pool.length];
    steps.push(edit(k, "mp\n"), "add " + k, edit(k, "z"), "restore --staged .", "restore .");
  }
  compare(root, steps);
});
fixture("glob, nested ignore and exclusion semantics agree with git check-ignore", (root) => {
  const ignores = new Map([
    [".gitignore", "*.log\n!keep.log\ncache/\n/tmp\nbuild/**\n!build/README.md\n**/y/**/file\nx??.ts\n"],
    ["src/.gitignore", "!info.log\n/own\n"],
  ]);
  for (const [key, body] of ignores) {
    mkdirSync(dirname(join(root, key)), { recursive: true });
    writeFileSync(join(root, key), body);
  }
  const items = [
    "x",
    "tmp",
    "tmp/a",
    "x/tmp/a",
    "x12.ts",
    "x1.ts",
    "build/README.md",
    "build/src/app",
    "build/src/README.md",
    "x/src/y/file",
    "y/file",
    "a/y/b/file",
    "src/info.log",
    "x/info.log",
    "src/err.log",
    "keep.log",
    "src/own",
    "src/what/own",
    "cache/info.log",
    "cache/keep.log",
    "dir/cache/id",
    "dir/cache",
  ];
  const want = git(root, ["check-ignore", "--no-index", "--stdin"], 0, items.join("\n") + "\n")
    .trimEnd()
    .split("\n");
  assert.deepEqual(
    items.filter((k) => ignored(ignores, k)),
    want,
  );
});

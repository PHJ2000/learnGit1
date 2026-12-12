import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, statSync, rmSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
const cli = resolve("galpi.mjs");
function setup(
  title: string,
  fn: (root: string, call: (args: string[], expected?: number) => string) => void,
) {
  test(title, (t) => {
    const root = mkdtempSync(join(tmpdir(), "galpi-cli-"));
    t.after(() => rmSync(root, { force: true, recursive: true }));
    const call = (args: string[], expected = 0) => {
      const r = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });
      if (r.error) throw r.error;
      assert.equal(r.status, expected, args.join(" ") + " " + r.stderr);
      if (expected !== 0) {
        assert.match(r.stderr, /갈피 ·/);
        assert.doesNotMatch(r.stderr, /\n +at /);
        assert.equal(r.stdout, "");
      }
      return r.stdout;
    };
    fn(root, call);
  });
}
setup("isolated CLI task, decimal answers, move, history, report, summary and bundle", (dir, run) => {
  assert.match(run(["--help"]), /연습/);
  assert.equal(JSON.parse(run(["list"])).length, 17);
  run(["start", "-o", "0.json"]);
  if (process.platform !== "win32") assert.equal(statSync(join(dir, "0.json")).mode & 0o077, 0);
  const lines = ["git status", "git add hello.py", "git diff --staged", 'git commit -m "인사 추가"'];
  lines.forEach((s, i) => run(["run", i + ".json", "--line", s, "-o", i + 1 + ".json"]));
  run(["answer", "4.json", "--choice", "0"], 1);
  run(["answer", "4.json", "--choice", "1", "-o", "wrong.json"]);
  run(["answer", "wrong.json", "--choice", "2", "-o", "done.json"]);
  assert.equal(JSON.parse(run(["check", "done.json"])).completed, 1);
  assert.equal(JSON.parse(run(["bundle", "done.json"])).dirty, true);
  run(["bundle", "done.json", "-o", "out.bundle"]);
  assert.match(readFileSync(join(dir, "out.bundle")).subarray(0, 16).toString(), /^# v2 git bundle/);
  const view = JSON.parse(run(["status", "done.json"]));
  assert.equal(view.head, view.branches.main);
  assert.equal(view.step, 4);
  assert.deepEqual(view.status, [" M README.md"]);
  run(["move", "done.json", "--step", "0", "-o", "past.json"]);
  assert.equal(JSON.parse(run(["check", "past.json"])).completed, 0);
  assert.equal(run(["move", "past.json", "--step", "6"]), readFileSync(join(dir, "done.json"), "utf8"));
  assert.doesNotMatch(run(["report", "done.json"]), /인사 추가/);
  assert.match(run(["report", "done.json", "--history"]), /인사 추가/);
});
setup(
  "file imports normalize line endings, require UTF-8, never execute content and avoid overwrites",
  (dir, run) => {
    const text = '달력\r\nprint("not executed")\r\n';
    writeFileSync(join(dir, "local.txt"), text);
    writeFileSync(join(dir, "bad"), Buffer.from([0xff, 0xfe, 0xff]));
    run(["start", "--task", "play", "-o", "a.json"]);
    const args = ["edit", "a.json", "--path", "한글/test.txt", "--file"];
    run([...args, "bad", "-o", "invalid.json"], 1);
    run([...args, "local.txt", "-o", "a.json"], 1);
    run([...args, "local.txt", "-o", "b.json"]);
    assert.equal(JSON.parse(run(["status", "b.json"])).status[0], "?? 한글/test.txt");
    assert.equal(
      JSON.parse(readFileSync(join(dir, "b.json"), "utf8")).entries[0].events[0].value,
      text.replaceAll("\r", ""),
    );
    assert.equal(readFileSync(join(dir, "local.txt"), "utf8"), text);
    assert.equal(JSON.parse(readFileSync(join(dir, "a.json"), "utf8")).entries.length, 0);
    assert.deepEqual(readdirSync(dir).sort(), ["a.json", "b.json", "bad", "local.txt"]);
  },
);
setup("invalid tasks, duplicated options and unknown commands produce no output file", (dir, run) => {
  const source = run(["sample"]);
  assert.equal(run(["sample"]), source);
  writeFileSync(join(dir, "sample.json"), source);
  const s = JSON.parse(run(["check", "sample.json"]));
  assert.equal(s.completed, 16);
  assert.equal(s.steps, 56);
  for (const args of [
    ["__proto__"],
    ["start", "--task", "invalid"],
    ["run", "sample.json", "--line", "git reset --hard"],
    ["start", "--task", "play", "--task", "merge"],
    ["move", "sample.json", "--step", "-1"],
    ["edit", "sample.json", "--file", "sample.json", "--path", "../../example"],
    ["answer", "sample.json", "--choice", "0"],
    ["status", "missing.json"],
    ["list", "file"],
    ["report", "sample.json", "--task", "init"],
    ["report", "sample.json", "--history", "--history"],
  ]) {
    run([...args, "-o", "out"], 1);
  }
  assert.deepEqual(readdirSync(dir), ["sample.json"]);
});
test("the standalone web app embeds its fonts, script and CSP with no external script references", () => {
  const html = readFileSync("Galpi.html", "utf8");
  const payload = html.match(/<script>([\s\S]+)<\/script>/)![1];
  const hash = createHash("sha256").update(payload).digest("base64");
  assert.ok(html.includes("script-src 'sha256-" + hash + "'"));
  assert.ok(html.includes("connect-src 'none'"));
  assert.ok(html.includes("data:font/woff2;base64,"));
  assert.doesNotMatch(html, /<script\s+[^>]*src=|<link[^>]*href="https?:/);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { course, lessons } from "../src/core/course";
import { issue, edit } from "../src/core/commands";
import { LessonError, limits } from "../src/core/files";
import {
  advice,
  append,
  blankBook,
  current,
  decode,
  done,
  encode,
  replacePart,
  reset,
  select,
  stepStart,
  summary,
  undoTo,
  walk,
} from "../src/core/workbook";
import { detail, report, checkoutInfo } from "../src/core/export";
const replay = (items: unknown[], cursor = items.length, id = "select") =>
  JSON.stringify({ format: "galpi/1", active: id, entries: [{ id, cursor, events: items }] });
const back = (n: number) => ({ type: "answer" as const, choice: n });
const git = issue;
test("every example and quiz is solvable, replayable and isolated from every other course", () => {
  let book = blankBook();
  const before = structuredClone(lessons.map((l) => l.initial));
  assert.equal(new Set(lessons.map((l) => l.id)).size, 17);
  for (const [i, l] of course.entries()) {
    book = select(book, l.id);
    assert.equal(current(book).step, 0);
    assert.throws(() => append(book, back(l.quiz!.answer)), LessonError);
    for (const [j, g] of l.goals.entries()) {
      assert.equal(advice(book), null);
      assert.equal(detail(book).goal, g.title);
      book = append(book, g.example);
      assert.equal(current(book).step, j + 1, l.id + " " + g.title);
      assert.equal(stepStart(book), j + 1);
      assert.deepEqual(decode(encode(book)), book);
    }
    assert.equal(detail(book).goal, l.quiz!.ask);
    assert.ok(!done(l, current(book)));
    book = append(book, back((l.quiz!.answer + 1) % 3));
    assert.equal(summary(book).completed, i);
    book = append(book, back(l.quiz!.answer));
    assert.equal(current(book).attempts, 2);
    assert.equal(detail(book).goal, null);
    assert.equal(summary(book).completed, i + 1);
    assert.throws(() => append(book, back(l.quiz!.answer)), LessonError);
  }
  assert.deepEqual(
    lessons.map((l) => l.initial),
    before,
  );
  const s = summary(book);
  assert.deepEqual([s.steps, s.total, s.completed, s.tasks], [56, 56, 16, 16]);
  const v = undoTo(book, 0);
  const again = undoTo(decode(encode(v)), walk(book).cursor);
  assert.deepEqual(again, book);
  assert.equal(summary(v).completed, 15);
  assert.equal(walk(v).records.length, 5);
  assert.ok(report(book).includes("16 / 16"));
  assert.equal(report(book, true).split("<section>").length - 1, 16);
});
test("hints simulate the current action, detect an accidental add and offer a reversible waypoint", () => {
  const a = append(blankBook(), git("git status -s"));
  const b = append(a, git("git add ."));
  const before = encode(b),
    recovery = advice(b);
  assert.match(recovery!.message, /README.md/);
  assert.equal(recovery!.cursor, 1);
  assert.equal(encode(b), before);
  const c = undoTo(b, recovery!.cursor);
  assert.deepEqual(undoTo(c, 2), b);
  assert.equal(advice(c), null);
  const d = append(c, git("git add hello.py"));
  assert.equal(current(d).step, 2);
  assert.equal(current(append(d, git("git diff --staged README.md"))).step, 2);
  assert.equal(current(append(d, git("git diff --cached -- hello.py"))).step, 3);
  const early = append(append(blankBook(), git("git add .")), git("git status"));
  assert.equal(advice(early)?.cursor, 0);
  assert.equal(current(append(b, git("git restore --staged README.md"))).step, 2);
});
test("redo is validated, retained through round trip and cut only on a replacement event", () => {
  const r = append(append(blankBook(), git("git status")), git("git add hello.py"));
  const v = decode(encode(undoTo(r, 0)));
  assert.equal(summary(v).rows[0].redo, 2);
  assert.equal(walk(v).cursor, 0);
  assert.deepEqual(undoTo(v, 2), r);
  assert.throws(() => undoTo(v, -1), LessonError);
  assert.throws(() => undoTo(v, 1.5), LessonError);
  assert.throws(() => undoTo(v, 3), LessonError);
  const changed = append(v, git("git log"));
  assert.equal(walk(changed).records.length, 1);
  assert.equal(summary(changed).steps, 0);
  assert.equal(walk(v).records.length, 2);
});
test("restoring one exercise keeps other exercises, active branch and old data intact", () => {
  const a = append(blankBook(), git("git status"));
  const b = append(select(blankBook(), "branch"), git("git switch -c guide"));
  const c = replacePart(a, b, "branch");
  assert.equal(c.active, "branch");
  assert.equal(current(c).repo.branch, "guide");
  assert.deepEqual(current(c, "select"), current(a));
  assert.equal(current(a, "branch").repo.branch, "main");
  assert.equal(encode(select(reset(c), "select")), encode(a));
});
test("reject foreign data, invalid redo, hidden grades, oversized and non-text values", () => {
  for (const input of [
    "",
    "{",
    "null",
    "{}",
    "[]",
    "{} ".repeat(2097153),
    replay([], 0, "__proto__"),
    replay([{}]),
    replay([back(1)], 0),
    replay([git("git status")], 2),
    replay([git("git status")], -1),
    replay([{ ...git("git status"), step: 4 }]),
    replay([git("git push https://example.invalid")], 0),
    replay([edit("../x", "a")]),
    replay([edit("x", "\0")]),
    replay([edit("x", "x".repeat(24577))]),
    replay([edit("x", "\ud800")]),
    replay([back(2.5)]),
    replay(Array(451).fill(git("git status"))),
  ]) {
    assert.throws(() => decode(input), LessonError);
  }
  const dup = JSON.parse(replay([git("git status")]));
  dup.entries.push(dup.entries[0]);
  assert.throws(() => decode(JSON.stringify(dup)), LessonError);
  const huge = Array(27).fill(edit("x", "a".repeat(24576)));
  assert.throws(() => decode(replay(huge)), LessonError);
  const maxed = decode(replay(Array(limits.commands).fill(git("git status"))));
  assert.throws(() => append(maxed, git("git status")), LessonError);
});
test("report is opt-in and escaped, excluded from bundle contents, with no dropped actions", () => {
  let b = select(blankBook(), "play");
  const hidden = "user memo with <strong>markup</strong>";
  for (const action of [
    edit("plan.md", hidden),
    git("git add ."),
    git('git commit -m "<html>&나"'),
    edit("ignored.tmp", "not shared"),
    git("git status"),
  ])
    b = append(b, action);
  const r = undoTo(b, 4);
  const safe = report(b),
    full = report(r, true);
  assert.doesNotMatch(safe, /plan.md|ignored.tmp|<html>&|&lt;html/);
  assert.doesNotMatch(full, /user memo|<html>&|git status/);
  assert.match(full, /&lt;html&gt;&amp;나/);
  assert.match(full, /plan\.md/);
  assert.equal(checkoutInfo(current(b).repo).paths.includes("ignored.tmp"), false);
});
test("replay at limit across lessons, with redo tails, checks both declared and actual counts", () => {
  const entries = course
    .slice(0, 7)
    .map((l, i) => ({
      id: l.id,
      cursor: 1,
      events: Array(i === 6 ? 100 : 450).fill(i === 1 ? git("git init") : git("git status")),
    }));
  const value = { format: "galpi/1", active: entries[0].id, entries };
  const b = decode(JSON.stringify(value));
  assert.equal(
    summary(b).rows.reduce((n, x) => n + x.actions + x.redo, 0),
    2800,
  );
  entries[6].events.push(git("git status"));
  assert.throws(() => decode(JSON.stringify(value)), LessonError);
  assert.throws(() => append(select(b, "play"), git("git status")), LessonError);
});

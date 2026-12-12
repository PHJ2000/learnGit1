import assert from "node:assert/strict";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "playwright";
import AxeBuilder from "@axe-core/playwright";
const file = pathToFileURL(resolve("Galpi.html")).href;
const engine = process.env.ENGINE ?? "chromium";
const widths = (process.env.WIDTHS ?? "1376,390,320,360,580,768,900,1024,1920").split(",").map(Number);
const browser = await { chromium, firefox, webkit }[engine].launch({
  channel: engine === "chromium" ? process.env.PLAYWRIGHT_CHANNEL : undefined,
});
const errors = [];
const find = (p, id) => p.locator("#" + id);
const click = (p, id) => find(p, id).click();
const text = (p, id) => find(p, id).innerText();
const wait = (p, id) => find(p, id).waitFor();
const select = (p, id, k) => find(p, id).selectOption(String(k));
const fill = (p, id, k) => find(p, id).fill(String(k));
const upload = (p, id, name, data) =>
  find(p, id).setInputFiles({
    name,
    mimeType: name.endsWith(".pdf")
      ? "application/pdf"
      : name.endsWith(".json")
        ? "application/json"
        : "text/markdown",
    buffer: Buffer.from(data),
  });
const download = async (p, id) => {
  const [event] = await Promise.all([p.waitForEvent("download"), click(p, id)]);
  const path = await event.path();
  assert.ok(path);
  return await readFile(path);
};
async function open(context, url = file) {
  const p = await context.newPage();
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  p.on("request", (r) => {
    if (!r.url().startsWith(url) && !/^(data:|blob:|about:)/.test(r.url()))
      errors.push(r.url().slice(0, 100));
  });
  await p.goto(url);
  await p.waitForSelector("#courses");
  return p;
}
async function scan(p, w, scope = "main", axe = true) {
  const layout = await p.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.push("body");
    for (const x of document.querySelectorAll(
      "dialog[open],.field,.btn,.lessonHeading,.pointers,.answers,.actions,.dialogTop,fieldset,.inline,.panelTop,.dialogEnd,.coach,.navButton,.fileTabs,.newBranch,.fileFoot,.fileButton,.consoleBody,.starter,.episodes,.workspaceInner,.fileBody,.bar,.tabs,.smallTabs,.node,.terminal,.navigator,.studio,.branches,.restorePanel",
    )) {
      if (x.clientWidth && x.scrollWidth > x.clientWidth + 2)
        bad.push([x.id || x.className, x.scrollWidth - x.clientWidth]);
    }
    for (const x of document.querySelectorAll('[id]:not([id=""])'))
      if (document.getElementById(x.id) !== x) bad.push("duplicate " + x.id);
    return bad;
  });
  assert.deepEqual(layout, [], scope + " " + w + " " + JSON.stringify(layout));
  if (axe && engine === "chromium" && process.env.AXE === "yes" && [1376, 390].includes(w)) {
    const result = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const issues = result.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)]);
    assert.deepEqual(issues, [], scope + " " + w + " " + JSON.stringify(issues));
  }
}
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
const temp = await mkdtemp(resolve(tmpdir(), "galpi-ui-"));
const cli = (...args) => execFileSync(process.execPath, ["galpi.mjs", ...args]);
const sample = cli("sample");
const completed = JSON.parse(sample);
const golden = resolve(temp, "sample.json");
await writeFile(golden, sample);
const confirm = (p) => p.once("dialog", (d) => d.accept());
const tab = async (p, k) => {
  if (await find(p, "tab-" + k).isVisible()) await click(p, "tab-" + k);
};
async function command(p, s, ok = true) {
  await tab(p, "console");
  await fill(p, "command", s);
  await find(p, "command").press("Enter");
  if (ok) assert.equal(await find(p, "command").inputValue(), "", s);
  else await p.locator(".reject").waitFor();
}
async function gotoLesson(p, key) {
  await click(p, "courses");
  await p.locator('[data-task="' + key + '"]').click();
}
async function backup(p) {
  await click(p, "save");
  const data = await download(p, "download-json");
  await click(p, "dismiss");
  return data;
}
async function restore(p, bytes, id) {
  await click(p, "save");
  await upload(p, "restore-input", "실습.json", bytes);
  await wait(p, "restore-scope");
  await select(p, "restore-scope", id);
  confirm(p);
  await click(p, "restore");
  await find(p, "restore").waitFor({ state: "detached" });
}
async function saved(p) {
  await p.waitForFunction(() => document.getElementById("storage")?.textContent.trim() !== "저장 중");
}
async function basic(w) {
  const c = await browser.newContext({ viewport: { width: w, height: w < 600 ? 795 : 945 } });
  const p = await open(c);
  const press = (id) => click(p, id);
  await scan(p, w);
  await press("try-command");
  await press("execute");
  await command(p, "git add .");
  await press("hint");
  await wait(p, "rescue");
  await scan(p, w, "help after extra staging");
  assert.match(await p.locator(".rescue").innerText(), /README/);
  await press("rescue");
  await tab(p, "code");
  await press("view-last");
  assert.doesNotMatch(await p.locator(".sourceCode").innerText(), /    print_git\(\)/);
  await press("view-work");
  assert.equal(await p.locator(".insert").count(), 1);
  await press("stage");
  await scan(p, w, "staged");
  await press("undo");
  await wait(p, "stage");
  await press("redo");
  await wait(p, "unstage");
  await press("hint");
  await press("try-command");
  await press("execute");
  await tab(p, "code");
  await press("commit-open");
  await fill(p, "commit-message", "인사 호출");
  await scan(p, w, "commit");
  await press("commit-save");
  await press("open-quiz");
  await press("choice-0");
  assert.equal(await p.locator("dialog .wrong").count(), 1);
  await press("choice-1");
  await scan(p, w, "quiz");
  await press("return");
  assert.match(await text(p, "courses"), /1\/16/);
  await press("courses");
  await scan(p, w, "courses");
  await p.locator("[data-task=conflict]").click();
  await command(p, "git merge welcome");
  await wait(p, "lesson-edit");
  await tab(p, "code");
  await press("edit-file");
  await p.locator(".ancestor summary").click();
  assert.match(await p.locator(".ancestor pre").innerText(), /Learn Git/);
  await scan(p, w, "conflict");
  assert.match(await find(p, "file-content").inputValue(), /<<<<<<< HEAD/);
  await press("dismiss");
  await command(p, "git add README.md", false);
  await press("lesson-edit");
  await fill(p, "file-content", "# Hello & Welcome\n\nGit을 배웁니다.\n");
  await find(p, "file-content").press("Control+s");
  await press("stage");
  await command(p, 'git commit -m "제목 통합"');
  await wait(p, "open-quiz");
  await tab(p, "graph");
  await press("show-graph");
  await scan(p, w, "graph");
  await p.locator("dialog .node[aria-current=true]").click();
  await scan(p, w, "detail");
  await press("dismiss");
  await press("bundle");
  await scan(p, w, "bundle");
  const pack = await download(p, "save-bundle");
  assert.match(pack.toString("utf8", 0, 16), /^# v2 git bundle/);
  await press("dismiss");
  const local = await backup(p);
  assert.equal(JSON.parse(local).entries.length, 2);
  const x = resolve(temp, w + ".json"),
    y = resolve(temp, w + ".bundle");
  await writeFile(x, local);
  cli("bundle", x, "-o", y);
  assert.deepEqual(pack, await readFile(y));
  assert.equal(JSON.parse(cli("check", x)).completed, 1);
  await press("history");
  await scan(p, w, "history");
  confirm(p);
  await press("reset");
  assert.equal(JSON.parse(await backup(p)).entries.length, 1);
  await restore(p, local, "conflict");
  await wait(p, "open-quiz");
  assert.deepEqual(await backup(p), local);
  await press("free");
  await tab(p, "graph");
  await press("peer");
  await fill(p, "file-content", "동료의 실행 안내\n");
  await press("save-file");
  await command(p, "git fetch origin");
  await command(p, "git pull --ff-only");
  await command(p, "git show HEAD:README.md");
  assert.match(await p.locator(".consoleBody .event").last().innerText(), /동료의 실행 안내/);
  await press("save");
  await upload(p, "restore-input", "bad.json", '{"format":"galpi/1"}');
  await p.locator("dialog [role=alert]").waitFor();
  assert.equal(await find(p, "restore").count(), 0);
  await press("dismiss");
  await restore(p, sample, "");
  assert.deepEqual(await backup(p), sample);
  await press("save");
  await press("include-history");
  assert.deepEqual(await download(p, "report"), cli("report", golden, "--history"));
  await c.close();
  console.log(engine, w, "stage, conflict, checkout, record, backup, restore, virtual remote");
}
async function solve(w) {
  const c = await browser.newContext({ viewport: { width: w, height: 875 } });
  const p = await open(c);
  for (const { id, events } of completed.entries) {
    await gotoLesson(p, id);
    let step = 0;
    for (const e of events) {
      if (e.type === "git") await command(p, e.line);
      else if (e.type === "edit") {
        await click(p, "lesson-edit");
        await fill(p, "file-content", e.value);
        await click(p, "save-file");
      } else {
        await click(p, "open-quiz");
        await click(p, "choice-" + e.choice);
        await click(p, "return");
        await wait(p, "next-lesson");
        continue;
      }
      step++;
      if (step === events.length - 1) await wait(p, "open-quiz");
      else assert.match(await text(p, "all-steps"), new RegExp(step + 1 + " /"), id + " " + step);
    }
    await scan(p, w, id, false);
  }
  assert.match(await text(p, "courses"), /16\/16/);
  assert.deepEqual(await backup(p), sample);
  await c.close();
  console.log(engine, w, "all 16 lessons, 56 steps and quizzes match CLI");
}
async function storage() {
  const source = await readFile("Galpi.html");
  const server = createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(source);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const url = "http://127.0.0.1:" + server.address().port + "/";
  try {
    const c = await browser.newContext(),
      a = await open(c, url),
      b = await open(c, url);
    await command(a, "git status");
    await saved(a);
    assert.equal(await text(a, "storage"), "기기 저장");
    await gotoLesson(b, "merge");
    await command(b, "git log --oneline --all");
    await b.locator("main [role=alert]").filter({ hasText: "다른 탭" }).waitFor();
    const fresh = await backup(b);
    assert.equal(JSON.parse(fresh).entries[0].id, "merge");
    await a.reload();
    await wait(a, "goal");
    assert.equal(JSON.parse(await backup(a)).entries[0].id, "select");
    await restore(a, fresh, "merge");
    await saved(a);
    await a.reload();
    await wait(a, "goal");
    assert.equal(JSON.parse(await backup(a)).entries.length, 2);
    await c.close();
    const disabled = await browser.newContext();
    await disabled.addInitScript(() =>
      Object.defineProperty(window, "indexedDB", {
        get: () => {
          throw Error("Disabled");
        },
      }),
    );
    const p = await open(disabled, url);
    await command(p, "git status");
    assert.equal(await text(p, "storage"), "저장 중지");
    assert.equal(JSON.parse(await backup(p)).entries[0].cursor, 1);
    await disabled.close();
  } finally {
    server.closeAllConnections();
    await new Promise((ok) => server.close(ok));
  }
  console.log(engine, "simultaneous tabs and denied storage");
}
try {
  for (const w of widths) await basic(w);
  for (const w of widths.filter((w) => [1376, 390].includes(w))) await solve(w);
  await storage();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await rm(temp, { recursive: true, force: true });
}

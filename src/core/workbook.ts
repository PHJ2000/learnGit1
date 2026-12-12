import {
  need,
  size,
  safeText,
  limits,
  LessonError,
  describe,
  pathOf,
  content,
  refName,
  message,
} from "./files";
import { execute, label } from "./commands";
import type { Action } from "./commands";
import { course, lesson, lessons, progress } from "./course";
import type { Lesson } from "./course";
import type { Repo } from "./repository";

export type Answer = { type: "answer"; choice: number };
export type Event = Action | Answer;
export type Frame = { repo: Repo; step: number; answer: number; attempts: number };
export type RecordEntry = { action: Event; result: Frame; output: string; changed: boolean };
export type Walk = { records: RecordEntry[]; cursor: number };
export type Book = { active: string; walks: ReadonlyMap<string, Walk> };
type Saved = { id: string; cursor: number; events: Event[] };
const start = (l: Lesson): Frame => ({ repo: l.initial, step: 0, answer: -1, attempts: 0 });
export const emptyWalk = (): Walk => ({ records: [], cursor: 0 });
export const blankBook = (): Book => ({ active: course[0].id, walks: new Map() });
export const walk = (book: Book, id = book.active) => book.walks.get(id) ?? emptyWalk();
export const frame = (l: Lesson, w: Walk) => (w.cursor ? w.records[w.cursor - 1].result : start(l));
export const current = (book: Book, id = book.active) => frame(lesson(id), walk(book, id));
export const done = (item: Lesson, f: Frame) =>
  !!item.quiz && f.step === item.goals.length && f.answer === item.quiz.answer;
export const display = (task: Lesson, event: Event) =>
  event.type === "answer" ? "확인 문제 · " + task.quiz!.options[event.choice] : label(event);
export function summary(book: Book) {
  const rows = lessons.map((l) => {
    const w = walk(book, l.id),
      v = frame(l, w);
    return {
      id: l.id,
      title: l.title,
      group: l.group,
      step: v.step,
      total: l.goals.length,
      attempts: v.attempts,
      complete: done(l, v),
      actions: w.cursor,
      redo: w.records.length - w.cursor,
    };
  });
  const active = rows.filter((row) => row.total);
  return {
    tasks: active.length,
    completed: active.filter((row) => row.complete).length,
    steps: active.reduce((n, row) => n + row.step, 0),
    total: active.reduce((n, row) => n + row.total, 0),
    rows,
  };
}
function clipped(text: string) {
  if (text.length <= 7000) return text;
  return (
    text.slice(0, 6900).replace(/[\uD800-\uDBFF]$/, "") +
    "\n… 긴 출력은 여기까지 표시합니다. 파일별 변경 보기를 이용하세요."
  );
}
export function act(l: Lesson, prior: Frame, event: Event): RecordEntry {
  if (event.type === "answer") {
    const quiz = l.quiz;
    need(quiz && prior.step === l.goals.length && !done(l, prior), "남은 실습 단계를 먼저 마치세요.");
    need(
      Number.isSafeInteger(event.choice) && event.choice >= 0 && event.choice < quiz.options.length,
      "답을 하나 고르세요.",
    );
    const result = { ...prior, answer: event.choice, attempts: prior.attempts + 1 };
    return {
      action: event,
      result,
      output: done(l, result) ? quiz.explain : "다시 생각해 보세요. 실습 기록에서 변화를 확인할 수 있습니다.",
      changed: false,
    };
  }
  const outcome = execute(prior.repo, event);
  const step = progress(l, prior.step, prior.repo, event, outcome);
  const result = { ...prior, repo: outcome.repo, step };
  return { action: event, result, output: clipped(outcome.output), changed: outcome.changed };
}
export function select(book: Book, id: string): Book {
  lesson(id);
  return id === book.active ? book : { ...book, active: id };
}
function setWalk(book: Book, id: string, w: Walk) {
  const walks = new Map(book.walks);
  if (!w.records.length) walks.delete(id);
  else walks.set(id, w);
  const updated = { ...book, walks };
  need(
    [...walks.values()].reduce((n, x) => n + x.records.length, 0) <= limits.operations,
    "실습 기록이 2,800개를 넘었습니다. 백업한 뒤 오래된 수업을 초기화하세요.",
  );
  return updated;
}
export function undoTo(book: Book, cursor: number) {
  const previous = walk(book);
  need(
    Number.isSafeInteger(cursor) && cursor >= 0 && cursor <= previous.records.length,
    "이동할 수 없는 실습 시점입니다.",
  );
  return setWalk(book, book.active, { ...previous, cursor });
}
export function reset(book: Book) {
  return setWalk(book, book.active, emptyWalk());
}
export function replacePart(book: Book, other: Book, id: string) {
  const result = setWalk(select(book, id), id, walk(other, id));
  encode(result);
  return result;
}
export function stepStart(book: Book) {
  const { step } = current(book);
  if (!step) return 0;
  return walk(book).records.findIndex((x) => x.result.step === step) + 1;
}
export function append(book: Book, event: Event) {
  const original = walk(book),
    l = lesson(book.active);
  need(
    original.cursor < limits.commands,
    "이 수업에 450개까지 기록할 수 있습니다. 백업한 뒤 새로 시작하세요.",
  );
  const review = act(l, frame(l, original), normalizeEvent(event));
  const records = original.records.slice(0, original.cursor);
  records.push(review);
  const next = setWalk(book, book.active, { records, cursor: records.length });
  encode(next);
  return next;
}
function serialize(l: Lesson, w: Walk): Saved {
  return { id: l.id, cursor: w.cursor, events: w.records.map((r) => r.action) };
}
export function encode(book: Book) {
  const entries: Saved[] = [];
  for (const l of lessons) {
    const w = book.walks.get(l.id);
    if (!w) continue;
    const value = serialize(l, w);
    need(
      size(JSON.stringify(value)) <= limits.session,
      "수업 하나에 저장할 수 있는 640,000바이트를 넘었습니다. 작업을 줄이거나 번들로 옮기세요.",
    );
    entries.push(value);
  }
  const s = JSON.stringify({ format: "galpi/1", active: book.active, entries }) + "\n";
  need(size(s) <= limits.all, "보관할 수 있는 전체 실습 기록 6 MiB를 넘었습니다.");
  return s;
}
function row(x: unknown) {
  need(x !== null && typeof x === "object" && !Array.isArray(x), "기록 항목의 형식을 확인하세요.");
  return x as Record<string, unknown>;
}
function shape(data: Record<string, unknown>, keys: string[]) {
  need(
    Object.keys(data).length === keys.length && keys.every((k) => Object.hasOwn(data, k)),
    "기록에 빠지거나 알 수 없는 값이 있습니다.",
  );
}
function text(v: unknown) {
  need(typeof v === "string", "문자열 형식이 필요한 항목이 있습니다.");
  return v;
}
function integer(v: unknown, max: number) {
  need(
    typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max,
    "기록의 순서나 번호를 확인하세요.",
  );
  return v;
}
function normalizeEvent(item: unknown): Event {
  const r = row(item);
  switch (r.type) {
    case "git": {
      shape(r, ["type", "line"]);
      const line = text(r.line);
      need(safeText(line) && line.length <= 280, "명령은 한 줄 280자까지 입력하세요.");
      return { type: "git", line: line.trim().replaceAll("\t", " ") };
    }
    case "edit": {
      shape(r, ["type", "path", "value"]);
      return {
        type: "edit",
        path: pathOf(text(r.path)),
        value: r.value === null ? null : content(text(r.value)),
      };
    }
    case "peer": {
      shape(r, ["type", "branch", "path", "value", "subject"]);
      return {
        type: "peer",
        branch: refName(text(r.branch)),
        path: pathOf(text(r.path)),
        value: content(text(r.value)),
        subject: message(text(r.subject)),
      };
    }
    case "answer":
      shape(r, ["type", "choice"]);
      return { type: "answer", choice: integer(r.choice, 2) };
    default:
      throw new LessonError("지원하지 않는 실습 동작입니다.");
  }
}
export function decode(input: string): Book {
  need(size(input) <= limits.all, "백업은 6 MiB까지 열 수 있습니다.");
  let raw: unknown;
  try {
    raw = JSON.parse(input);
  } catch {
    throw new LessonError("올바른 JSON 파일을 사용하세요.");
  }
  const data = row(raw);
  shape(data, ["format", "active", "entries"]);
  need(
    data.format === "galpi/1" && Array.isArray(data.entries) && data.entries.length <= lessons.length,
    "갈피 1.0 백업 파일을 선택하세요.",
  );
  const active = lesson(text(data.active)).id;
  const walks = new Map<string, Walk>();
  let remaining: number = limits.operations;
  for (const item of data.entries) {
    const entry = row(item);
    shape(entry, ["id", "cursor", "events"]);
    const task = lesson(text(entry.id));
    need(!walks.has(task.id), "한 수업이 두 번 저장됐습니다.");
    need(
      Array.isArray(entry.events) &&
        entry.events.length <= limits.commands &&
        entry.events.length <= remaining,
      "실습 기록 수가 한도를 넘었습니다.",
    );
    const cursor = integer(entry.cursor, entry.events.length);
    remaining -= entry.events.length;
    const actions = entry.events.map(normalizeEvent);
    need(
      size(JSON.stringify({ id: task.id, cursor, events: actions })) <= limits.session,
      "수업의 기록 크기를 확인하세요.",
    );
    let prior = start(task);
    const records: RecordEntry[] = [];
    // Replay even the redo tail. Imported files never supply trusted refs or a grade.
    for (const action of actions) {
      try {
        const next = act(task, prior, action);
        records.push(next);
        prior = next.result;
      } catch (err) {
        throw new LessonError(task.title + " · " + (records.length + 1) + "번째 활동 · " + describe(err));
      }
    }
    walks.set(task.id, { records, cursor });
  }
  const book = { active, walks };
  encode(book);
  return book;
}
// Before suggesting a command, replay the example on a copy. A learner may
// already have changed the branch or staged other files. A recovery point is
// only a cursor move, so the original work remains redoable.
export function advice(book: Book) {
  const l = lesson(book.active),
    w = walk(book);
  const verify = (v: Frame) => {
    const goal = l.goals[v.step];
    if (!goal) return "";
    try {
      if (act(l, v, goal.example).result.step > v.step) return "";
      if (l.id === "select" && v.repo.index.get("README.md") !== l.initial.index.get("README.md"))
        return "README.md까지 등록했습니다. git restore --staged README.md로 안내만 빼고 다시 확인하세요.";
      if (l.id === "snapshot")
        return "주석을 등록하면 다음 커밋에 함께 들어갑니다. 등록 직전으로 돌아가세요.";
      if (l.id === "branch") return "guide 브랜치의 실행 방법과 main의 최초 안내가 모두 필요합니다.";
      if (l.id === "conflict")
        return "두 제목을 같은 줄에 함께 남기세요. 충돌을 풀고 병합 커밋을 만드는 순서도 확인하세요.";
      return "현재 파일이나 이력이 수업의 예시와 달라요. git status로 확인하거나 앞 단계로 돌아가세요.";
    } catch (err) {
      return describe(err);
    }
  };
  const state = frame(l, w);
  const message = verify(state);
  if (!message) return null;
  const entries = [start(l)];
  for (let i = 0; i < w.cursor; i++) {
    const f = w.records[i].result;
    if (f.step === entries.length) entries.push(f);
  }
  for (let step = state.step; step >= 0; step--) {
    const point = entries[step];
    if (!verify(point))
      return { message, step, cursor: step ? w.records.findIndex((row) => row.result === point) + 1 : 0 };
  }
  return { message, step: 0, cursor: 0 };
}

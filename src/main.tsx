import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { describe, LessonError } from "./core/files";
import { append, current, summary, walk, undoTo, select } from "./core/workbook";
import type { Book, Event } from "./core/workbook";
import { lesson, playground } from "./core/course";
import { states, fileState } from "./core/repository";
import { Context } from "./web/context";
import type { Studio, Popup, Tab, Failed, Selected } from "./web/context";
import { vault } from "./web/vault";
import type { Vault } from "./web/vault";
import { Btn, Icon, Brand } from "./web/ui";
import { Editor, CommitForm, Files } from "./web/Files";
import { GraphPanel, GraphDialog, CommitDialog } from "./web/Graph";
import { LessonHeader, Coach, Quiz, Steps, History, Courses } from "./web/Lesson";
import { Commands, Terminal } from "./web/Terminal";
import { Storage, Help, Bundle } from "./web/Storage";

function Modal({ value: v }: { value: Popup }) {
  switch (v.kind) {
    case "help":
      return <Help />;
    case "courses":
      return <Courses />;
    case "steps":
      return <Steps />;
    case "storage":
      return <Storage />;
    case "bundle":
      return <Bundle />;
    case "history":
      return <History />;
    case "edit":
      return <Editor file={v.path} example={v.body} />;
    case "commit":
      return <CommitForm />;
    case "peer":
      return <Editor peer />;
    case "graph":
      return <GraphDialog />;
    case "detail":
      return <CommitDialog commit={v.commit} />;
    case "commands":
      return <Commands />;
    case "quiz":
      return <Quiz />;
  }
}
function defaultFile(b: Book, path?: string): Selected {
  const item = lesson(b.active),
    r = current(b).repo,
    files = states(r);
  const name =
    [path, item.focus].find((k) => files.some((s) => s.path === k)) ??
    files.find((s) => s.pending && !s.hidden)?.path ??
    files[0]?.path ??
    "";
  const state = fileState(r, name);
  return { path: name, mode: state.staged && !state.pending ? "staged" : "work" };
}
function App({ local, subscribe }: { local: Vault; subscribe: (fn: () => void) => void }) {
  const [health, healthOf] = useState(local.status);
  const [book, replace] = useState<Book>(local.initial);
  const [tab, pickTab] = useState<Tab>("console");
  const [line, set] = useState("");
  const [picked, pick] = useState<Selected>(() => defaultFile(book));
  const [modal, popup] = useState<Popup | null>(null);
  const [failure, fail] = useState<Failed | null>(null);
  const [toast, flash] = useState({ label: "", error: false });
  const changed = useRef(false),
    timer = useRef(0),
    unsaved = useRef(false);
  const course = lesson(book.active);
  const state = current(book),
    trail = walk(book);
  const protect = useCallback((active: boolean) => {
    unsaved.current = active;
  }, []);
  const tell = useCallback((label: string, error = false) => {
    window.clearTimeout(timer.current);
    flash({ label, error });
    timer.current = window.setTimeout(() => flash({ label: "", error: false }), error ? 5500 : 2300);
  }, []);
  useEffect(() => {
    function close(e: BeforeUnloadEvent) {
      const { pending, problem } = local.status();
      if (pending || (problem && changed.current) || unsaved.current) {
        local.flush();
        e.preventDefault();
        e.returnValue = true;
      }
    }
    subscribe(() => healthOf(local.status()));
    addEventListener("beforeunload", close);
    return () => removeEventListener("beforeunload", close);
  }, [local, subscribe]);
  useEffect(() => {
    document.title = course.title + " · 갈피";
  }, [course]);
  function sync(next: Book) {
    replace(next);
    local.store(next);
    changed.current = true;
    fail(null);
  }
  function store(next: Book) {
    window.clearTimeout(timer.current);
    flash({ label: "", error: false });
    sync(next);
    set("");
    pick(defaultFile(next));
    pickTab("console");
  }
  function input(value: string, focus = true) {
    set(value);
    if (focus) {
      pickTab("console");
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLInputElement>("#command");
        el?.focus();
        el?.setSelectionRange(value.length, value.length);
      });
    }
  }
  function open(id: string) {
    const next = select(book, id);
    if (book !== next) store(next);
    popup(null);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      if (document.activeElement === document.body || document.activeElement?.closest("nav"))
        document.getElementById("main")?.focus({ preventScroll: true });
    });
  }
  function move(n: number) {
    flash({ label: "", error: false });
    const next = undoTo(book, n);
    sync(next);
    set("");
    pick(defaultFile(next, picked.path));
  }
  function run(e: Event) {
    try {
      const next = append(book, e);
      const now = current(next);
      const row = walk(next).records.at(-1)!;
      sync(next);
      if (e.type === "git") set("");
      if (row.changed && e.type !== "answer") {
        const conflict = now.repo.merging?.conflicts.keys().next().value;
        const path = e.type === "edit" ? e.path : conflict || picked.path;
        pick(defaultFile(next, path));
        if (e.type === "edit") pickTab("code");
      }
      if (now.step > state.step)
        tell(
          now.step === course.goals.length
            ? "마지막 단계 완료 · 확인 문제를 풀어 보세요."
            : now.step + "단계 완료",
        );
      else if (e.type === "edit")
        tell(e.value === null ? "작업 파일을 삭제했습니다." : "작업 파일에 반영했습니다.");
      else if (e.type === "peer") tell("동료가 원격 main에 커밋했습니다.");
    } catch (error) {
      if (e.type === "git")
        fail({
          line: e.line,
          message: error instanceof Error ? error.message : "입력을 확인하세요.",
          tip: error instanceof LessonError ? error.tip : "",
        });
      throw error;
    }
  }
  const context: Studio = {
    book,
    course,
    state,
    trail,
    health,
    popup,
    open,
    tab,
    pickTab,
    picked,
    pick,
    tell,
    move,
    store,
    run,
    line,
    input,
    failure,
    protect,
  };
  const stats = summary(book);
  return (
    <Context.Provider value={context}>
      <a href="#main" className="skip">
        본문으로
      </a>
      <header className="top">
        <div className="bar">
          <div className="brandArea">
            <Brand />
            <span className="tagline">Git 실습실</span>
          </div>
          <nav aria-label="실습 선택">
            <button
              id="courses"
              type="button"
              className="navButton"
              aria-current={course.quiz ? "true" : undefined}
              onClick={() => popup({ kind: "courses" })}
            >
              <Icon name="book" />
              수업 목록{" "}
              <span className="number">
                {stats.completed}/{stats.tasks}
              </span>
              <Icon name="down" size={14} />
            </button>
            <button
              id="free"
              type="button"
              className="navButton"
              aria-current={!course.quiz ? "true" : undefined}
              onClick={() => open(playground.id)}
            >
              <Icon name="terminal" />
              자유 실습
            </button>
          </nav>
          <div className="actions">
            <span className="storage" role="status" id="storage">
              <Icon name={health.problem ? "alert" : health.pending ? "clock" : "drive"} size={16} />
              {health.problem ? "저장 중지" : health.pending ? "저장 중" : "기기 저장"}
            </span>
            <Btn
              id="help"
              icon="help"
              tone="text"
              size={20}
              label="사용법"
              onClick={() => popup({ kind: "help" })}
            />
            <Btn id="save" icon="drive" onClick={() => popup({ kind: "storage" })}>
              보관함
            </Btn>
            <Btn id="bundle" icon="download" tone="primary" onClick={() => popup({ kind: "bundle" })}>
              Git 번들
            </Btn>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {health.problem && (
          <div className="notice" role="alert">
            <Icon name="alert" />
            <span>{health.problem}</span>
            <Btn onClick={() => popup({ kind: "storage" })}>백업</Btn>
          </div>
        )}
        <LessonHeader />
        <div className={"studio tab-" + tab}>
          <Coach />
          <div className="smallTabs" role="group" aria-label="실습 화면">
            {(["code", "console", "graph"] as const).map((k) => (
              <button
                type="button"
                key={k}
                id={"tab-" + k}
                aria-pressed={k === tab}
                onClick={() => pickTab(k)}
              >
                <Icon name={k === "code" ? "folder" : k === "console" ? "terminal" : "branch"} />
                {{ code: "파일", console: "명령창", graph: "이력" }[k]}
              </button>
            ))}
          </div>
          <Files />
          <Terminal />
          <GraphPanel />
        </div>
      </main>
      {modal && <Modal value={modal} key={modal.kind === "detail" ? modal.commit.oid : modal.kind} />}
      <div className={"toast " + (toast.error ? "bad" : "")} role="status" hidden={!toast.label}>
        <Icon name={toast.error ? "alert" : "check"} />
        {toast.label}
      </div>
    </Context.Provider>
  );
}
const el = document.getElementById("root")!;
let update = () => {};
function subscribe(cb: () => void) {
  update = cb;
}
vault(() => update())
  .then((local) => createRoot(el).render(<App subscribe={subscribe} local={local} />))
  .catch((error) => {
    el.textContent = describe(error);
  });

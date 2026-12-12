import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { states, snapshot, fileState, short, ref } from "../core/repository";
import type { FileState } from "../core/repository";
import { lines, diffRows } from "../core/diff";
import { describe, pathOf, size } from "../core/files";
import { edit, issue } from "../core/commands";
import { useStudio } from "./context";
import type { FileMode } from "./context";
import { Btn, Dialog, Icon, Notice, kb } from "./ui";

export function Delta({ before, after, raw = false }: { before?: string; after?: string; raw?: boolean }) {
  if (after === undefined && before === undefined)
    return (
      <div className="empty">
        <p>이 위치에 파일이 없습니다.</p>
      </div>
    );
  const plain = raw || before === after;
  const rows = plain
    ? lines(after ?? "").map((value, i) => ({ side: "both", value, left: 0, right: i + 1 }))
    : diffRows(before ?? "", after ?? "");
  if (!rows.length)
    return (
      <div className="empty">{after === undefined ? "파일을 삭제했습니다." : "내용이 없는 파일입니다."}</div>
    );
  return (
    <div
      className={"delta " + (plain ? "plain" : "changes")}
      tabIndex={0}
      role="region"
      aria-label={plain ? "파일 내용" : "줄별 변경 내용"}
    >
      <div className="sourceCode">
        {rows.map(({ left, right, side, value }, i) => (
          <div key={i} className={"codeRow " + side}>
            {!plain && <span aria-hidden="true">{left || ""}</span>}
            <span aria-hidden="true">{right || ""}</span>
            {!plain && <span className="sign">{side === "insert" ? "+" : side === "remove" ? "−" : ""}</span>}
            <code>{value.replace(/\n$/, "") || " "}</code>
          </div>
        ))}
        {!plain && after !== undefined && after.length > 0 && !after.endsWith("\n") && (
          <small>파일 끝의 줄바꿈 없음</small>
        )}
      </div>
    </div>
  );
}
function stateName(s: FileState) {
  if (s.clash) return "충돌";
  const kind = (flag: string) =>
    flag === "A" || flag === "?"
      ? "추가"
      : flag === "M"
        ? "수정"
        : flag === "D"
          ? "삭제"
          : flag === "!"
            ? "제외"
            : "";
  const words = [
    s.staged ? "등록 " + kind(s.x) : "",
    s.pending ? "작업 " + kind(s.y) : "",
    s.hidden ? "제외" : "",
  ].filter(Boolean);
  return words.join(", ") || "변경 없음";
}
function Flag({ value }: { value: string }) {
  const names: Record<string, string> = {
    A: "새 파일",
    M: "수정",
    D: "삭제",
    "?": "추적 전",
    "!": "제외",
    U: "충돌",
  };
  return (
    <span
      title={names[value]}
      className={"flag " + (value === "?" ? "new" : value === "!" ? "ignored" : value)}
    >
      {value}
    </span>
  );
}
function FileButton({ s }: { s: FileState }) {
  const { picked, pick } = useStudio();
  const text = stateName(s);
  return (
    <button
      type="button"
      title={s.path + " · " + text}
      className="fileButton"
      data-path={s.path}
      aria-current={s.path === picked.path ? "true" : undefined}
      onClick={() => pick({ path: s.path, mode: s.staged && !s.pending ? "staged" : "work" })}
    >
      <Icon name={s.path.endsWith(".py") ? "code" : "file"} size={16} />
      <span className="name">{s.path}</span>
      {s.clash ? (
        <Flag value="U" />
      ) : (
        <>
          {s.staged && (
            <span className="badgeStage" title="등록한 변경">
              <Icon name="check" size={13} />
            </span>
          )}
          {(s.pending || s.hidden) && <Flag value={s.y} />}
        </>
      )}
      <span className="sr">{text}</span>
    </button>
  );
}
const modes: Record<FileMode, string> = { work: "작업 파일", staged: "스테이지", last: "커밋" };
export function Files() {
  const {
    state: { repo: r },
    picked: { path, mode },
    pick,
    popup,
    run,
    tell,
    course,
  } = useStudio();
  const list = states(r);
  const { clash, pending, hidden, staged } = fileState(r, path);
  const visible = list.filter((s) => !s.hidden || s.staged);
  const excluded = list.filter((s) => s.hidden && !s.staged);
  const count = visible.filter((s) => s.staged).length;
  const waiting = visible.filter((s) => s.pending).length;
  const last = snapshot(r).get(path),
    index = r.index.get(path),
    work = r.work.get(path);
  const [plain, raw] = useState(false);
  useEffect(() => raw(false), [mode, path]);
  const after = mode === "staged" ? index : mode === "last" ? last : work;
  const before = mode === "work" ? index : mode === "staged" ? last : undefined;
  const canDiff = mode !== "last" && before !== after && !clash;
  const send = (cmd: string) => {
    try {
      run(issue(cmd));
    } catch (err) {
      tell(describe(err), true);
    }
  };
  const unstager = r.head ? "git restore --staged " : "git rm --cached ";
  const current = path && list.some((s) => s.path === path);
  const editor = () => popup({ kind: "edit", path });
  const fresh = () => popup({ kind: "edit" });
  return (
    <section className="panel workspace">
      <header className="panelTop">
        <h2>
          <Icon name="folder" size={19} />
          작업 공간
        </h2>
        <div className="row">
          {r.initialized && (
            <button
              id="branches"
              type="button"
              className="activeBranch"
              onClick={() => popup({ kind: "graph" })}
            >
              <Icon name="branch" size={15} />
              <span>{ref(r)}</span>
              <Icon name="down" size={14} />
            </button>
          )}
          <Btn id="new-file" tone="text" icon="plus" onClick={fresh}>
            새 파일
          </Btn>
        </div>
      </header>
      <div className="workspaceInner">
        <div className="navigator" role="region" aria-label="파일 선택" tabIndex={0}>
          <div className="fileRows">
            {visible.map((s) => (
              <FileButton key={s.path} s={s} />
            ))}
          </div>
          {excluded.length > 0 && (
            <details open={excluded.some((s) => s.path === path)}>
              <summary>제외한 파일 {excluded.length}</summary>
              {excluded.map((s) => (
                <FileButton key={s.path} s={s} />
              ))}
            </details>
          )}
          {!list.length && <small>아직 파일이 없습니다.</small>}
          <div className="counts">
            <div>
              <i />
              작업 변경 <strong>{waiting}</strong>
            </div>
            <div>
              <i />
              등록한 변경 <strong>{count}</strong>
            </div>
          </div>
        </div>
        {current ? (
          <div className="fileBody">
            <div className="fileTabs">
              <div className="tabs" aria-label="파일 버전" role="group">
                {(Object.keys(modes) as FileMode[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    id={"view-" + k}
                    aria-pressed={mode === k}
                    onClick={() => pick({ path, mode: k })}
                  >
                    {modes[k]}
                    {((k === "work" && pending) || (k === "staged" && staged)) && <i />}
                  </button>
                ))}
              </div>
              <div className="row">
                {canDiff && (
                  <Btn
                    tone="text"
                    id="toggle-lines"
                    icon={plain ? "code" : "view"}
                    label={plain ? "차이 보기" : "본문만 보기"}
                    aria-pressed={plain}
                    onClick={() => raw(!plain)}
                  />
                )}
                <Btn tone="text" id="edit-file" icon="edit" label="작업 파일 편집" onClick={editor} />
              </div>
            </div>
            <Delta key={path + mode} before={before} after={after} raw={!canDiff || plain} />
            <div className="fileFoot">
              <span>
                {clash
                  ? "충돌 해결 필요"
                  : canDiff && !plain
                    ? mode === "work"
                      ? "스테이지와 비교"
                      : "최근 커밋과 비교"
                    : mode === "last"
                      ? r.head
                        ? short(r.head)
                        : "첫 커밋 전"
                      : hidden
                        ? "제외 규칙 적용 중"
                        : after === undefined
                          ? "파일 없음"
                          : path}
              </span>
              <div className="row">
                {mode === "work" && work !== undefined && (
                  <Btn id="open-editor" icon="edit" size={15} tone="text" onClick={editor}>
                    편집
                  </Btn>
                )}
                {r.initialized && mode === "work" && pending && (
                  <Btn icon="plus" id="stage" tone="pale" onClick={() => send("git add " + path)}>
                    등록
                  </Btn>
                )}
                {r.initialized && mode === "staged" && staged && (
                  <Btn id="unstage" icon="minus" tone="pale" onClick={() => send(unstager + path)}>
                    등록 취소
                  </Btn>
                )}
                {mode === "staged" && !!count && (
                  <Btn id="commit-open" icon="git" tone="primary" onClick={() => popup({ kind: "commit" })}>
                    커밋
                  </Btn>
                )}
                {clash && mode === "work" && (
                  <Btn icon="merge" tone="text" onClick={editor}>
                    비교
                  </Btn>
                )}
                {mode === "last" && r.head && (
                  <Btn
                    id="see-tip"
                    icon="history"
                    onClick={() => popup({ kind: "detail", commit: r.commits.get(r.head)! })}
                  >
                    커밋 보기
                  </Btn>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="empty">
            <Icon name="folder" size={28} />
            <p>
              {!r.initialized && r.remote
                ? "저장소를 복제하면 파일이 여기에 나타납니다."
                : list.length
                  ? "파일을 선택하세요."
                  : "첫 파일부터 추가하세요."}
            </p>
            {!list.length && course.id !== "clone" && (
              <Btn icon="plus" onClick={fresh}>
                새 파일
              </Btn>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
export function Editor({ file, example, peer = false }: { file?: string; example?: string; peer?: boolean }) {
  const {
    state: { repo: r },
    run,
    popup,
    protect,
  } = useStudio();
  const [path, name] = useState(file ?? (peer ? "README.md" : ""));
  const current = peer ? snapshot(r, r.peer.get("main") || "") : r.work;
  const original = current.get(path) ?? "";
  const [body, set] = useState(example ?? original);
  const [comment, msg] = useState("동료의 변경");
  const [error, fail] = useState<unknown>();
  const destination = useRef<HTMLTextAreaElement>(null);
  const clash = file && !peer ? r.merging?.conflicts.get(file) : undefined;
  const dirty = body !== original || (!file && !!path && !peer);
  useEffect(() => {
    protect(dirty);
    return () => protect(false);
  }, [dirty, protect]);
  function close() {
    if (!dirty || confirm("작성한 내용을 반영하지 않고 닫을까요?")) popup(null);
  }
  function accept(e?: FormEvent) {
    e?.preventDefault();
    try {
      const clean = pathOf(path);
      if (!file && !peer && current.has(clean))
        throw Error("이미 있는 파일입니다. 목록에서 파일을 골라 편집하세요.");
      run(
        peer
          ? { type: "peer", branch: "main", path: clean, value: body, subject: comment }
          : edit(clean, body),
      );
      popup(null);
    } catch (e) {
      fail(e);
    }
  }
  function remove() {
    if (!file || !confirm("작업 공간에서 " + file + " 파일을 지울까요? 스테이지에는 아직 반영되지 않습니다."))
      return;
    try {
      run(edit(file, null));
      popup(null);
    } catch (e) {
      fail(e);
    }
  }
  return (
    <Dialog title={peer ? "가상 동료의 작업" : file ? "작업 파일 편집" : "새 파일 만들기"} wide close={close}>
      <form className="dialogBody" onSubmit={accept}>
        {peer && <p>동료가 가상 원격 main에서 커밋합니다. 내 파일은 바뀌지 않습니다.</p>}
        {file ? (
          <h3 className="mono">{file}</h3>
        ) : (
          <label>
            파일 이름
            <input
              autoFocus
              id="file-name"
              value={path}
              maxLength={96}
              placeholder="docs/start.md"
              onChange={(e) => {
                name(e.target.value);
                fail(null);
              }}
              required
            />
          </label>
        )}
        {peer && (
          <div className="wrap">
            {[...current.keys()].map((k) => (
              <Btn
                key={k}
                tone="pale"
                onClick={() => {
                  if (body !== original && !confirm("편집 중인 내용을 다른 파일의 원문으로 바꿀까요?"))
                    return;
                  name(k);
                  set(current.get(k)!);
                }}
              >
                {k}
              </Btn>
            ))}
          </div>
        )}
        {clash && (
          <div className="conflictChoice">
            {(
              [
                ["현재 쪽", clash.ours],
                ["합쳐 온 쪽", clash.theirs],
              ] as const
            ).map(([title, source]) => (
              <section key={title}>
                <header>
                  <h3>{title}</h3>
                  {source !== undefined && (
                    <Btn tone="text" onClick={() => set(source)}>
                      이쪽 사용
                    </Btn>
                  )}
                </header>
                <pre>{source ?? "삭제됨"}</pre>
              </section>
            ))}
          </div>
        )}
        {clash && (
          <details className="ancestor">
            <summary>공통 조상 버전</summary>
            <pre>{clash.base ?? "처음 추가한 파일입니다."}</pre>
            <small>git ls-files -u에서 1은 공통 조상, 2는 현재 쪽, 3은 합쳐 온 쪽을 뜻합니다.</small>
          </details>
        )}
        <label>
          {clash ? "최종 내용" : "파일 내용"}
          <textarea
            id="file-content"
            className="mono"
            autoFocus={!!file}
            ref={destination}
            value={body}
            rows={clash ? 6 : 13}
            spellCheck={false}
            onChange={(e) => {
              set(e.target.value);
              fail(null);
            }}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                accept();
              }
            }}
          />
        </label>
        <div className="spread">
          <small>반영 후 등록은 따로 합니다. Ctrl / ⌘ + S</small>
          <small>{kb(size(body))}</small>
        </div>
        {peer && (
          <label>
            동료의 커밋 설명
            <input
              id="peer-message"
              value={comment}
              maxLength={160}
              onChange={(e) => msg(e.target.value)}
              required
            />
          </label>
        )}
        <Notice error={error} />
        <div className="dialogEnd">
          {file && r.work.has(file) && (
            <Btn id="delete-file" tone="text" className="first" icon="trash" onClick={remove}>
              삭제
            </Btn>
          )}
          <Btn onClick={close}>취소</Btn>
          <Btn id="save-file" type="submit" icon="check" tone="primary">
            {peer ? "동료 커밋" : file ? "파일에 반영" : "파일 만들기"}
          </Btn>
        </div>
      </form>
    </Dialog>
  );
}
export function CommitForm() {
  const {
    state: { repo: r },
    run,
    popup,
  } = useStudio();
  const [message, type] = useState("");
  const [error, fail] = useState<unknown>();
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      if (message.includes('"') && message.includes("'")) throw Error("따옴표는 한 종류만 사용하세요.");
      const q = message.includes('"') ? "'" : '"';
      run(issue("git commit -m " + q + message + q));
      popup(null);
    } catch (e) {
      fail(e);
    }
  }
  return (
    <Dialog title="스테이지 커밋">
      <form className="dialogBody" onSubmit={submit}>
        <p>{ref(r)}에 아래 변경을 기록합니다. 등록한 뒤에 추가로 편집한 내용은 작업 공간에 남습니다.</p>
        <ul>
          {states(r)
            .filter((s) => s.staged)
            .map((s) => (
              <li key={s.path}>
                {s.path} · {s.x}
              </li>
            ))}
        </ul>
        <label>
          커밋 설명
          <input
            id="commit-message"
            autoFocus
            value={message}
            maxLength={160}
            required
            onChange={(e) => type(e.target.value)}
          />
        </label>
        <Notice error={error} />
        <div className="dialogEnd">
          <Btn onClick={() => popup(null)}>취소</Btn>
          <Btn tone="primary" id="commit-save" icon="git" type="submit">
            커밋 남기기
          </Btn>
        </div>
      </form>
    </Dialog>
  );
}

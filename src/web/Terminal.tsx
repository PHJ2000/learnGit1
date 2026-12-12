import { useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { issue } from "../core/commands";
import { prompt } from "../core/course";
import { statusReport } from "../core/inspect";
import { display } from "../core/workbook";
import { useStudio } from "./context";
import { Btn, Dialog, Icon } from "./ui";
const catalog = [
  [
    "상태와 차이",
    [
      ["git status", "등록한 변경과 작업 변경을 확인합니다."],
      ["git diff", "스테이지와 작업 파일을 비교합니다."],
      ["git diff --staged", "최근 커밋과 스테이지를 비교합니다."],
      ["git ls-files", "스테이지에 있는 경로를 확인합니다."],
    ],
  ],
  [
    "저장소와 파일",
    [
      ["git init -b main", "현재 실습 폴더를 초기화합니다."],
      ["git add hello.py", "현재 파일 내용을 등록합니다."],
      ["git add .", "모든 변경을 등록합니다. 제외 규칙을 따릅니다."],
      ["git add -u", "이미 추적 중인 파일의 변경만 등록합니다."],
      ["git restore --staged hello.py", "작업 공간을 유지하며 등록을 취소합니다."],
      ["git restore hello.py", "스테이지의 내용으로 작업 파일을 되돌립니다."],
      ["git rm --cached run.log", "파일을 유지하고 추적에서 뺍니다."],
      ["git rm hello.py", "작업 파일을 지우고 삭제를 등록합니다."],
      ["git mv hello.py greet.py", "파일 이름을 바꾸고 등록합니다."],
    ],
  ],
  [
    "커밋과 이력",
    [
      ['git commit -m "인사 추가"', "등록한 변경을 커밋합니다."],
      ["git commit --amend --no-edit", "원래 메시지로 직전 커밋을 대체합니다."],
      ["git log --oneline --all", "모든 참조에서 닿는 이력을 간단히 표시합니다."],
      ["git show HEAD", "현재 커밋의 변경을 확인합니다."],
      ["git show HEAD:hello.py", "특정 시점의 파일을 읽습니다."],
      ["git rev-parse HEAD", "커밋 ID를 확인합니다."],
      ["git tag v1", "현재 커밋에 가벼운 태그를 답니다."],
      ["git revert --no-edit HEAD", "최근 변경을 상쇄하는 커밋을 만듭니다."],
    ],
  ],
  [
    "브랜치와 병합",
    [
      ["git branch -a", "모든 브랜치와 원격 추적 참조를 표시합니다."],
      ["git branch guide", "새 이름을 만들고 현재 위치에 남습니다."],
      ["git switch -c guide", "새 브랜치를 만들고 이동합니다."],
      ["git switch main", "로컬 main으로 이동합니다."],
      ["git switch --detach HEAD~1", "한 단계 전으로 가서 커밋을 직접 가리킵니다."],
      ["git merge guide", "현재 브랜치에 guide를 합칩니다."],
      ["git merge --ff-only guide", "빨리 감기로만 합칩니다."],
      ["git ls-files -u", "병합 중인 경로에 남은 스테이지 번호와 ID를 봅니다."],
      [
        "git show :1:README.md",
        "충돌한 파일에서 공통 조상의 내용을 봅니다. 2는 현재 쪽, 3은 합쳐 온 쪽입니다.",
      ],
      ["git merge --abort", "진행 중인 병합을 취소합니다."],
      ["git branch -d guide", "병합된 브랜치 이름을 정리합니다."],
    ],
  ],
  [
    "가상 원격",
    [
      ["git clone origin", "복제 수업의 가상 원격을 가져옵니다."],
      ["git remote -v", "실습에 연결된 저장소를 확인합니다."],
      ["git fetch origin", "원격 브랜치의 추적 정보를 갱신합니다."],
      ["git merge origin/main", "마지막으로 받은 원격 main을 합칩니다."],
      ["git pull --ff-only origin main", "가져온 뒤 빨리 감기로만 합칩니다."],
      ["git push -u origin guide", "guide를 보내고 업스트림을 설정합니다."],
      ["git push", "현재 브랜치를 연결된 곳으로 보냅니다."],
    ],
  ],
] as const;
export function Terminal() {
  const {
    state: { repo: r },
    course: l,
    trail: w,
    run,
    popup,
    line,
    input,
    failure,
    tab,
  } = useStudio();
  const list = useRef<HTMLDivElement>(null);
  const terminal = useRef<HTMLInputElement>(null);
  const [pointer, remember] = useState(-1);
  const saved = useRef("");
  const commands = w.records
    .slice(0, w.cursor)
    .flatMap((e) => (e.action.type === "git" ? [e.action.line] : []));
  const start = Math.max(w.cursor - 18, 0);
  const history = w.records.slice(start, w.cursor);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
    remember(-1);
  }, [w, failure, tab, l.id]);
  function send(e: FormEvent) {
    e.preventDefault();
    if (!line.trim()) return;
    try {
      run(issue(line));
    } catch {
      /* The rejected command is shown in the terminal. */
    }
    terminal.current?.focus({ preventScroll: true });
  }
  function key(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if ((pointer === -1 && e.key === "ArrowDown") || !commands.length) return;
      e.preventDefault();
      if (pointer === -1) saved.current = line;
      const n = Math.min(commands.length - 1, Math.max(-1, pointer + (e.key === "ArrowUp" ? 1 : -1)));
      input(n < 0 ? saved.current : commands[commands.length - n - 1], false);
      remember(n);
    }
  }
  return (
    <section className="terminal">
      <header className="panelTop">
        <h2>
          <Icon name="terminal" size={19} />
          명령창
        </h2>
        <Btn id="command-list" tone="ghost" icon="book" size={16} onClick={() => popup({ kind: "commands" })}>
          명령 목록
        </Btn>
      </header>
      <div className="consoleBody" ref={list} role="log" aria-label="명령 실행 결과" tabIndex={0}>
        {!start && <p className="hello">이 실습 안에서만 실행됩니다.</p>}
        {!history.length && !failure && (
          <>
            <div className="init">{r.initialized ? statusReport(r, []) : "아직 만든 저장소가 없습니다."}</div>
          </>
        )}
        {history.map(({ action, output }, i) => (
          <div className="event" key={start + i}>
            <div className="eventLine">
              <span>{action.type === "git" ? "$" : "·"}</span>
              <b>{display(l, action)}</b>
            </div>
            {output ? <pre>{output}</pre> : <span className="mutedOutput">표시할 내용이 없습니다.</span>}
          </div>
        ))}
        {failure && (
          <div className="event">
            <div className="eventLine">
              <span>$</span>
              <b>{failure.line}</b>
            </div>
            <pre className="reject">{failure.message}</pre>
            {failure.tip && <pre>{failure.tip}</pre>}
          </div>
        )}
      </div>
      <div className="cmdBody">
        <div className="starter">
          {(r.initialized
            ? ["git status", "git diff", "git log --oneline"]
            : r.remote
              ? ["git clone origin"]
              : ["git init -b main"]
          ).map((c) => (
            <button type="button" key={c} onClick={() => input(c)}>
              {c}
            </button>
          ))}
        </div>
        <form className="cmd" onSubmit={send}>
          <label htmlFor="command" title={prompt(r)} aria-label={"연습 명령 · " + prompt(r)}>
            $
          </label>
          <input
            id="command"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            value={line}
            onKeyDown={key}
            spellCheck={false}
            onChange={(e) => {
              input(e.target.value, false);
              remember(-1);
            }}
            maxLength={280}
            placeholder="git 명령 입력"
          />
          <Btn
            type="submit"
            id="execute"
            tone="primary"
            disabled={!line.trim()}
            icon="next"
            label="명령 실행"
          />
        </form>
      </div>
    </section>
  );
}
export function Commands() {
  const { input, popup } = useStudio();
  const [q, search] = useState("");
  const query = q.trim().toLowerCase();
  const rows = catalog
    .map(([group, items]) => ({
      group,
      options: items.filter((a) => [group, ...a].join(" ").toLowerCase().includes(query)),
    }))
    .filter((row) => row.options.length);
  return (
    <Dialog title="명령 목록">
      <div className="dialogBody">
        <input
          aria-label="명령이나 설명 찾기"
          type="search"
          id="filter-commands"
          placeholder="예시　등록, branch, restore"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <p>선택한 명령은 입력창에 들어갑니다. 파일 이름이나 브랜치를 고친 후 실행하세요.</p>
        {!rows.length && <p>이름이나 기능으로 다시 찾아보세요.</p>}
        {rows.map(({ group, options }) => (
          <section key={group} className="commandGroup">
            <h3>{group}</h3>
            {options.map(([cmd, help]) => (
              <button
                type="button"
                key={cmd}
                onClick={() => {
                  popup(null);
                  input(cmd);
                }}
              >
                <div>
                  <code>{cmd}</code>
                  <small>{help}</small>
                </div>
                <Icon name="next" />
              </button>
            ))}
          </section>
        ))}
      </div>
    </Dialog>
  );
}

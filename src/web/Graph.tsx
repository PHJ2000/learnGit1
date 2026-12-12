import { useEffect, useRef, useState } from "react";
import type { Commit } from "../core/objects";
import { graph } from "../core/graph";
import { names, short, snapshot } from "../core/repository";
import { touched, paths, describe, refName } from "../core/files";
import { issue } from "../core/commands";
import { useStudio } from "./context";
import { Btn, Icon, Dialog, Notice } from "./ui";
import { Delta } from "./Files";

const colors = ["#285ed9", "#ce672d", "#158376", "#a14495", "#6859c7"];
const color = (lane: number) => colors[lane % colors.length];
function MapView() {
  const {
    state: { repo: r },
    popup,
  } = useStudio();
  const data = graph(r);
  const root = useRef<HTMLDivElement>(null);
  const [width, resize] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const grab = () => resize(el.clientWidth);
    const observer = new ResizeObserver(grab);
    observer.observe(el);
    grab();
    return () => observer.disconnect();
  }, [data.nodes.length]);
  useEffect(() => {
    if (!width || !root.current) return;
    const scroll = root.current,
      selected = scroll.querySelector<HTMLElement>("[aria-current=true]");
    if (selected) {
      scroll.scrollLeft = selected.offsetLeft + selected.offsetWidth - scroll.clientWidth + 32;
      scroll.scrollTop = 0;
    }
  }, [r.head, width, data.nodes.length]);
  const step = Math.max(163, Math.min(247, width / Math.max(1, data.nodes.length)));
  const y = (lane: number) => 44 + lane * 104;
  const x = (col: number) => step * (col + 0.5);
  if (!data.nodes.length)
    return (
      <div className="empty">
        <Icon name="branch" size={24} />
        <p>
          {r.initialized
            ? "첫 커밋을 만들면 이곳에 이력이 나타납니다."
            : "저장소를 만들거나 복제한 뒤 이력을 확인하세요."}
        </p>
      </div>
    );
  return (
    <div
      className="graphScroll"
      ref={root}
      role="region"
      tabIndex={0}
      aria-label="커밋 그래프. 각 커밋을 선택하면 변경 내용이 열립니다."
    >
      <div className="chart" style={{ width: data.nodes.length * step, height: y(data.total - 1) + 72 }}>
        <svg width="100%" height="100%" aria-hidden="true">
          {data.edges.map(({ from, to }) => {
            const a = x(from.col),
              b = x(to.col),
              c = y(from.lane),
              d = y(to.lane);
            const edge = Math.min((b - a) * 0.62, 110);
            const same = c === d;
            const start = from.lane < to.lane ? a : Math.max(a, b - edge);
            const end = from.lane < to.lane ? Math.min(a + edge, b) : b;
            const m = (start + end) / 2;
            const path = same
              ? "M" + a + " " + c + "H" + b
              : "M" +
                a +
                " " +
                c +
                "H" +
                start +
                " C" +
                m +
                " " +
                c +
                " " +
                m +
                " " +
                d +
                " " +
                end +
                " " +
                d +
                " H" +
                b;
            return (
              <path
                key={from.col + "-" + to.col}
                d={path}
                stroke={color(Math.max(from.lane, to.lane))}
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
            );
          })}
        </svg>
        {data.nodes.map(({ commit: c, labels, col, lane }) => {
          const here = r.head === c.oid;
          const head = here ? r.branch || "HEAD" : labels[0];
          const others = labels.filter((s) => s !== head && s !== "HEAD");
          const hint = [...labels, c.message, c.oid].join(" · ");
          return (
            <button
              key={c.oid}
              type="button"
              aria-current={here ? "true" : undefined}
              title={hint}
              className={"node " + (here ? "here" : "")}
              style={{ width: step - 6, top: y(lane) - 39, left: col * step + 3 }}
              onClick={() => popup({ kind: "detail", commit: c })}
            >
              <span className="pointers">
                {head && (
                  <span className="pointer">
                    {here && r.branch ? (
                      <>
                        <b>HEAD</b>
                        <Icon name="next" size={12} />
                      </>
                    ) : (
                      <Icon name={head.startsWith("tag:") ? "tag" : "branch"} size={13} />
                    )}
                    <span>{head}</span>
                    {others.length > 0 && <small>+{others.length}</small>}
                  </span>
                )}
              </span>
              <span className="point" style={{ backgroundColor: color(lane) }} />
              <code>{short(c.oid)}</code>
              <strong>{c.message}</strong>
              {others.length > 0 && <span className="sr">{others.join(", ")}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function GraphPanel() {
  const {
    popup,
    state: { repo: r },
  } = useStudio();
  return (
    <section className="panel graphPanel">
      <header className="panelTop">
        <h2>
          <Icon name="git" size={20} />
          커밋 이력 <small>{graph(r).nodes.length}</small>
        </h2>
        <div className="row">
          {r.remote && (
            <Btn id="peer" tone="text" icon="peer" onClick={() => popup({ kind: "peer" })}>
              동료 작업
            </Btn>
          )}
          <Btn id="show-graph" tone="text" icon="expand" onClick={() => popup({ kind: "graph" })}>
            자세히
          </Btn>
        </div>
      </header>
      <MapView />
    </section>
  );
}
export function GraphDialog() {
  const {
    state: { repo: r },
    run,
    popup,
  } = useStudio();
  const [name, rename] = useState("");
  const [error, fail] = useState<unknown>();
  function branch() {
    try {
      run(issue("git switch -c " + refName(name)));
      popup(null);
    } catch (e) {
      fail(e);
    }
  }
  return (
    <Dialog title="브랜치와 커밋" wide>
      <div className="dialogBody">
        <MapView />
        <h3>내 브랜치</h3>
        <div className="branches">
          {[...r.branches].map(([key, id]) => (
            <div key={key}>
              <button
                type="button"
                className="openNode"
                onClick={() => popup({ kind: "detail", commit: r.commits.get(id)! })}
              >
                <Icon name="branch" />
                {key}
                <code>{short(id)}</code>
              </button>
              {key === r.branch ? (
                <b>현재 위치</b>
              ) : (
                <Btn
                  tone="pale"
                  onClick={() => {
                    try {
                      run(issue("git switch " + key));
                      popup(null);
                    } catch (err) {
                      fail(err);
                    }
                  }}
                >
                  이동
                </Btn>
              )}
            </div>
          ))}
          {!r.branches.size && <p>첫 커밋을 남기면 브랜치가 커밋을 가리킵니다.</p>}
        </div>
        <form
          className="newBranch"
          onSubmit={(e) => {
            e.preventDefault();
            branch();
          }}
        >
          <label>
            현재 커밋에서 새 브랜치 만들기
            <input
              id="branch-name"
              value={name}
              disabled={!r.head}
              maxLength={60}
              onChange={(e) => rename(e.target.value)}
              placeholder="feature/guide"
              required
            />
          </label>
          <Btn tone="primary" id="create-branch" icon="plus" type="submit" disabled={!name.trim() || !r.head}>
            생성하고 이동
          </Btn>
        </form>
        <Notice error={error} />
        {r.remote && (
          <>
            <h3>가상 원격 저장소</h3>
            <div className="branches">
              {[...r.peer].map(([key, id]) => (
                <div key={key}>
                  <span>
                    origin의 {key} <code>{short(id)}</code>
                  </span>
                  <span>
                    추적 중인 값 <code>{r.tracking.has(key) ? short(r.tracking.get(key)!) : "미수신"}</code>
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
        <div className="dialogEnd">
          <Btn onClick={() => popup(null)}>닫기</Btn>
          <Btn icon="download" disabled={!r.branch || !r.head} onClick={() => popup({ kind: "bundle" })}>
            번들 만들기
          </Btn>
        </div>
      </div>
    </Dialog>
  );
}
export function CommitDialog({ commit: c }: { commit: Commit }) {
  const {
    popup,
    state: { repo: r },
    tell,
  } = useStudio();
  const before = c.parents.length ? snapshot(r, c.parents[0]) : new Map<string, string>();
  const all = paths(before, c.files),
    changed = touched(before, c.files);
  const [path, select] = useState(changed[0] || all[0]);
  return (
    <Dialog wide title={"커밋 " + short(c.oid)}>
      <div className="dialogBody">
        <h3>{c.message}</h3>
        <div className="wrap">
          <code className="oid">{c.oid}</code>
          <Btn
            tone="text"
            icon="copy"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(c.oid);
                tell("커밋 ID를 복사했습니다.");
              } catch (e) {
                tell(describe(e), true);
              }
            }}
          >
            복사
          </Btn>
        </div>
        <div className="wrap">
          {names(r, c.oid).map((n) => (
            <span className="reference" key={n}>
              {n}
            </span>
          ))}
          <small>작성자 · {c.by === "learner" ? "실습자" : "동료"}</small>
        </div>
        <div className="wrap">
          <small>부모 커밋</small>
          {c.parents.length
            ? c.parents.map((id) => (
                <Btn
                  tone="text"
                  icon="git"
                  key={id}
                  onClick={() => popup({ kind: "detail", commit: r.commits.get(id)! })}
                >
                  {short(id)}
                </Btn>
              ))
            : "없음"}
        </div>
        {all.length > 0 && (
          <>
            <label>
              파일 · {changed.length}개 변경 {c.parents.length > 1 && "(첫 부모와 비교)"}
              <select value={path} onChange={(e) => select(e.target.value)}>
                {all.map((k) => (
                  <option key={k} value={k}>
                    {k}
                    {changed.includes(k) ? " · 변경" : ""}
                  </option>
                ))}
              </select>
            </label>
            <Delta before={before.get(path)} after={c.files.get(path)} />
          </>
        )}
        <div className="dialogEnd">
          <Btn icon="branch" onClick={() => popup({ kind: "graph" })}>
            전체 그래프
          </Btn>
          <Btn tone="primary" onClick={() => popup(null)}>
            닫기
          </Btn>
        </div>
      </div>
    </Dialog>
  );
}

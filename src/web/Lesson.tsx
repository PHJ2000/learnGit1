import { useEffect, useMemo, useState } from "react";
import { course as classes, groups, playground } from "../core/course";
import type { Lesson } from "../core/course";
import { current, done, advice, summary, stepStart, walk, display, reset } from "../core/workbook";
import { useStudio } from "./context";
import { Btn, Dialog, Icon, Notice } from "./ui";

const number = (item: Lesson) => String(classes.indexOf(item) + 1).padStart(2, "0");
export function LessonHeader() {
  const { course: l, state, trail, move, popup } = useStudio();
  const playing = !l.quiz;
  return (
    <div className="lessonHeading">
      <div>
        <div className="crumb">
          <span>{playing ? "자유 실습" : "수업 " + number(l)}</span>
          {!playing && (
            <>
              <i />
              {l.group}
              <i />
              {l.minutes}분
            </>
          )}
          {done(l, state) && (
            <span className="pass">
              <Icon name="check" size={14} />
              완료
            </span>
          )}
        </div>
        <h1>{playing ? "나만의 연습 저장소" : l.title}</h1>
        <p>{l.intro}</p>
      </div>
      <div className="controls">
        <Btn
          id="undo"
          icon="undo"
          label="한 단계 되돌리기"
          disabled={trail.cursor === 0}
          onClick={() => move(trail.cursor - 1)}
        />
        <Btn
          id="redo"
          icon="redo"
          label="다시 실행"
          disabled={trail.cursor === trail.records.length}
          onClick={() => move(trail.cursor + 1)}
        />
        <Btn id="history" icon="history" label="실습 기록" onClick={() => popup({ kind: "history" })}>
          실습 기록
        </Btn>
      </div>
    </div>
  );
}
export function Coach() {
  const { book, course: l, state, move, popup, input, open, trail } = useStudio();
  const [hint, show] = useState(false);
  const rescue = useMemo(() => (hint ? advice(book) : null), [book, hint]);
  const goal = l.goals[state.step];
  const all = l.goals.length;
  const prev = stepStart(book);
  const next = classes[classes.indexOf(l) + 1];
  useEffect(() => show(false), [l.id, state.step]);
  if (!l.quiz)
    return (
      <section className="panel coach freeCoach">
        <h2>
          <Icon name="branch" />
          자유 실습
        </h2>
        <p>수업 기록은 따로 보관합니다. 명령 목록에서 예제를 고르거나 파일을 추가해 보세요.</p>
        <div className="wrap">
          <Btn tone="pale" id="free-list" icon="list" onClick={() => popup({ kind: "commands" })}>
            명령 목록
          </Btn>
          <Btn tone="pale" icon="download" onClick={() => popup({ kind: "bundle" })}>
            Git 번들
          </Btn>
        </div>
      </section>
    );
  if (!goal) {
    const solved = done(l, state);
    return (
      <section className="panel coach finished">
        <div className="taskCaption">
          <Icon name={solved ? "check" : "lesson"} />
          {solved ? "수업 완료" : "모든 단계 완료"}
        </div>
        <h2>{solved ? "잘 마쳤습니다" : l.quiz.ask}</h2>
        {solved && <p>{l.quiz.explain}</p>}
        <div className="wrap">
          <Btn tone="text" onClick={() => popup({ kind: "steps" })}>
            단계 복습
          </Btn>
          {solved ? (
            <Btn
              id="next-lesson"
              tone="primary"
              after="next"
              onClick={() => (next ? open(next.id) : popup({ kind: "courses" }))}
            >
              {next ? "다음 수업" : "전체 진도"}
            </Btn>
          ) : (
            <Btn id="open-quiz" tone="primary" after="next" onClick={() => popup({ kind: "quiz" })}>
              확인 문제 풀기
            </Btn>
          )}
        </div>
      </section>
    );
  }
  function tryIt() {
    if (goal.example.type === "git") input(goal.example.line);
    else if (goal.example.type === "edit")
      popup({ kind: "edit", path: goal.example.path, body: goal.example.value ?? "" });
  }
  const important = l === classes[0] && state.step === 0;
  const command = goal.example.type === "git";
  return (
    <section className="panel coach">
      <header>
        <button type="button" id="all-steps" className="taskCaption" onClick={() => popup({ kind: "steps" })}>
          <Icon name="list" size={16} />
          단계 {state.step + 1} / {all}
          <Icon name="down" size={14} />
        </button>
        <div className="gauge" aria-hidden="true">
          {l.goals.map((_, i) => (
            <i key={i} className={i < state.step ? "full" : i === state.step ? "here" : ""} />
          ))}
        </div>
      </header>
      <h2 id="goal" aria-live="polite">
        {goal.title}
      </h2>
      <p>{goal.why}</p>
      {important && (
        <div className="initialTip">
          <code>git status</code>
          <Btn id="try-command" tone="pale" size={15} icon="terminal" onClick={tryIt}>
            명령 넣기
          </Btn>
        </div>
      )}
      {!important && (
        <div className="wrap">
          <Btn id="hint" tone="text" icon="bulb" aria-expanded={hint} onClick={() => show(!hint)}>
            {hint ? "힌트 닫기" : "힌트 보기"}
          </Btn>
          {goal.example.type === "edit" && (
            <Btn
              id="lesson-edit"
              icon="edit"
              tone="pale"
              onClick={() => {
                if (goal.example.type === "edit") popup({ kind: "edit", path: goal.example.path });
              }}
            >
              직접 편집
            </Btn>
          )}
          {prev < trail.cursor && (
            <Btn tone="text" icon="undo" id="retry-goal" onClick={() => move(prev)}>
              이 단계 처음으로
            </Btn>
          )}
        </div>
      )}
      {hint && !important && rescue && (
        <div className="hintBox rescue" role="status">
          <span>{rescue.message}</span>
          <Btn
            tone="pale"
            id="rescue"
            icon="undo"
            onClick={() => {
              show(false);
              move(rescue.cursor);
            }}
          >
            {rescue.step + 1}단계로 돌아가기
          </Btn>
          <small>새 활동을 하기 전까지 다시 실행할 수 있습니다.</small>
        </div>
      )}
      {hint && !important && !rescue && (
        <div className="hintBox">
          {goal.example.type === "git" ? (
            <code>{goal.example.line}</code>
          ) : (
            <span>예시 내용을 열고, 반영하기 전에 직접 수정할 수 있습니다.</span>
          )}
          <Btn id="try-command" tone="pale" icon={command ? "terminal" : "edit"} onClick={tryIt}>
            {command ? "명령 넣기" : "예시로 편집"}
          </Btn>
        </div>
      )}
    </section>
  );
}
export function Courses() {
  const { open, book, course: l } = useStudio();
  const stats = summary(book);
  return (
    <Dialog title="수업 목록" wide>
      <div className="dialogBody">
        <div className="spread courseIntro">
          <div>
            <h3>
              {stats.tasks}개 수업 중 {stats.completed}개 완료
            </h3>
            <p>
              총 {stats.total}단계 중 {stats.steps}단계를 마쳤습니다. 각 수업에서 멈춘 위치부터 이어서
              진행합니다.
            </p>
          </div>
          <Btn id="play-course" tone="pale" icon="terminal" onClick={() => open(playground.id)}>
            자유 실습
          </Btn>
        </div>
        {groups.map((g) => (
          <section key={g}>
            <h3>{g}</h3>
            <div className="lessons">
              {classes
                .filter((t) => t.group === g)
                .map((t) => {
                  const f = current(book, t.id);
                  const complete = done(t, f);
                  return (
                    <button
                      type="button"
                      data-task={t.id}
                      key={t.id}
                      aria-current={t === l ? "true" : undefined}
                      className={complete ? "finished" : ""}
                      onClick={() => open(t.id)}
                    >
                      <span className="lessonNo">
                        {complete ? <Icon name="check" size={17} /> : number(t)}
                      </span>
                      <div>
                        <b>{t.title}</b>
                        <small>
                          {t.minutes}분　·　{complete ? "완료" : f.step + "/" + t.goals.length + "단계"}
                        </small>
                      </div>
                      <Icon name="right" />
                    </button>
                  );
                })}
            </div>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
export function Steps() {
  const { course: l, state, popup, trail, move } = useStudio();
  return (
    <Dialog title={l.title}>
      <div className="dialogBody">
        <p>{l.intro}</p>
        {state.step > 0 && (
          <p>단계를 다시 연 뒤 새 활동을 하면 이후 기록이 바뀝니다. 복습만 하려면 아래 설명을 읽어 보세요.</p>
        )}
        <ol className="steps">
          {l.goals.map((g, i) => (
            <li key={i} aria-current={i === state.step ? "step" : undefined}>
              <span>{i < state.step ? "✓" : i + 1}</span>
              <div>
                <h3>{g.title}</h3>
                <p>{g.why}</p>
                {i < state.step && (
                  <div className="wrap">
                    <code>{display(l, g.example)}</code>
                    <Btn
                      id={"rewind-" + i}
                      tone="text"
                      icon="undo"
                      onClick={() => {
                        move(i === 0 ? 0 : trail.records.findIndex((row) => row.result.step === i) + 1);
                        popup(null);
                      }}
                    >
                      {i + 1}단계 다시 열기
                    </Btn>
                  </div>
                )}
              </div>
            </li>
          ))}
          {l.quiz && (
            <li>
              <span>{done(l, state) ? "✓" : "?"}</span>
              <div>
                <h3>확인 문제</h3>
                <p>{l.quiz.ask}</p>
              </div>
            </li>
          )}
        </ol>
        <div className="dialogEnd">
          <Btn onClick={() => popup({ kind: "courses" })}>수업 목록</Btn>
          <Btn tone="primary" onClick={() => popup(null)}>
            실습으로
          </Btn>
        </div>
      </div>
    </Dialog>
  );
}
export function Quiz() {
  const { course: l, state, run, popup } = useStudio();
  const quiz = l.quiz!;
  const [error, fail] = useState<unknown>();
  const ok = done(l, state);
  const next = classes[classes.indexOf(l) + 1];
  const { open } = useStudio();
  return (
    <Dialog title="확인 문제">
      <div className="dialogBody">
        <h3>{quiz.ask}</h3>
        <div className="answers">
          {quiz.options.map((s, i) => (
            <button
              type="button"
              key={i}
              id={"choice-" + i}
              className={state.answer === i ? (ok ? "correct" : "wrong") : ""}
              disabled={ok}
              onClick={() => {
                try {
                  run({ type: "answer", choice: i });
                } catch (e) {
                  fail(e);
                }
              }}
            >
              <span>{i + 1}</span>
              {s}
              {state.answer === i && <Icon name={ok ? "check" : "cross"} />}
            </button>
          ))}
        </div>
        {state.attempts > 0 && (
          <p className={"answerText " + (ok ? "success" : "")} role="status">
            {ok
              ? quiz.explain
              : "다른 답을 골라 보세요. 실습 기록으로 돌아가 무엇이 변했는지 확인해도 좋습니다."}
          </p>
        )}
        <Notice error={error} />
        <div className="dialogEnd">
          <Btn id="return" onClick={() => popup(null)}>
            실습으로
          </Btn>
          {ok && (
            <Btn
              id="go-next"
              tone="primary"
              after="next"
              onClick={() => (next ? open(next.id) : popup({ kind: "courses" }))}
            >
              {next ? "다음 수업" : "전체 진도"}
            </Btn>
          )}
        </div>
      </div>
    </Dialog>
  );
}
export function History() {
  const { book, course: l, move, store, popup } = useStudio();
  const w = walk(book);
  function go(n: number) {
    move(n);
    popup(null);
  }
  function clear() {
    if (!confirm("이번 실습의 기록과 파일을 처음 상태로 되돌릴까요? 다른 수업은 그대로 유지됩니다.")) return;
    store(reset(book));
    popup(null);
  }
  return (
    <Dialog title="실습 기록">
      <div className="dialogBody">
        <p>
          돌아갈 시점을 선택하세요. 돌아간 뒤 새 활동을 기록하면 그 뒤의 활동은 사라집니다. 실습에서만
          제공하는 기능입니다.
        </p>
        <div className="events">
          <button type="button" onClick={() => go(0)} aria-current={w.cursor === 0 ? "true" : undefined}>
            <span>0</span>처음으로
          </button>
          {w.records.map((entry, i) => (
            <button
              type="button"
              key={i}
              onClick={() => go(i + 1)}
              aria-current={w.cursor === i + 1 ? "true" : undefined}
            >
              <span>{i + 1}</span>
              <code>{display(l, entry.action)}</code>
              {i + 1 === w.cursor && <Icon name="check" />}
            </button>
          ))}
        </div>
        <div className="dialogEnd">
          <Btn id="reset" icon="refresh" tone="text" className="first" onClick={clear}>
            초기화
          </Btn>
          <Btn onClick={() => popup({ kind: "storage" })}>백업</Btn>
          <Btn tone="primary" onClick={() => popup(null)}>
            닫기
          </Btn>
        </div>
      </div>
    </Dialog>
  );
}

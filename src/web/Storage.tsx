import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { Book } from "../core/workbook";
import { decode, encode, summary, replacePart, walk } from "../core/workbook";
import { limits, need, LessonError, size } from "../core/files";
import { checkoutInfo, report } from "../core/export";
import { bundle, short } from "../core/repository";
import { lesson } from "../core/course";
import { useStudio } from "./context";
import { Dialog, Btn, Notice, download, kb } from "./ui";
declare const __NOTICES__: string;
const date = () => new Date().toISOString().slice(0, 10);
export function Storage() {
  const { book, health, popup, store } = useStudio();
  const json = encode(book),
    stats = summary(book);
  const file = useRef<HTMLInputElement>(null);
  const [chosen, select] = useState<Book | null>(null);
  const [id, pick] = useState("");
  const [history, include] = useState(false);
  const [error, fail] = useState<unknown>();
  const [busy, wait] = useState(false);
  async function read(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    wait(true);
    select(null);
    fail(null);
    pick("");
    try {
      need(f.size <= limits.all, "백업 파일은 6 MiB까지 읽을 수 있습니다.");
      const bytes = await f.arrayBuffer();
      let text;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch {
        throw new LessonError("UTF-8로 저장된 JSON 파일을 선택하세요.");
      }
      const out = decode(text);
      select(out);
      if (out.walks.has(book.active)) pick(book.active);
      else if (out.walks.size) pick([...out.walks.keys()][0]);
    } catch (err) {
      fail(err);
    } finally {
      wait(false);
    }
  }
  function restore() {
    if (!chosen) return;
    try {
      const affected = id ? lesson(id).title + " 실습의" : "보관함 전체의";
      if (
        !confirm(
          affected + " 파일과 기록을 백업 내용으로 교체할까요? 지금 상태가 필요하면 먼저 백업을 받으세요.",
        )
      )
        return;
      store(id ? replacePart(book, chosen, id) : chosen);
      popup(null);
    } catch (err) {
      fail(err);
    }
  }
  const backup = () => download("galpi-" + date() + ".galpi.json", json);
  return (
    <Dialog title="보관함">
      <div className="dialogBody">
        <h3>실습 백업</h3>
        <p>
          완료한 수업 {stats.completed}개 · 기록 {kb(size(json))} / 6 MiB
        </p>
        {health.problem && <p className="notice">{health.problem}</p>}
        <p>
          브라우저와 폴더를 바꾸기 전에 JSON을 받아 두세요. 모든 수업, 자유 실습, 명령과 파일 본문, 되돌린
          뒤의 기록이 평문으로 저장됩니다.
        </p>
        <div className="wrap">
          <Btn tone="primary" icon="download" id="download-json" onClick={backup}>
            전체 백업
          </Btn>
          <Btn icon="upload" id="choose-backup" disabled={busy} onClick={() => file.current?.click()}>
            {busy ? "확인 중" : "백업 열기"}
          </Btn>
          <input type="file" accept=".json" hidden id="restore-input" ref={file} onChange={read} />
        </div>
        <Notice error={error} />
        {chosen && (
          <section className="restorePanel">
            <h3>백업 확인 · {summary(chosen).completed}개 수업 완료</h3>
            <p>수업을 하나 선택하면 나머지 수업과 기록은 그대로 유지됩니다.</p>
            <label>
              복원할 범위
              <select value={id} id="restore-scope" onChange={(e) => pick(e.target.value)}>
                {[...chosen.walks.keys()].map((key) => (
                  <option key={key} value={key}>
                    {lesson(key).title} · 활동 {walk(chosen, key).cursor}개
                  </option>
                ))}
                <option value="">전체 교체 · 현재 파일과 진도 삭제</option>
              </select>
            </label>
            <div className="wrap">
              <Btn id="restore" tone="danger" icon="history" onClick={restore}>
                {id ? "이 실습 교체" : "전체 교체"}
              </Btn>
              <Btn onClick={() => select(null)}>취소</Btn>
            </div>
          </section>
        )}
        <hr />
        <h3>복습용 학습 기록</h3>
        <p>A4용 HTML 요약에는 수업별 진도와 확인 문제 시도 횟수가 들어갑니다.</p>
        <label className="check">
          <input
            type="checkbox"
            id="include-history"
            checked={history}
            onChange={(e) => include(e.target.checked)}
          />
          명령, 파일 이름과 확인 문제 응답 포함
        </label>
        <div className="wrap">
          <Btn
            id="report"
            icon="download"
            onClick={() => download("galpi-report-" + date() + ".html", report(book, history), "text/html")}
          >
            학습 기록
          </Btn>
        </div>
        <hr />
        <h3>실제 Git으로 옮기기</h3>
        <p>이 실습에서 만든 커밋과 브랜치를 한 파일에 담습니다.</p>
        <div className="wrap">
          <Btn id="to-bundle" icon="branch" tone="pale" onClick={() => popup({ kind: "bundle" })}>
            번들 확인
          </Btn>
        </div>
      </div>
    </Dialog>
  );
}
export function Bundle() {
  const {
    state: { repo: r },
    course: l,
    popup,
  } = useStudio();
  const [error, fail] = useState<unknown>();
  const details = checkoutInfo(r);
  const name = "galpi-" + l.id;
  function exportBundle() {
    try {
      download(name + ".bundle", bundle(r), "application/octet-stream");
    } catch (err) {
      fail(err);
    }
  }
  return (
    <Dialog title="Git 번들로 내보내기">
      <div className="dialogBody">
        <h3>{l.title}</h3>
        <p>
          현재 실습의 로컬 브랜치 {r.branches.size}개, 태그 {r.tags.size}개, 연결된 커밋 {details.commits}개를
          담습니다. 가상 동료 쪽에만 있는 기록은 제외합니다.
        </p>
        {!r.head ? (
          <p className="notice">먼저 커밋을 만드세요.</p>
        ) : !r.branch ? (
          <p className="notice">분리된 HEAD입니다. git switch -c 새이름으로 먼저 보관하세요.</p>
        ) : (
          details.dirty && (
            <p className="notice">
              아직 커밋하지 않은 변경은 번들에서 빠집니다. 실습을 전부 옮기려면 JSON 백업을 이용하세요.
            </p>
          )
        )}
        <div className="branches">
          {details.refs.map((x) => (
            <div key={x.name}>
              <span>{x.name}</span>
              <code>{short(x.id)}</code>
            </div>
          ))}
        </div>
        <details>
          <summary>이력에 들어 있는 경로 {details.paths.length}개</summary>
          <ul>
            {details.paths.map((k) => (
              <li key={k}>
                <code>{k}</code>
              </li>
            ))}
          </ul>
        </details>
        <p>
          나중에 삭제한 파일도 이전 커밋에 남습니다. 공유 전에 민감한 내용이 없는지 확인하세요. 실습 작성자는
          가상 이름이며 시간은 연습용입니다.
        </p>
        {r.head && r.branch && (
          <>
            <h3>새 폴더에서 열기</h3>
            <p>Git이 설치된 컴퓨터에서 파일이 있는 폴더로 이동합니다. 받는 폴더는 비어 있어야 합니다.</p>
            <pre className="example">
              {"git clone -b " +
                r.branch +
                " " +
                name +
                ".bundle " +
                name +
                "\ncd " +
                name +
                "\ngit log --graph --all --oneline"}
            </pre>
            <small>
              복제한 폴더의 origin은 이 번들 파일입니다. 이 파일로 push할 수 없습니다. 신뢰하는 코드만
              실행하세요.
            </small>
          </>
        )}
        <Notice error={error} />
        <div className="dialogEnd">
          <Btn icon="drive" tone="text" onClick={() => popup({ kind: "storage" })}>
            보관함
          </Btn>
          <Btn
            icon="download"
            tone="primary"
            id="save-bundle"
            disabled={!r.head || !r.branch}
            onClick={exportBundle}
          >
            번들 받기
          </Btn>
        </div>
      </div>
    </Dialog>
  );
}
export function Help() {
  const { popup } = useStudio();
  return (
    <Dialog title="갈피 사용법">
      <div className="dialogBody">
        <h3>파일을 기록하는 세 곳</h3>
        <p>
          <b>작업 파일</b>은 직접 편집하는 곳입니다. <b>스테이지</b>에 등록한 내용이 다음 <b>커밋</b>에
          담깁니다. 파일의 세 탭에서 버전을 비교하세요. +는 새 줄, −는 지워진 줄입니다.
        </p>
        <p>
          명령창에서 git status를 실행합니다. 경로 앞 두 칸 중 왼쪽은 등록한 변경, 오른쪽은 작업 변경입니다.
          M은 수정, A는 추가, D는 삭제, ??는 추적 전, !!는 제외, UU는 양쪽 수정 충돌입니다.
        </p>
        <h3>막힌 단계가 있으면</h3>
        <p>
          힌트를 열어 명령을 넣고 Enter를 누르세요. 화살표 위·아래로 최근 명령을 고릅니다. 파일 편집은 Ctrl
          또는 ⌘와 S를 함께 눌러 반영합니다. 실습 기록에서 이전 시점으로 돌아갈 수 있습니다.
        </p>
        <h3>보관과 복원</h3>
        <p>
          이 브라우저의 IndexedDB에 저장하며 다른 기기와 동기화하지 않습니다. 파일을 옮기거나 업데이트하기
          전에 전체 JSON을 내려받으세요. 두 탭의 저장이 겹치면 현재 탭을 먼저 백업하고 새로고침한 뒤 수업을
          골라 교체하세요.
        </p>
        <details>
          <summary>실습과 실제 Git의 차이</summary>
          <p>
            가상 저장소에서 명령 목록의 일부 문법을 연습합니다. 주소, 계정, 키를 입력하지 마세요. 셸, 외부
            프로그램, 파일 내용은 실행하지 않습니다. 네트워크에는 연결하지 않습니다.
          </p>
          <p>
            파일은 한글·영문·숫자 중심의 이름과 짧은 UTF-8 본문을 지원합니다. 줄 단위 병합과 제외 규칙, 출력
            문구는 Git과 차이가 있습니다. 복잡한 이동이나 충돌은 별도 저장소에서 실제 Git으로 확인하세요.
          </p>
        </details>
        <details>
          <summary>갈피 1.0 · 외부 구성 요소</summary>
          <pre className="example">{__NOTICES__}</pre>
        </details>
        <div className="dialogEnd">
          <Btn onClick={() => popup({ kind: "commands" })}>명령 목록</Btn>
          <Btn tone="primary" onClick={() => popup(null)}>
            돌아가기
          </Btn>
        </div>
      </div>
    </Dialog>
  );
}

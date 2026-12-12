import { reachable, short, names, statusLines, ref, exportRefs } from "./repository";
import type { Repo } from "./repository";
import { course, lesson } from "./course";
import { current, summary, walk, display } from "./workbook";
import type { Book } from "./workbook";
export function checkoutInfo(r: Repo) {
  const refs = exportRefs(r);
  const all = reachable(r, [...refs.values()]);
  const files = new Set<string>();
  for (const c of all) for (const name of c.files.keys()) files.add(name);
  return {
    commits: all.length,
    paths: [...files].sort(),
    refs: [...refs.entries()].map(([name, id]) => ({ name, id })),
    dirty: !!statusLines(r).length || !!r.merging,
  };
}
export function detail(book: Book) {
  const l = lesson(book.active);
  const f = current(book),
    r = f.repo;
  return {
    id: l.id,
    title: l.title,
    step: f.step,
    goal: l.goals[f.step]?.title ?? (f.answer !== l.quiz?.answer ? l.quiz?.ask : null),
    initialized: r.initialized,
    branch: r.branch,
    head: r.head,
    branches: Object.fromEntries(r.branches),
    tags: Object.fromEntries(r.tags),
    tracking: Object.fromEntries(r.tracking),
    origin: r.remote ? Object.fromEntries(r.peer) : null,
    status: statusLines(r, true),
    unmerged: [...(r.merging?.conflicts.keys() ?? [])],
    log: reachable(r).map((c) => ({
      id: c.oid,
      message: c.message,
      parents: c.parents,
      refs: names(r, c.oid),
    })),
  };
}
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export function report(book: Book, includeActions = false) {
  const stats = summary(book),
    rowMap = new Map(stats.rows.map((r) => [r.id, r]));
  const rows = course.map((l, i) => {
    const d = rowMap.get(l.id)!;
    const mode = d.complete ? "완료" : d.step === d.total ? "확인 문제" : d.actions ? "진행 중" : "시작 전";
    return `<tr><td>${i + 1}</td><td>${l.group}</td><th scope="row">${l.title}</th><td>${d.step} / ${d.total}</td><td>${d.attempts}회</td><td class="${d.complete ? "ok" : ""}">${mode}</td></tr>`;
  });
  const pages = includeActions
    ? stats.rows
        .filter((r) => r.actions)
        .map((row) => {
          const l = lesson(row.id);
          const v = walk(book, l.id),
            latest = current(book, l.id),
            s = latest.repo;
          const logs = v.records.slice(0, v.cursor).map((e, i) => {
            const before = i ? v.records[i - 1].result.step : 0;
            const step = before < e.result.step ? l.goals[before].title : "";
            return `<tr><td>${i + 1}</td><th scope="row"><code>${escape(display(l, e.action))}</code>${step ? "<small>" + step + "</small>" : ""}</th><td>${escape(ref(e.result.repo))}</td><td>${short(e.result.repo.head) || "—"}</td></tr>`;
          });
          return `<section><h2>${l.title}</h2><p>${l.intro}</p>
      <table><thead><tr><th>순서</th><th>활동</th><th>현재 위치</th><th>HEAD</th></tr></thead><tbody>${logs.join("")}</tbody></table>
      <p>로컬 브랜치 ${s.branches.size}개　·　현재 이력 ${reachable(s).length}개</p>
      ${l.quiz && latest.attempts ? "<aside><b>" + l.quiz.ask + "</b><p>" + l.quiz.explain + "</p></aside>" : ""}</section>`;
        })
    : [];
  return `<!doctype html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'">
<title>갈피 · Git 실습 기록</title>
<style>
*{box-sizing:border-box}html{font:16px/1.55 system-ui,'Malgun Gothic',sans-serif;background:#eff3f8;color:#1b2c45;overflow-wrap:anywhere}body{max-width:975px;margin:32px auto;padding:clamp(1rem,6vw,4rem);background:#fff}header{font-weight:700;letter-spacing:.06em;color:#2352c2;padding-bottom:.7em;border-bottom:2px solid}
h1{font-size:1.9em;letter-spacing:-.05em;margin:.55em 0 .15em}h2{font-size:1.38em}p{margin:.45em 0}table{width:100%;border-collapse:collapse;font-size:.89em;text-align:left;margin:1.4em 0}td,th{padding:.66em .52em;vertical-align:top;border-bottom:1px solid #d7e1ee}thead{color:#324a70;background:#eaf0fb;display:table-header-group}td:first-child{color:#5a6e8e}td:last-child{text-align:right}.ok{font-weight:bold;color:#106450}
tr,aside{break-inside:avoid}small{display:block;color:#2b579b;margin-top:.22em}aside{border-left:3px solid #275fce;background:#eff4fd;padding:.8em 1.1em}footer{margin-top:2em;color:#566986;font-size:.85em}section{margin-top:3.2em}
@media(max-width:620px){html{font-size:13px}body{margin:0}td,th{padding:.5em .26em}td:nth-child(2):not(:last-child){max-width:5em}main>table td:nth-child(2),main>table th:nth-child(2){display:none}}
@page{size:A4;margin:16mm}
@media print{html{background:white;font-size:10pt;print-color-adjust:exact}body{max-width:none;margin:0;padding:0}section{margin:0;break-before:page}th,td{padding:.55em}h2{break-after:avoid}}
</style></head><body><header>갈피　/　GIT 실습 기록</header>
<main><h1>수업 ${stats.completed} / ${stats.tasks} 완료</h1>
<p>총 ${stats.total}단계 중 ${stats.steps}단계를 마쳤습니다. 각 수업은 마지막 확인 문제까지 맞히면 완료됩니다.</p>
<table><thead><tr><th>순서</th><th>과정</th><th>수업</th><th>단계</th><th>응답</th><th>상태</th></tr></thead><tbody>${rows.join("")}</tbody></table>
<p>자유 실습에서 ${rowMap.get("play")!.actions}개 활동을 기록했습니다.</p>
<p>직접 복습할 때 쓰는 기록입니다. 공식 수료증이나 평가 결과로 사용할 수 없습니다.</p>
${pages.join("")}</main><footer>갈피 1.0　·　${includeActions ? "현재 시점까지의 명령과 파일 이름을 포함합니다." : "명령과 파일 내용을 포함하지 않습니다."}</footer></body></html>\n`;
}

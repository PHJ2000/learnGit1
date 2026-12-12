import { open, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { course, lesson, lessons } from "./core/course";
import { append, select, walk, undoTo, decode, encode, summary, blankBook, current } from "./core/workbook";
import { issue, edit } from "./core/commands";
import { detail, report, checkoutInfo } from "./core/export";
import { bundle } from "./core/repository";
import { need, describe, limits, LessonError } from "./core/files";

const help = `갈피 1.0 · 오프라인 Git 연습
node galpi.mjs 명령 [파일] [옵션] [-o 새 파일]

  list                                수업 ID와 단계 수
  start [--task id]                   새 실습 기록
  sample                              각 수업의 예시 풀이 기록
  status 연습.json [--task id]        현재 목표, 브랜치와 이력
  check 연습.json                     모든 동작과 되살리기 기록 재검사
  run 연습.json --line "git status"   실습창에서 명령 한 줄 실행
  edit 연습.json --path 이름 --file 파일   로컬 텍스트를 작업 공간에 복사
  answer 연습.json --choice 번호      확인 문제에 응답 (1~3)
  move 연습.json --step 번호          해당 활동 직후로 이동 (0부터)
  report 연습.json [--history]        HTML 학습 기록
  bundle 연습.json [-o 연습.bundle]   로컬 브랜치와 태그로 Git 번들 생성

run, edit, answer, move, bundle에서 --task로 수업을 선택합니다.
실습은 메모리에서 처리합니다. 파일 내용이나 외부 명령을 실행하지 않습니다.
기존 파일은 덮어쓰지 않습니다. -o를 생략하면 표준 출력으로 보냅니다.
bundle은 -o를 생략하면 저장 전 확인 정보를 보여 줍니다.
`;
const options = {
  help: { type: "boolean", short: "h" },
  out: { type: "string", short: "o" },
  task: { type: "string" },
  path: { type: "string" },
  file: { type: "string" },
  line: { type: "string" },
  step: { type: "string" },
  choice: { type: "string" },
  history: { type: "boolean" },
} as const;
const valid: Record<string, string[]> = {
  list: [],
  start: ["task"],
  sample: [],
  status: ["task"],
  check: [],
  run: ["task", "line"],
  edit: ["task", "path", "file"],
  answer: ["task", "choice"],
  move: ["task", "step"],
  report: ["history"],
  bundle: ["task"],
};
async function read(path: string, max: number) {
  const file = await open(path, "r");
  try {
    const stat = await file.stat();
    need(stat.isFile() && stat.size <= max, "파일의 종류나 용량을 확인하세요.");
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const data of file.createReadStream({ end: max, autoClose: false })) {
      bytes += data.length;
      need(bytes <= max, "파일이 너무 큽니다.");
      chunks.push(data);
    }
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
    } catch {
      throw new LessonError("UTF-8 텍스트를 선택하세요.");
    }
  } finally {
    await file.close();
  }
}
async function run() {
  const {
    tokens,
    values,
    positionals: [cmd, ...files],
  } = parseArgs({ options, allowPositionals: true, tokens: true });
  if (values.help || !cmd) {
    process.stdout.write(help);
    return;
  }
  need(Object.hasOwn(valid, cmd), "지원하지 않는 명령입니다. --help로 확인하세요.");
  const seen = new Set<string>();
  for (const token of tokens) {
    if (token.kind !== "option") continue;
    const k = token.name;
    need(k === "out" || valid[cmd].includes(k), "이 명령에 사용할 수 없는 옵션입니다. " + k);
    need(!seen.has(k), "옵션을 한 번씩만 지정하세요.");
    if (typeof token.value === "string") need(token.value.trim(), "옵션에 값이 필요합니다. " + k);
    seen.add(k);
  }
  const put = async (data: string | Uint8Array) => {
    if (values.out !== undefined) await writeFile(values.out, data, { flag: "wx", mode: 0o600 });
    else process.stdout.write(data);
  };
  const json = (data: unknown) => put(JSON.stringify(data, null, 2) + "\n");
  need(files.length === (["list", "start", "sample"].includes(cmd) ? 0 : 1), "입력 파일 수를 확인하세요.");
  if (cmd === "list")
    return json(
      lessons.map((l) => ({
        id: l.id,
        title: l.title,
        steps: l.goals.length,
        question: l.quiz?.ask ?? null,
        choices: l.quiz?.options ?? [],
      })),
    );
  if (cmd === "start") return put(encode(select(blankBook(), values.task ?? course[0].id)));
  if (cmd === "sample") {
    let out = blankBook();
    for (const l of course) {
      out = select(out, l.id);
      for (const g of l.goals) out = append(out, g.example);
      out = append(out, { type: "answer", choice: l.quiz!.answer });
    }
    return put(encode(out));
  }
  const b = decode(await read(files[0], limits.all));
  const book = select(b, values.task ?? b.active);
  const f = current(book);
  if (cmd === "status") return json(detail(book));
  if (cmd === "check") return json(summary(book));
  if (cmd === "report") return put(report(book, !!values.history));
  if (cmd === "bundle") return values.out === undefined ? json(checkoutInfo(f.repo)) : put(bundle(f.repo));
  const number = (raw: string | undefined) => {
    need(raw !== undefined && /^\d{1,4}$/.test(raw), "번호를 숫자로 입력하세요.");
    return Number(raw);
  };
  if (cmd === "move") return put(encode(undoTo(book, number(values.step))));
  let next = book;
  if (cmd === "edit") {
    need(values.path && values.file, "--path와 --file이 필요합니다.");
    next = append(book, edit(values.path, await read(values.file, limits.fileBytes)));
  } else if (cmd === "answer") {
    next = append(book, { type: "answer", choice: number(values.choice) - 1 });
  } else {
    need(values.line, "--line으로 연습할 명령을 적어 주세요.");
    next = append(book, issue(values.line));
  }
  const result = walk(next).records.at(-1)!;
  console.error(result.output);
  const goal = lesson(next.active).goals[result.result.step];
  if (goal) console.error("다음 목표 · " + goal.title);
  return put(encode(next));
}
process.stdout.on("error", (err) => {
  if (err.code !== "EPIPE") process.exitCode = 1;
});
run().catch((err) => {
  const hints: Record<string, string> = {
    EEXIST: "이미 있는 파일에는 쓰지 않았습니다.",
    ENOENT: "입력 파일과 폴더의 경로를 확인하세요.",
    EACCES: "파일 권한을 확인하세요.",
  };
  console.error("갈피 · " + (hints[err.code] || describe(err)));
  process.exitCode = 1;
});

import sample from "../../hello.py";
import { newRepo, snapshot, tip, resolve, short, changes } from "./repository";
import type { Repo } from "./repository";
import { LessonError, same } from "./files";
import { execute, edit, issue } from "./commands";
import type { Action, Result } from "./commands";
import { ignored } from "./ignore";
export const groups = ["기록의 기본", "변경 관리", "브랜치와 병합", "이력 탐색", "협업"] as const;
export type Goal = {
  title: string;
  why: string;
  example: Action;
  verify: (ctx: { start: Repo; before: Repo; now: Repo; verb: string; action: Action }) => boolean;
};
export type Quiz = { ask: string; options: string[]; answer: number; explain: string };
export type Lesson = {
  id: string;
  title: string;
  group: (typeof groups)[number];
  intro: string;
  focus: string;
  minutes: number;
  initial: Repo;
  goals: Goal[];
  quiz: Quiz | null;
};
export const py = "hello.py",
  readme = "README.md";
export const original = sample.replace(/\r\n?/g, "\n");
export const extended = original + "    print_git()\n";
const note = "# Learn Git\n\n작은 예제로 Git의 동작을 익힙니다.\n";
const extra = note + "\n## 실행 방법\n\npython3 hello.py\n";
const clean = (r: Repo) => changes(r).length === 0 && !r.merging;
const inHead = (r: Repo, path: string) => snapshot(r).get(path);
const git = (title: string, why: string, cmd: string, verify: Goal["verify"]): Goal => ({
  title,
  why,
  example: issue(cmd),
  verify,
});
const write = (title: string, why: string, path: string, value: string, verify: Goal["verify"]): Goal => ({
  title,
  why,
  example: edit(path, value),
  verify,
});
const quiz = (ask: string, options: string[], answer: number, explain: string): Quiz => ({
  ask,
  options,
  answer,
  explain,
});
const stages = (path: string, caption: string) =>
  git(
    path + " 등록하기",
    caption,
    "git add " + path,
    ({ now, verb }) =>
      verb === "add" &&
      now.index.has(path) &&
      now.index.get(path) === now.work.get(path) &&
      !now.merging?.conflicts.has(path),
  );
function history(start: Repo, ...rows: (string | Action)[]) {
  return rows.reduce<Repo>(
    (r, next) => execute(r, typeof next === "string" ? issue(next) : next).repo,
    start,
  );
}
function project() {
  return history(
    newRepo(),
    edit(readme, note),
    "git add README.md",
    'git commit -m "연습 안내 작성"',
    edit(".gitignore", "*.tmp\n"),
    "git add .gitignore",
    'git commit -m "임시 파일 규칙 추가"',
    edit(py, original),
    "git add hello.py",
    'git commit -m "기본 인사 준비"',
  );
}
function cloneBase() {
  const r = project();
  const empty = newRepo(false, true);
  empty.commits = r.commits;
  empty.peer = new Map([["main", r.head]]);
  return empty;
}
function connected() {
  return history(cloneBase(), "git clone origin");
}
function branchBase() {
  return history(
    project(),
    "git switch -c guide",
    edit(readme, extra),
    'git commit -am "실행 방법 기록"',
    "git switch main",
  );
}
function fork() {
  return history(branchBase(), edit(py, extended), 'git commit -am "Git 인사 출력"');
}
const peer: Action = { type: "peer", branch: "main", path: readme, value: extra, subject: "실행 방법 기록" };
const logStep = git(
  "커밋 이력 읽기",
  "현재 브랜치가 어떤 커밋을 거쳐 왔는지 살펴보세요.",
  "git log --oneline",
  ({ verb }) => verb === "log",
);
const intro: Lesson = {
  id: "select",
  title: "한 파일만 골라 커밋하기",
  group: groups[0],
  minutes: 3,
  focus: py,
  intro: "인사 코드와 실행 안내가 함께 바뀌었습니다. 코드만 먼저 기록하고 안내는 다음 작업으로 남겨 보세요.",
  initial: history(project(), edit(py, extended), edit(readme, extra)),
  goals: [
    git(
      "바뀐 파일 확인하기",
      "상태에서 둘째 칸의 M은 파일을 수정했지만 아직 등록하지 않았다는 뜻입니다.",
      "git status",
      ({ verb }) => verb === "status",
    ),
    git(
      "hello.py만 스테이지에 올리기",
      "이번 커밋에 넣을 파일을 하나만 고릅니다. README.md는 작업 공간에 남겨 두세요.",
      "git add hello.py",
      ({ now }) =>
        now.index.get(py) === extended &&
        now.index.get(readme) === note &&
        !inHead(now, py)?.endsWith("    print_git()\n"),
    ),
    git(
      "등록한 줄 검토하기",
      "커밋에 들어갈 줄 앞에 +가 붙습니다. 새로 호출한 함수를 확인하세요.",
      "git diff --staged",
      ({ verb, action, now }) =>
        verb === "diff" &&
        action.type === "git" &&
        /^git\s+diff\s+--(?:cached|staged)(?:\s+(?:--\s+)?(?:hello\.py|\.))?$/.test(action.line.trim()) &&
        now.index.get(py) === extended &&
        now.index.get(readme) === note,
    ),
    git(
      "코드만 커밋하기",
      "무엇을 바꿨는지 한 줄로 적어 기록합니다. 새 커밋에 안내 변경이 섞이지 않아야 합니다.",
      'git commit -m "Git 인사도 출력"',
      ({ start, now, verb }) =>
        verb === "commit" &&
        tip(now)?.parents[0] === start.head &&
        inHead(now, py) === extended &&
        inHead(now, readme) === note &&
        now.work.get(readme) === extra,
    ),
  ],
  quiz: quiz(
    "커밋 뒤 README.md의 변경은 어디에 있나요?",
    ["방금 만든 커밋", "작업 공간", "휴지통"],
    1,
    "git commit은 스테이지의 버전을 기록합니다. 등록하지 않은 파일은 작업 공간에 그대로 있습니다.",
  ),
};
const init: Lesson = {
  id: "init",
  title: "처음부터 저장소 만들기",
  group: groups[0],
  minutes: 3,
  focus: py,
  intro: "파이썬 예제가 있는 폴더에서 시작합니다. main 브랜치의 첫 커밋을 남겨 보세요.",
  initial: history(newRepo(false), edit(py, original)),
  goals: [
    git(
      "실습 폴더 초기화하기",
      "초기화한 직후에는 브랜치 이름만 있고 가리킬 커밋은 없습니다.",
      "git init -b main",
      ({ now }) => now.initialized && !now.head,
    ),
    stages(py, "아직 추적하지 않은 파일은 상태에 ??로 보입니다. 첫 커밋에 넣어 보세요."),
    git(
      "첫 커밋 남기기",
      "파일 한 개를 담는 최초 커밋을 만듭니다.",
      'git commit -m "예제 시작"',
      ({ now }) => inHead(now, py) === original && tip(now)?.parents.length === 0,
    ),
    logStep,
  ],
  quiz: quiz(
    "첫 커밋의 부모는 몇 개인가요?",
    ["0개", "1개", "2개"],
    0,
    "이전 기록이 없으므로 부모가 없습니다. 그 다음에 만든 커밋부터 부모를 따라갈 수 있습니다.",
  ),
};
const index: Lesson = {
  id: "snapshot",
  title: "등록한 뒤 파일을 다시 고치면",
  group: groups[0],
  minutes: 4,
  focus: py,
  intro:
    "인사 함수를 호출하는 줄이 이미 등록돼 있습니다. 그 뒤에 코멘트를 더하고, 어느 버전이 기록되는지 확인하세요.",
  initial: history(project(), edit(py, extended), "git add hello.py"),
  goals: [
    write(
      "hello.py에 주석 한 줄 더하기",
      "코드 끝에 #으로 시작하는 주석을 쓰고 파일에 반영하세요. 다시 등록하지는 마세요.",
      py,
      extended + "    # 다음에는 인사말을 바꿔 본다.\n",
      ({ now }) =>
        now.index.get(py) === extended &&
        now.work.get(py)?.startsWith(extended) === true &&
        now.work.get(py)!.slice(extended.length).trimStart().startsWith("#"),
    ),
    git(
      "작업 변경만 살펴보기",
      "옵션 없는 diff는 스테이지와 작업 파일의 차이를 보여줍니다. 방금 쓴 주석을 찾으세요.",
      "git diff",
      ({ action }) => action.type === "git" && /^git\s+diff\s*$/.test(action.line.trim()),
    ),
    git(
      "다시 등록하지 않고 커밋하기",
      "주석 직전의 버전만 커밋하세요. 작업 파일의 주석은 별도 변경으로 남습니다.",
      'git commit -m "함수 호출 추가"',
      ({ now }) =>
        inHead(now, py) === extended && now.work.get(py) !== extended && now.index.get(py) === extended,
    ),
    git(
      "커밋에 담긴 코드 열기",
      "HEAD가 가리키는 커밋에서 hello.py를 확인합니다.",
      "git show HEAD:hello.py",
      ({ action }) => action.type === "git" && /^git\s+show\s+HEAD:hello\.py$/.test(action.line.trim()),
    ),
  ],
  quiz: quiz(
    "스테이지와 작업 파일 사이의 차이를 보는 명령은?",
    ["git log", "git diff --staged", "git diff"],
    2,
    "git diff는 아직 등록하지 않은 편집을, git diff --staged는 HEAD와 스테이지의 차이를 보여줍니다.",
  ),
};
const undo: Lesson = {
  id: "restore",
  title: "등록 취소와 편집 취소 구분하기",
  group: groups[1],
  minutes: 3,
  focus: readme,
  intro:
    "두 파일을 한 번에 등록했습니다. README.md는 등록을 취소하고 편집 내용도 되돌리세요. hello.py의 등록은 유지합니다.",
  initial: history(project(), edit(py, extended), edit(readme, extra), "git add ."),
  goals: [
    git(
      "README.md 등록 취소하기",
      "--staged는 해당 파일의 스테이지 버전을 HEAD에 맞춥니다. 작업 파일의 편집은 남습니다.",
      "git restore --staged README.md",
      ({ now }) =>
        now.index.get(readme) === note && now.work.get(readme) === extra && now.index.get(py) === extended,
    ),
    git(
      "README.md 편집 되돌리기",
      "이제 작업 파일을 스테이지와 같게 만듭니다. 실전에서 버릴 변경은 꼭 먼저 확인하세요.",
      "git restore README.md",
      ({ now }) =>
        now.work.get(readme) === note && now.index.get(readme) === note && now.index.get(py) === extended,
    ),
    git(
      "남아 있는 등록 확인하기",
      "왼쪽 칸에 M이 하나만 있어야 합니다.",
      "git status -s",
      ({ verb, now }) => verb === "status" && changes(now).length === 1 && now.index.get(py) === extended,
    ),
  ],
  quiz: quiz(
    "git restore --staged README.md로 바뀌는 곳은?",
    ["작업 파일", "스테이지", "마지막 커밋"],
    1,
    "기본 복원 원본은 HEAD입니다. --worktree를 같이 주지 않으면 작업 파일은 바뀌지 않습니다.",
  ),
};
const cleanLog: Lesson = {
  id: "ignore",
  title: "실행 기록을 추적에서 빼기",
  group: groups[1],
  minutes: 4,
  focus: ".gitignore",
  intro: "run.log가 이미 커밋에 들어갔습니다. 작업 파일은 보관하고 앞으로 생길 로그까지 제외해 보세요.",
  initial: history(
    project(),
    edit("run.log", "sample run\n"),
    "git add run.log",
    'git commit -m "실행 예시 기록"',
  ),
  goals: [
    write(
      "*.log 제외 규칙 추가하기",
      "기존 *.tmp는 유지하고 한 줄을 더 적습니다. 이때 이미 추적한 run.log는 계속 남아 있습니다.",
      ".gitignore",
      "*.tmp\n*.log\n",
      ({ now }) => ignored(now.work, "next.log") && ignored(now.work, "test.tmp") && now.index.has("run.log"),
    ),
    git(
      "작업 파일을 남기고 추적에서 빼기",
      "--cached를 사용하면 스테이지에서만 지웁니다. 파일은 남기고 다음 기록에서 제외하세요.",
      "git rm --cached run.log",
      ({ now }) => !now.index.has("run.log") && now.work.has("run.log"),
    ),
    stages(".gitignore", "다음부터 로그가 제외되도록 규칙도 함께 기록합니다."),
    git(
      "로그 제외 변경 커밋하기",
      "이전 커밋에는 파일이 남아 있습니다. 실제 비밀 정보를 기록했다면 별도 폐기와 교체가 필요합니다.",
      'git commit -m "실행 로그 추적 중단"',
      ({ now }) =>
        !snapshot(now).has("run.log") &&
        now.work.has("run.log") &&
        ignored(snapshot(now), "next.log") &&
        clean(now),
    ),
  ],
  quiz: quiz(
    "이미 추적하는 파일에 제외 규칙만 추가하면 어떻게 되나요?",
    ["추적은 계속된다", "과거 커밋에서도 지워진다", "파일 내용이 가려진다"],
    0,
    "제외 규칙은 아직 추적하지 않은 경로에 적용됩니다. 과거 기록과 이미 추적한 파일은 그대로입니다.",
  ),
};
const repair = original.replace('print("hello git")', 'print("git".format(message)) # TODO');
const amend: Lesson = {
  id: "amend",
  title: "보내기 전에 마지막 커밋 다듬기",
  group: groups[1],
  minutes: 3,
  focus: readme,
  intro: "마지막 커밋에 실행 방법이 빠졌습니다. 아직 공유하지 않은 이 기록에 준비된 안내를 추가하세요.",
  initial: history(project(), edit(readme, extra)),
  goals: [
    stages(readme, "누락된 실행 안내를 추가합니다."),
    git(
      "같은 설명으로 마지막 기록 다시 만들기",
      "--amend는 마지막 커밋을 대체합니다. 이미 공유한 이력에 사용하기 전에는 협업자와 상의하세요.",
      "git commit --amend --no-edit",
      ({ start, now }) =>
        now.head !== start.head &&
        tip(now)?.parents[0] === tip(start)?.parents[0] &&
        tip(start)?.message === tip(now)?.message &&
        inHead(now, readme) === extra &&
        clean(now),
    ),
    logStep,
  ],
  quiz: quiz(
    "내용을 추가한 뒤에도 설명이 같으면 커밋 ID는 같을까요?",
    ["설명이 같으면 같다", "브랜치 이름이 같으면 같다", "내용이 달라지므로 바뀐다"],
    2,
    "커밋은 파일 트리와 부모, 작성 정보, 메시지를 함께 기록합니다. 파일 트리가 바뀌면 ID도 달라집니다.",
  ),
};
const branch: Lesson = {
  id: "branch",
  title: "기본 브랜치에서 작업 분리하기",
  group: groups[2],
  minutes: 4,
  focus: readme,
  intro: "실행 방법을 guide 브랜치에만 기록합니다. main으로 돌아가 처음 안내가 남아 있는지도 확인하세요.",
  initial: project(),
  goals: [
    git(
      "guide 브랜치로 작업 시작하기",
      "현재 커밋을 가리키는 브랜치를 하나 더 만들고 그쪽으로 옮깁니다.",
      "git switch -c guide",
      ({ now, start }) => now.branch === "guide" && now.head === start.head,
    ),
    write(
      "README.md에 실행 방법 적기",
      "안내 맨 아래에 python3 hello.py 명령을 포함해 실행 방법을 덧붙이세요.",
      readme,
      extra,
      ({ now }) => now.branch === "guide" && !!now.work.get(readme)?.includes("python3 hello.py"),
    ),
    stages(readme, "실행 방법을 등록하세요."),
    git(
      "guide에 변경 커밋하기",
      "새 기록이 생길 때 현재 브랜치가 같이 전진합니다.",
      'git commit -m "실행 방법 기록"',
      ({ start, now }) =>
        now.branch === "guide" &&
        now.branches.get("main") === start.head &&
        !!inHead(now, readme)?.includes("python3 hello.py"),
    ),
    git(
      "main으로 돌아오기",
      "실행 방법이 적힌 버전은 guide에 남고 파일은 main의 버전으로 바뀝니다.",
      "git switch main",
      ({ start, now }) =>
        now.branch === "main" &&
        now.head === start.head &&
        now.work.get(readme) === note &&
        !!now.branches.get("guide") &&
        !!inHeadAt(now, "guide", readme)?.includes("python3 hello.py"),
    ),
  ],
  quiz: quiz(
    "새 브랜치를 만들자마자 기존 main과 달라지는 것은?",
    ["커밋의 개수", "현재 선택한 이름", "파일 내용"],
    1,
    "git switch -c는 새 브랜치를 만들고 그쪽으로 이동합니다. 시작 커밋과 파일 내용은 같습니다.",
  ),
};
function inHeadAt(r: Repo, branch: string, path: string) {
  const id = r.branches.get(branch);
  return id ? snapshot(r, id).get(path) : undefined;
}
const ff: Lesson = {
  id: "fast-forward",
  title: "앞서 있는 브랜치 따라가기",
  group: groups[2],
  minutes: 3,
  focus: readme,
  intro: "guide에서만 커밋을 한 개 더 남겼습니다. main에서 새 커밋을 추가하지 않고 해당 내용을 받으세요.",
  initial: branchBase(),
  goals: [
    git(
      "두 브랜치 확인하기",
      "현재 브랜치에는 별표가 표시됩니다.",
      "git branch",
      ({ verb, action }) =>
        verb === "branch" &&
        action.type === "git" &&
        /^git\s+branch(?:\s+(?:-a|--all))?$/.test(action.line.trim()),
    ),
    git(
      "main을 guide 위치로 이동하기",
      "두 이력이 갈라지지 않았습니다. 빨리 감기만 허용한 병합을 해보세요.",
      "git merge --ff-only guide",
      ({ start, now }) =>
        now.branch === "main" &&
        now.head === start.branches.get("guide") &&
        now.commits.size === start.commits.size,
    ),
    git(
      "합친 guide 브랜치 지우기",
      "main이 이미 해당 커밋을 가리킵니다. -d를 사용해 guide 이름만 정리합니다.",
      "git branch -d guide",
      ({ start, now }) =>
        !now.branches.has("guide") && now.head === start.branches.get("guide") && now.branch === "main",
    ),
  ],
  quiz: quiz(
    "빨리 감기로 main에 새로 만들어진 커밋은 몇 개인가요?",
    ["0개", "1개", "2개"],
    0,
    "브랜치가 이미 존재하는 후속 커밋으로 이동합니다. 별도 병합 커밋이 생기지 않습니다.",
  ),
};
const combine: Lesson = {
  id: "merge",
  title: "갈라진 이력을 한곳에 모으기",
  group: groups[2],
  minutes: 4,
  focus: readme,
  intro: "main에서는 코드를 바꾸고 guide에서는 문서를 고쳤습니다. 양쪽 작업을 보존한 병합 커밋을 만드세요.",
  initial: fork(),
  goals: [
    git(
      "모든 브랜치 이력 살펴보기",
      "현재 브랜치만 보면 guide의 커밋이 보이지 않습니다. --all을 붙여 살펴보세요.",
      "git log --oneline --all",
      ({ verb, action }) => verb === "log" && action.type === "git" && action.line.includes("--all"),
    ),
    git(
      "main에 guide 합치기",
      "두 브랜치의 변경 파일이 다릅니다. 기록을 합치면 두 부모가 생깁니다.",
      "git merge guide",
      ({ start, now }) =>
        now.branch === "main" &&
        tip(now)?.parents[0] === start.head &&
        tip(now)?.parents[1] === start.branches.get("guide") &&
        inHead(now, readme) === extra &&
        inHead(now, py) === extended,
    ),
    git(
      "두 번째 부모 열어 보기",
      "HEAD^2는 합쳐 온 쪽의 커밋입니다. 어떤 문서가 바뀌었는지 확인하세요.",
      "git show HEAD^2",
      ({ verb, action }) => verb === "show" && action.type === "git" && action.line.endsWith("HEAD^2"),
    ),
  ],
  quiz: quiz(
    "main에서 git merge guide를 실행했다면 첫째 부모는?",
    ["guide의 끝", "공통 조상", "병합 직전 main의 끝"],
    2,
    "첫째 부모는 명령을 실행한 쪽이고 둘째 부모는 합친 쪽입니다.",
  ),
};
const conflictRepo = history(
  project(),
  "git switch -c welcome",
  edit(readme, "# Welcome\n\nGit을 배웁니다.\n"),
  'git commit -am "환영 제목"',
  "git switch main",
  edit(readme, "# Hello\n\nGit을 배웁니다.\n"),
  'git commit -am "인사 제목"',
);
const resolved = "# Hello & Welcome\n\nGit을 배웁니다.\n";
const coversBoth = (s: string | undefined) =>
  !!s && s.includes("Hello") && s.includes("Welcome") && !/^(<<<<<<<|=======|>>>>>>>)/m.test(s);
const clash: Lesson = {
  id: "conflict",
  title: "충돌한 두 제목 살리기",
  group: groups[2],
  minutes: 5,
  focus: readme,
  intro: "같은 줄을 다르게 고쳤습니다. 두 인사를 모두 살려 README.md의 새 제목을 정해 보세요.",
  initial: conflictRepo,
  goals: [
    git(
      "welcome을 합쳐 충돌 확인하기",
      "파일을 자동으로 정할 수 없으면 Git은 병합 도중에 멈춥니다. UU는 양쪽이 모두 고쳤다는 뜻입니다.",
      "git merge welcome",
      ({ now }) => now.merging?.conflicts.get(readme)?.mark === "UU",
    ),
    write(
      "충돌 표시를 지우고 두 인사 남기기",
      "편집기에서 구분선과 표시를 지우고 Hello와 Welcome을 하나의 제목에 담으세요.",
      readme,
      resolved,
      ({ now }) =>
        !!now.merging &&
        coversBoth(now.work.get(readme)) &&
        now.work.get(readme)?.split("\n").some(coversBoth) === true,
    ),
    stages(readme, "이 파일의 최종 내용을 정했다는 뜻으로 등록합니다."),
    git(
      "병합 커밋 완성하기",
      "모든 충돌이 해결된 후 병합을 끝냅니다.",
      'git commit -m "두 인사로 제목 통합"',
      ({ start, now }) =>
        !now.merging &&
        tip(now)?.parents[0] === start.head &&
        tip(now)?.parents[1] === start.branches.get("welcome") &&
        coversBoth(inHead(now, readme)),
    ),
  ],
  quiz: quiz(
    "충돌 파일을 고친 다음 해결한 버전을 알리는 명령은?",
    ["git log", "git add README.md", "git branch"],
    1,
    "git add는 충돌한 경로의 최종 버전을 등록합니다. 이후 병합 커밋을 남기면 두 이력이 연결됩니다.",
  ),
};
const reverse: Lesson = {
  id: "revert",
  title: "앞선 기록을 보존하며 되돌리기",
  group: groups[3],
  minutes: 3,
  focus: py,
  intro: "마지막에 잘못된 출력 코드를 넣었습니다. 바뀐 줄을 확인하고 상쇄하는 커밋을 추가하세요.",
  initial: history(project(), edit(py, repair), 'git commit -am "출력 실험"'),
  goals: [
    git(
      "최근 커밋에서 달라진 줄 확인하기",
      "HEAD에서 바뀐 줄을 확인하세요.",
      "git show HEAD",
      ({ verb }) => verb === "show",
    ),
    git(
      "마지막 변경을 되돌리는 커밋 남기기",
      "원래 커밋을 유지하며 반대 변경을 새로 기록하세요.",
      "git revert --no-edit HEAD",
      ({ start, now, verb }) =>
        verb === "revert" && tip(now)?.parents[0] === start.head && inHead(now, py) === original,
    ),
    logStep,
  ],
  quiz: quiz(
    "되돌린 뒤 출력 실험 커밋은 어디에 있을까요?",
    ["새 커밋의 부모로 남는다", "이력에서 사라진다", "원격에만 남는다"],
    0,
    "revert는 기존 커밋을 보존하고 그 효과를 상쇄합니다. 이력에 두 기록이 모두 남습니다.",
  ),
};
const back: Lesson = {
  id: "explore",
  title: "이전 버전에서 다른 길 열기",
  group: groups[3],
  minutes: 4,
  focus: py,
  intro: "현재 상태에 v1 태그를 달고 이전 커밋에 잠깐 머물렀다가, 그곳에서 retry 브랜치를 시작하세요.",
  initial: history(project(), edit(py, extended), 'git commit -am "인사 추가"'),
  goals: [
    git(
      "현재 위치에 v1 태그 달기",
      "브랜치가 움직여도 태그는 원래 위치에 남습니다.",
      "git tag v1",
      ({ start, now }) => now.tags.get("v1") === start.head,
    ),
    git(
      "직전 커밋을 직접 가리키기",
      "이제 HEAD는 브랜치를 통하지 않고 커밋을 가리킵니다.",
      "git switch --detach HEAD~1",
      ({ now, start }) => now.branch === null && now.head === resolve(start, "HEAD~1"),
    ),
    git(
      "이 위치를 retry로 보관하기",
      "이전 시점에서 다시 시작할 위치에 브랜치 이름을 달아 줍니다.",
      "git switch -c retry",
      ({ now, start }) =>
        now.branch === "retry" && now.head === resolve(start, "HEAD~1") && now.tags.get("v1") === start.head,
    ),
  ],
  quiz: quiz(
    "retry에서 새 커밋을 만들면 같이 움직이는 것은?",
    ["v1", "main", "retry"],
    2,
    "현재 선택한 브랜치와 HEAD가 움직입니다. 다른 브랜치와 태그는 해당 참조를 바꾸기 전까지 그대로입니다.",
  ),
};
const clone: Lesson = {
  id: "clone",
  title: "원격 저장소에서 시작하기",
  group: groups[4],
  minutes: 3,
  focus: readme,
  intro:
    "가상 동료가 올려 둔 예제를 받아 봅니다. 여기서 origin은 실습용 저장소 이름입니다. 실제 주소를 입력하지 마세요.",
  initial: cloneBase(),
  goals: [
    git(
      "실습용 저장소 복제하기",
      "실제 작업에서는 origin 자리에 저장소 주소를 입력합니다. 실습에서는 미리 준비한 origin만 쓸 수 있습니다.",
      "git clone origin",
      ({ now }) =>
        now.initialized && now.head === now.peer.get("main") && now.upstream.get("main") === "main",
    ),
    git(
      "복제된 원격 이름 확인하기",
      "연결한 상대의 이름은 origin입니다. 여기서는 통신하지 않습니다.",
      "git remote -v",
      ({ verb }) => verb === "remote",
    ),
    git(
      "로컬과 추적 브랜치 살펴보기",
      "main은 내 브랜치, origin/main은 지난번에 확인한 상대의 브랜치를 가리킵니다.",
      "git branch -a",
      ({ verb, action }) =>
        verb === "branch" && action.type === "git" && / (-a|--all)$/.test(action.line.trim()),
    ),
  ],
  quiz: quiz(
    "내가 git commit을 실행하면 바로 움직이는 것은?",
    ["origin의 main", "현재 내 브랜치", "origin/main까지 모두"],
    1,
    "로컬에서 커밋한 뒤에 push해야 동료와 공유하는 브랜치를 업데이트할 수 있습니다.",
  ),
};
const fetchStep = git(
  "가상 동료의 새 커밋 가져오기",
  "먼저 추적 참조만 갱신합니다. 내 브랜치와 작업 파일은 유지됩니다.",
  "git fetch origin",
  ({ now, start, verb }) =>
    verb === "fetch" &&
    now.tracking.get("main") === now.peer.get("main") &&
    now.head === start.head &&
    same(now.work, start.work),
);
const get: Lesson = {
  id: "fetch",
  title: "가져온 뒤 확인하고 반영하기",
  group: groups[4],
  minutes: 4,
  focus: readme,
  intro: "동료가 원격 main에 실행 방법을 올렸습니다. 작업 파일은 바로 바꾸지 말고 먼저 내용을 확인하세요.",
  initial: history(connected(), peer),
  goals: [
    fetchStep,
    git(
      "가져온 커밋 확인하기",
      "내 파일에 적용하기 전에 origin/main에서 달라진 내용을 읽습니다.",
      "git show origin/main",
      ({ verb, action }) => verb === "show" && action.type === "git" && action.line.includes("origin/main"),
    ),
    git(
      "main에 반영하기",
      "현재 갈림길이 없으므로 로컬 브랜치를 원격 쪽으로 전진시킵니다.",
      "git merge --ff-only origin/main",
      ({ now }) =>
        now.head === now.peer.get("main") && now.branch === "main" && inHead(now, readme) === extra,
    ),
  ],
  quiz: quiz(
    "git fetch 직후 동료의 수정이 반영된 곳은?",
    ["내 작업 파일", "내 main", "origin/main 추적 참조"],
    2,
    "fetch는 상대의 정보를 내 저장소로 가져옵니다. 내 main에 합칠 시점은 따로 정할 수 있습니다.",
  ),
};
const publish: Lesson = {
  id: "publish",
  title: "새 브랜치만 올리기",
  group: groups[4],
  minutes: 3,
  focus: readme,
  intro:
    "실행 방법을 guide 브랜치에 커밋했습니다. 상대의 main은 그대로 두고 내 작업을 별도 브랜치로 보냅니다.",
  initial: history(
    connected(),
    "git switch -c guide",
    edit(readme, extra),
    'git commit -am "실행 방법 기록"',
  ),
  goals: [
    git(
      "로컬 브랜치와 원격 연결하기",
      "-u 옵션은 다음 push에서 사용할 업스트림을 설정합니다.",
      "git push -u origin guide",
      ({ now, start }) =>
        now.peer.get("guide") === start.head &&
        now.upstream.get("guide") === "guide" &&
        now.peer.get("main") === start.peer.get("main"),
    ),
    write(
      "안내에 짧은 설명 덧붙이기",
      "파일 끝에 새 문장을 쓰고 반영하세요.",
      readme,
      extra + "\n표준 라이브러리만 사용합니다.\n",
      ({ now }) =>
        now.branch === "guide" &&
        !!now.work.get(readme)?.startsWith(extra) &&
        !!now.work.get(readme)?.slice(extra.length).trim(),
    ),
    git(
      "변경을 한 번 더 커밋하기",
      "-a는 이미 추적 중인 파일의 변경을 한 번에 등록합니다. 새 파일이라면 먼저 git add가 필요합니다.",
      'git commit -am "설치 안내 추가"',
      ({ now, start }) =>
        now.branch === "guide" &&
        tip(now)?.parents[0] === start.head &&
        !!inHead(now, readme)?.startsWith(extra) &&
        !!inHead(now, readme)?.slice(extra.length).trim(),
    ),
    git(
      "연결해 둔 곳으로 다시 보내기",
      "설정한 업스트림을 사용합니다. main이 움직이지 않았는지 살펴보세요.",
      "git push",
      ({ now, start, verb }) =>
        verb === "push" &&
        now.peer.get("main") === start.peer.get("main") &&
        now.peer.get("guide") === now.head &&
        now.head !== start.head,
    ),
  ],
  quiz: quiz(
    "git push -u origin guide에서 -u의 효과는?",
    ["다음 작업을 위한 업스트림 설정", "기존 main 덮어쓰기", "다른 사람의 변경 취소"],
    0,
    "로컬 guide가 추적할 원격 브랜치의 관계를 보관합니다. 이후에는 git push만으로 전송할 수 있습니다.",
  ),
};
const together: Lesson = {
  id: "together",
  title: "앞서 간 동료와 이력 맞추기",
  group: groups[4],
  minutes: 4,
  focus: py,
  intro: "내가 인사 코드를 작업하는 동안 동료가 실행 안내를 올렸습니다. 양쪽 커밋을 모두 담아 공유하세요.",
  initial: history(connected(), edit(py, extended), 'git commit -am "인사 호출 추가"', peer),
  goals: [
    fetchStep,
    git(
      "가져온 이력을 내 main과 합치기",
      "두 갈래의 이력이 모두 필요합니다. fast-forward로 끝낼 수 없는 경우입니다.",
      "git merge origin/main",
      ({ start, now }) =>
        now.branch === "main" &&
        tip(now)?.parents[0] === start.head &&
        tip(now)?.parents[1] === start.peer.get("main"),
    ),
    git(
      "합쳐진 이력 공유하기",
      "내 브랜치가 상대의 커밋까지 포함했으므로 가상 원격 저장소에 보낼 수 있습니다.",
      "git push",
      ({ now, start }) =>
        now.peer.get("main") === now.head &&
        now.head !== start.head &&
        inHead(now, readme) === extra &&
        inHead(now, py) === extended &&
        clean(now),
    ),
  ],
  quiz: quiz(
    "원격이 먼저 바뀐 경우 우선 할 일은?",
    ["브랜치 삭제", "가져와서 차이 확인", "파일 전체 삭제"],
    1,
    "원격의 이력을 가져온 뒤, 변경이 겹치는지 확인하고 필요한 작업을 합쳐 보냅니다.",
  ),
};
export const playground: Lesson = {
  id: "play",
  title: "자유 실습",
  group: groups[0],
  minutes: 0,
  focus: py,
  initial: connected(),
  goals: [],
  quiz: null,
  intro:
    "수업과 별개인 작은 저장소입니다. 코드나 문서를 만들고, 브랜치를 나누고, 동료의 가상 커밋도 추가해 보세요.",
};
export const course = [
  intro,
  init,
  index,
  undo,
  cleanLog,
  amend,
  branch,
  ff,
  combine,
  clash,
  reverse,
  back,
  clone,
  get,
  publish,
  together,
];
export const lessons = [...course, playground];
export function lesson(id: string) {
  const item = lessons.find((l) => l.id === id);
  if (!item) throw new LessonError("수업 ID를 확인하세요.");
  return item;
}
export function progress(task: Lesson, prev: number, before: Repo, action: Action, result: Result) {
  const goal = task.goals[prev];
  if (!goal) return prev;
  return goal.verify({ start: task.initial, before, action, now: result.repo, verb: result.verb })
    ? prev + 1
    : prev;
}
export const prompt = (r: Repo) => (!r.initialized ? "실습 폴더" : r.branch || short(r.head));

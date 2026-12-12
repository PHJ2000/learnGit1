export type Files = ReadonlyMap<string, string>;
export type Refs = ReadonlyMap<string, string>;
export const limits = {
  files: 40,
  fileBytes: 24_576,
  treeBytes: 120_000,
  lines: 360,
  commits: 100,
  refs: 20,
  commands: 450,
  session: 640_000,
  all: 6 * 1024 * 1024,
  operations: 2800,
} as const;
export class LessonError extends Error {
  constructor(
    message: string,
    readonly tip = "",
  ) {
    super(message);
    this.name = "LessonError";
  }
}
export function need(condition: unknown, message: string, tip = ""): asserts condition {
  if (!condition) throw new LessonError(message, tip);
}
export function describe(e: unknown) {
  return e instanceof LessonError
    ? e.message + (e.tip ? " " + e.tip : "")
    : e instanceof Error
      ? e.message
      : "입력과 실습 상태를 확인해 주세요.";
}
export const utf8 = (s: string) => new TextEncoder().encode(s);
export const size = (s: string) => utf8(s).length;
export const compare = (a: string, b: string) => (a === b ? 0 : a < b ? -1 : 1);
export function sortBytes(a: string, b: string) {
  const one = utf8(a),
    two = utf8(b);
  const common = Math.min(one.length, two.length);
  for (let j = 0; j < common; j++) if (one[j] !== two[j]) return one[j] - two[j];
  return one.length - two.length;
}
export const safeText = (s: string) =>
  !/[\p{Cs}\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s);
export function message(s: string) {
  const text = s.trim();
  need(
    text.length > 0 && text.length <= 160 && safeText(text) && !/[\t\n\u2028\u2029]/.test(text),
    "커밋 설명을 한 줄로 1~160자 적어 주세요.",
    'git commit -m "인사 문구 추가"',
  );
  return text;
}
const device = /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i;
function allowed(s: string) {
  return (
    s.length <= 48 && /^[a-z0-9가-힣_][가-힣a-z0-9_.-]*$/i.test(s) && !s.endsWith(".") && !device.test(s)
  );
}
export function pathOf(value: string) {
  const path = value.normalize("NFC");
  const parts = path.split("/");
  need(
    path.length <= 96 &&
      size(path) <= 180 &&
      parts.length <= 4 &&
      parts.every((s) => s === ".gitignore" || allowed(s)),
    "파일 이름이나 폴더 구분을 확인하세요.",
    "한글·영문·숫자·밑줄로 시작하고 공백 없이 입력하세요. 예시 docs/intro.md",
  );
  need(!parts.slice(0, -1).includes(".gitignore"), "폴더 이름으로 .gitignore를 사용할 수 없습니다.");
  return path;
}
export function refName(value: string) {
  const name = value.normalize("NFC");
  const parts = name.split("/");
  need(
    name.length <= 60 &&
      parts.length <= 4 &&
      parts.every((v) => allowed(v) && !v.toLowerCase().endsWith(".lock")) &&
      !name.includes("..") &&
      !/^(?:HEAD|FETCH_HEAD|ORIG_HEAD|MERGE_HEAD|origin|refs)(?:\/|$)/i.test(name) &&
      !/^[0-9a-f]{7,}$/i.test(name),
    "브랜치·태그 이름을 확인하세요.",
    "공백 없는 이름을 사용하세요. 예시 feature/greeting",
  );
  return name;
}
export function assertRefFree(list: Refs, name: string) {
  need(list.size < limits.refs, "브랜치와 태그는 종류별로 20개까지 만들 수 있습니다.");
  for (const other of list.keys()) {
    const a = other.toLowerCase(),
      b = name.toLowerCase();
    need(
      a !== b && !a.startsWith(b + "/") && !b.startsWith(a + "/"),
      "이름이 다른 참조와 겹칩니다.",
      "이미 있는 브랜치로 이동하려면 git switch 이름을 쓰세요.",
    );
  }
}
export function content(value: string) {
  const s = value.replace(/\r\n?/g, "\n");
  need(
    size(s) <= limits.fileBytes && s.split("\n").length <= limits.lines,
    "한 파일은 UTF-8 24 KiB, 360줄 이내로 작성하세요.",
  );
  need(safeText(s), "텍스트 파일에 지원하지 않는 문자가 있습니다.");
  return s;
}
export function checkFiles(files: Files) {
  need(files.size <= limits.files, "실습 파일은 40개까지 만들 수 있습니다.");
  let bytes = 0;
  const paths = new Set<string>(),
    directories = new Map<string, string>();
  for (const [path, s] of files) {
    need(path === pathOf(path) && content(s) === s, "파일 이름과 줄바꿈을 확인하세요.");
    const key = path.toLowerCase();
    const parts = path.split("/");
    need(!paths.has(key) && !directories.has(key), "파일과 폴더 이름이 겹칩니다. 대소문자도 확인하세요.");
    for (let i = 1; i < parts.length; i++) {
      const d = parts.slice(0, i).join("/"),
        k = d.toLowerCase();
      need(
        !paths.has(k) && (!directories.has(k) || directories.get(k) === d),
        "폴더와 파일 이름이 겹칩니다. 대소문자도 확인하세요.",
      );
      directories.set(k, d);
    }
    paths.add(key);
    bytes += size(s);
  }
  need(bytes <= limits.treeBytes, "작업 공간이 큽니다. 파일 본문을 합해 120,000바이트까지 지원합니다.");
}
export function paths(...trees: Files[]) {
  const all = new Set<string>();
  for (const map of trees) for (const name of map.keys()) all.add(name);
  return [...all].sort(sortBytes);
}
export function apply(tree: Map<string, string>, name: string, value: string | undefined) {
  if (value === undefined) tree.delete(name);
  else tree.set(name, value);
}
export function same(a: Files, b: Files) {
  return a.size === b.size && [...a].every(([name, value]) => b.get(name) === value);
}
export function touched(a: Files, b: Files) {
  return paths(a, b).filter((path) => a.get(path) !== b.get(path));
}
export const code = (a: string | undefined, b: string | undefined) =>
  a === b ? " " : a === undefined ? "A" : b === undefined ? "D" : "M";

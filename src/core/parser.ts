import { need, safeText } from "./files";
export type Invocation = { command: string; args: string[] };
export function parse(input: string): Invocation {
  need(
    input.length <= 280 && safeText(input) && !/[\n\u2028\u2029]/.test(input),
    "한 번에 한 줄, 280자 이내로 입력하세요.",
  );
  const parts: string[] = [];
  let word = "",
    quote = "",
    present = false;
  function flush() {
    if (present) parts.push(word.normalize("NFC"));
    word = "";
    present = false;
  }
  for (const c of input.trim()) {
    if (quote) {
      if (c === quote) quote = "";
      else word += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      present = true;
    } else if (/\s/.test(c)) flush();
    else {
      need(
        !/[$;&|<>`\\]/.test(c),
        "실습창은 셸 문법을 처리하지 않습니다.",
        "명령을 하나씩 입력하세요. 커밋 설명에는 따옴표를 사용하세요.",
      );
      word += c;
      present = true;
    }
  }
  need(!quote, "따옴표를 닫아 주세요.");
  flush();
  need(parts.length <= 44, "인수가 너무 많습니다.");
  need(parts[0] === "git" && parts[1], "git으로 시작하는 명령을 입력하세요.", "git status");
  return { command: parts[1], args: parts.slice(2) };
}
export function argumentsOf(args: string[], flags: readonly string[], params: readonly string[] = []) {
  const options = new Map<string, string>();
  const names: string[] = [];
  let plain = false;
  for (let i = 0; i < args.length; i++) {
    const input = args[i];
    if (plain || !input.startsWith("-")) {
      names.push(input);
      continue;
    }
    if (input === "--") {
      plain = true;
      continue;
    }
    const pos = input.indexOf("=");
    const key = pos > 1 ? input.slice(0, pos) : input;
    need(
      flags.includes(key) || params.includes(key),
      "이 연습에서 지원하지 않는 옵션입니다. " + key,
      "명령 목록에서 가능한 조합을 볼 수 있습니다.",
    );
    need(!options.has(key), "옵션을 한 번씩만 사용하세요.");
    if (flags.includes(key)) {
      need(pos < 0, "이 옵션에는 값을 붙이지 않습니다.");
      options.set(key, "");
    } else {
      const value = pos > 1 ? input.slice(pos + 1) : args[++i];
      need(value !== undefined && value.trim(), "옵션 뒤에 값이 필요합니다. " + key);
      options.set(key, value);
    }
  }
  return { names, options, has: (...keys: string[]) => keys.some((k) => options.has(k)) };
}
export function count(args: string[], min: number, max: number, example: string) {
  need(
    args.length >= min && args.length <= max && args.every(Boolean),
    "명령에 필요한 값을 확인하세요.",
    example,
  );
}

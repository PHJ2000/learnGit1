import type { Files } from "./files";

// Match a component without translating a user pattern into a regular expression.
function match(pattern: string, name: string) {
  let token = 0,
    i = 0,
    star = -1,
    mark = -1;
  while (i < name.length) {
    if (pattern[token] === name[i] || pattern[token] === "?") {
      i++;
      token++;
    } else if (pattern[token] === "*") {
      star = token++;
      mark = i;
    } else if (star !== -1) {
      i = ++mark;
      token = star + 1;
    } else return false;
  }
  while (pattern[token] === "*") token++;
  return token === pattern.length;
}
function matches(pattern: string, parts: string[]) {
  const rules = pattern.split("/");
  let current = new Set([0]);
  for (const [i, rule] of rules.entries()) {
    const next = new Set<number>();
    for (const pos of current) {
      if (rule === "**") {
        const first = i === rules.length - 1 && i > 0 ? pos + 1 : pos;
        for (let j = first; j <= parts.length; j++) next.add(j);
      } else if (pos < parts.length && match(rule, parts[pos])) next.add(pos + 1);
    }
    if (!next.size) return false;
    current = next;
  }
  return current.has(parts.length);
}
export function ignored(files: Files, path: string) {
  const parts = path.split("/");
  for (let end = 1; end <= parts.length; end++) {
    let excluded = false;
    for (let start = 0; start < end; start++) {
      const file = [...parts.slice(0, start), ".gitignore"].join("/");
      const value = files.get(file);
      if (!value) continue;
      for (const line of value.split("\n")) {
        let pattern = line.trimEnd();
        if (!pattern || pattern.startsWith("#")) continue;
        const include = pattern.startsWith("!");
        if (include) pattern = pattern.slice(1);
        if (pattern.endsWith("/")) {
          if (end === parts.length) continue;
          pattern = pattern.slice(0, -1);
        }
        const local = parts.slice(start, end);
        const hit = pattern.includes("/")
          ? matches(pattern.replace(/^\//, ""), local)
          : match(pattern, local.at(-1)!);
        if (hit) excluded = !include;
      }
    }
    if (excluded) return true;
  }
  return false;
}

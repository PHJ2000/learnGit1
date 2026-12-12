import { assertRefFree, checkFiles, need, content, pathOf, refName, message } from "./files";
import { resolve, addCommit, snapshot, moveTo, createRef, ancestor, short, divergence } from "./repository";
import type { Repo } from "./repository";
import { integrate } from "./diff";

// origin is a second set of in-memory refs. Never accept a URL, host or local path.
export function remote(r: Repo, token = "origin") {
  need(token === "origin", "실습용 원격 이름은 origin입니다.", "주소나 계정 정보를 입력하지 마세요.");
  need(r.remote, "아직 실습용 원격 저장소가 없습니다.", "원격 수업이나 자유 실습에서 연습하세요.");
}
export function peerEdit(r: Repo, line: string, path: string, body: string, subject: string) {
  remote(r);
  const branch = refName(line),
    files = new Map<string, string>();
  const parent = r.peer.get(branch);
  if (!parent) assertRefFree(r.peer, branch);
  else for (const [k, v] of snapshot(r, parent)) files.set(k, v);
  const k = pathOf(path),
    s = content(body);
  need(files.get(k) !== s, "동료 저장소에도 같은 내용이 있습니다. 다른 문장을 적어 보세요.");
  files.set(k, s);
  checkFiles(files);
  const id = addCommit(r, files, parent ? [parent] : [], message(subject), "peer");
  r.peer = new Map(r.peer).set(branch, id);
  return "가상 동료가 origin의 " + branch + "에 커밋을 올렸습니다. 내 작업 공간과 추적 참조는 그대로입니다.";
}
export function fetch(r: Repo, branch?: string) {
  remote(r);
  if (branch) need(r.peer.has(branch), "가상 원격 저장소에 해당 브랜치가 없습니다.");
  const log = [];
  const tracking = new Map(r.tracking);
  for (const [key, id] of r.peer) {
    if (branch && key !== branch) continue;
    const before = tracking.get(key);
    if (before === id) continue;
    log.push((before ? short(before) + ".." + short(id) : "[새 브랜치]") + " " + key + " → origin/" + key);
    tracking.set(key, id);
  }
  r.tracking = tracking;
  return log.length
    ? log.join("\n") + "\n로컬 브랜치와 작업 파일은 그대로입니다."
    : "원격에서 새로 가져올 내용이 없습니다.";
}
export function connectClone(r: Repo) {
  remote(r);
  need(!r.initialized, "이미 실습 저장소가 있습니다. 기존 연습을 덮어쓰지 않습니다.");
  need(r.peer.has("main"), "가상 원격의 main 브랜치가 비어 있습니다.");
  r.initialized = true;
  fetch(r);
  const id = resolve(r, "origin/main");
  createRef(r, "main", id, "branch");
  moveTo(r, id, "main");
  r.upstream = new Map([["main", "main"]]);
}
export function push(r: Repo, branch: string | undefined, setUpstream: boolean) {
  remote(r);
  const local = branch === "HEAD" ? r.branch : branch || r.branch;
  need(local !== null && r.branches.has(local), "올릴 로컬 브랜치를 확인하세요.");
  const id = r.branches.get(local)!;
  if (!branch)
    need(r.upstream.get(local) === local, "아직 연결한 업스트림이 없습니다.", "git push -u origin " + local);
  const target = r.peer.get(local);
  if (!target) assertRefFree(r.peer, local);
  need(
    !target || ancestor(r, target, id),
    "거절됨 · 원격에 내 브랜치가 포함하지 않은 커밋이 있습니다.",
    "git fetch origin 으로 확인한 뒤, 해당 브랜치에서 git merge origin/" + local + " 로 합치세요.",
  );
  r.peer = new Map(r.peer).set(local, id);
  r.tracking = new Map(r.tracking).set(local, id);
  if (setUpstream) r.upstream = new Map(r.upstream).set(local, local);
  return (
    (target === id ? "이미 최신 상태입니다." : local + " → origin/" + local + "  " + short(id)) +
    (setUpstream ? "\n업스트림을 origin/" + local + "에 연결했습니다." : "")
  );
}
export function pull(r: Repo, token: string | undefined, ffOnly: boolean) {
  remote(r);
  need(r.branch && !r.merging, "일반 브랜치에서 진행 중인 병합을 마친 뒤 사용하세요.");
  const branch = token || r.upstream.get(r.branch);
  need(branch, "가져올 원격 브랜치를 지정하세요.", "git pull --ff-only origin main");
  fetch(r, branch);
  return integrate(r, "origin/" + branch, ffOnly ? "ff" : "auto");
}
export function upstreamInfo(r: Repo) {
  if (!r.branch) return null;
  const branch = r.upstream.get(r.branch);
  const link = branch && r.tracking.get(branch);
  if (!link) return null;
  return { name: "origin/" + branch, id: link, ...divergence(r, r.head, link) };
}

import { createContext, useContext } from "react";
import type { Book, Frame, Walk, Event } from "../core/workbook";
import type { Lesson } from "../core/course";
import type { Health } from "./vault";
import type { Commit } from "../core/objects";

export type Popup =
  | { kind: "courses" }
  | { kind: "help" }
  | { kind: "storage" }
  | { kind: "history" }
  | { kind: "bundle" }
  | { kind: "commands" }
  | { kind: "graph" }
  | { kind: "steps" }
  | { kind: "quiz" }
  | { kind: "detail"; commit: Commit }
  | { kind: "edit"; path?: string; body?: string }
  | { kind: "peer" }
  | { kind: "commit" };
export type Tab = "code" | "console" | "graph";
export type FileMode = "work" | "staged" | "last";
export type Selected = { path: string; mode: FileMode };
export type Failed = { line: string; message: string; tip: string };
export type Studio = {
  book: Book;
  course: Lesson;
  state: Frame;
  trail: Walk;
  health: Health;
  popup: (p: Popup | null) => void;
  open: (id: string) => void;
  tab: Tab;
  pickTab: (t: Tab) => void;
  picked: Selected;
  pick: (s: Selected) => void;
  tell: (label: string, error?: boolean) => void;
  move: (n: number) => void;
  store: (b: Book) => void;
  run: (event: Event) => void;
  input: (s: string, focus?: boolean) => void;
  line: string;
  failure: Failed | null;
  protect: (v: boolean) => void;
};
export const Context = createContext<Studio | null>(null);
export function useStudio() {
  const value = useContext(Context);
  if (!value) throw new Error("실습 공간이 없습니다.");
  return value;
}

import { useMemo, useSyncExternalStore } from "react";
import type { ScoreResult } from "./scoring";
import type { OptionLabel } from "./toeic";

// Bài làm được lưu trong localStorage của trình duyệt.

/** Cách hiện câu hỏi Listening: toàn bộ trên một trang, hoặc từng nhóm câu do người làm bài tự chuyển. */
export type ListeningView = "all" | "single";

export type Attempt = {
  id: string;
  testId: string;
  startedAt: number;
  phase: "listening" | "reading" | "submitted";
  /** Vị trí đang phát trong file audio Listening, tính bằng giây. Dùng để phát tiếp khi làm tiếp bài. */
  listeningPosition: number;
  listeningView: ListeningView;
  /** Vị trí của nhóm Listening đang xem khi hiện từng nhóm câu. */
  listeningViewIndex: number;
  /** Vị trí của nhóm Reading đang xem, tính trong danh sách nhóm Reading. */
  readingIndex: number;
  /** Thời điểm hết giờ phần Reading, tính bằng mili giây. */
  readingDeadline: number | null;
  answers: Record<number, OptionLabel>;
  flagged: number[];
  submittedAt: number | null;
  timedOut: boolean;
  /** Kết quả chấm tại thời điểm nộp bài. */
  score: ScoreResult | null;
};

const STORAGE_KEY = "toeic-exam.attempts.v1";
const listeners = new Set<() => void>();

function parse(raw: string | null): Attempt[] {
  try {
    const list: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    // Bài làm lưu từ phiên bản cũ chưa có các trường về cách hiện câu hỏi Listening.
    return (list as Partial<Attempt>[]).map(
      (a) =>
        ({
          ...a,
          listeningPosition: a.listeningPosition ?? 0,
          listeningView: a.listeningView ?? "all",
          listeningViewIndex: a.listeningViewIndex ?? 0,
        }) as Attempt,
    );
  } catch {
    return [];
  }
}

export function loadAttempts(): Attempt[] {
  return parse(localStorage.getItem(STORAGE_KEY));
}

function saveAll(list: Attempt[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  listeners.forEach((listener) => listener());
}

export function saveAttempt(attempt: Attempt) {
  const list = loadAttempts();
  const i = list.findIndex((a) => a.id === attempt.id);
  if (i >= 0) list[i] = attempt;
  else list.push(attempt);
  saveAll(list);
}

export function getAttempt(id: string): Attempt | undefined {
  return loadAttempts().find((a) => a.id === id);
}

export function removeAttempt(id: string) {
  saveAll(loadAttempts().filter((a) => a.id !== id));
}

/** Bài đang làm dở của một đề, nếu có. */
export function findActiveAttempt(testId: string): Attempt | undefined {
  return loadAttempts().find((a) => a.testId === testId && a.phase !== "submitted");
}

export function createAttempt(testId: string, hasListening: boolean, readingMinutes: number): Attempt {
  const now = Date.now();
  return {
    id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    testId,
    startedAt: now,
    phase: hasListening ? "listening" : "reading",
    listeningPosition: 0,
    listeningView: "all",
    listeningViewIndex: 0,
    readingIndex: 0,
    readingDeadline: hasListening ? null : now + readingMinutes * 60_000,
    answers: {},
    flagged: [],
    submittedAt: null,
    timedOut: false,
    score: null,
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Danh sách bài làm. Tự cập nhật khi có bài làm được lưu, kể cả ở tab khác. */
export function useAttempts(): Attempt[] {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(STORAGE_KEY),
    () => null,
  );
  return useMemo(() => parse(raw), [raw]);
}

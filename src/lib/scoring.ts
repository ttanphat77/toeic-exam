import type { Test } from "./schema";
import type { OptionLabel, PartNumber, SectionKind } from "./toeic";

export type PartScore = { part: PartNumber; correct: number; answered: number; total: number };

export type SectionScore = {
  kind: SectionKind;
  correct: number;
  answered: number;
  total: number;
  /** Điểm ước tính trên thang 5 đến 495. Bằng null khi đề thiếu đáp án. */
  scaled: number | null;
  parts: PartScore[];
};

export type ScoreResult = {
  /** Đề có đủ đáp án để chấm hay không. */
  gradable: boolean;
  sections: SectionScore[];
  /** Tổng điểm ước tính. Bằng null khi đề thiếu đáp án. */
  total: number | null;
};

/**
 * ETS không công bố bảng quy đổi chính thức.
 * Vì vậy web quy đổi tuyến tính tỉ lệ câu đúng sang thang 5 đến 495, làm tròn đến bội số của 5.
 */
export function estimateScaled(correct: number, total: number): number {
  if (total === 0) return 5;
  return Math.round((5 + (correct / total) * 490) / 5) * 5;
}

export function scoreAttempt(test: Test, answers: Record<number, OptionLabel>): ScoreResult {
  let gradable = true;
  const sections = test.sections.map((section): SectionScore => {
    const parts = section.parts.map((part): PartScore => {
      let correct = 0;
      let answered = 0;
      let total = 0;
      for (const group of part.groups) {
        for (const q of group.questions) {
          total += 1;
          if (!q.answer) gradable = false;
          const chosen = answers[q.number];
          if (chosen) answered += 1;
          if (chosen && chosen === q.answer) correct += 1;
        }
      }
      return { part: part.part, correct, answered, total };
    });
    const correct = parts.reduce((s, p) => s + p.correct, 0);
    const answered = parts.reduce((s, p) => s + p.answered, 0);
    const total = parts.reduce((s, p) => s + p.total, 0);
    return { kind: section.kind, correct, answered, total, scaled: null, parts };
  });

  if (gradable) {
    for (const s of sections) s.scaled = estimateScaled(s.correct, s.total);
  }
  const total = gradable ? sections.reduce((sum, s) => sum + (s.scaled ?? 0), 0) : null;
  return { gradable, sections, total };
}

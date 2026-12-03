import { z } from "zod";
import {
  BLANK,
  OPTION_LABELS,
  SECTION_INFO,
  isListeningPart,
  optionLabelsFor,
  partOfNumber,
  type PartNumber,
} from "./toeic";

// Cấu trúc dữ liệu đề thi. Xem docs/extraction.md, mục 3.

const ImageRefSchema = z.object({
  src: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const DocSchema = ImageRefSchema.extend({
  label: z.string().min(1).optional(),
});

const QuestionSchema = z.object({
  number: z.number().int().min(1).max(200),
  prompt: z.string().min(1).optional(),
  options: z.array(z.string().min(1)).optional(),
  answer: z.enum(OPTION_LABELS).optional(),
  explanation: z.string().min(1).optional(),
});

/** Đoạn audio của một nhóm câu trong file audio chung của phần Listening, tính bằng giây. */
const ClipSchema = z.object({
  start: z.number().nonnegative(),
  end: z.number().positive(),
});

const QuestionGroupSchema = z.object({
  image: ImageRefSchema.optional(),
  documents: z.array(DocSchema).optional(),
  clip: ClipSchema.optional(),
  transcript: z.string().min(1).optional(),
  questions: z.array(QuestionSchema).min(1),
});

const PartSchema = z.object({
  part: z.literal([1, 2, 3, 4, 5, 6, 7]),
  groups: z.array(QuestionGroupSchema).min(1),
});

const SectionSchema = z.object({
  kind: z.enum(["listening", "reading"]),
  timeLimitMinutes: z.number().int().positive(),
  source: z.object({ book: z.string().min(1), test: z.number().int() }).optional(),
  /** File audio chung cho cả phần Listening. */
  audio: z.string().min(1).optional(),
  parts: z.array(PartSchema).min(1),
});

const BaseTestSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9-]+$/, "id chỉ gồm chữ thường, số và dấu gạch"),
  title: z.string().min(1),
  status: z.enum(["draft", "ready"]),
  sections: z.array(SectionSchema).min(1).max(2),
});

export type ImageRef = z.infer<typeof ImageRefSchema>;
export type Clip = z.infer<typeof ClipSchema>;
export type Doc = z.infer<typeof DocSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type QuestionGroup = z.infer<typeof QuestionGroupSchema>;
export type Part = z.infer<typeof PartSchema>;
export type Section = z.infer<typeof SectionSchema>;
export type Test = z.infer<typeof BaseTestSchema>;

type Path = PropertyKey[];
type Report = (message: string, path: Path) => void;

const GROUP_SIZE: Record<PartNumber, [number, number]> = {
  1: [1, 1],
  2: [1, 1],
  3: [3, 3],
  4: [3, 3],
  5: [1, 1],
  6: [4, 4],
  7: [2, 5],
};

function expectedDocCount(part: PartNumber, firstNumber: number): [number, number] {
  if (part === 6) return [1, 1];
  if (part !== 7) return [0, 0];
  if (firstNumber >= 186) return [3, 3];
  if (firstNumber >= 176) return [2, 2];
  return [1, 1];
}

function checkQuestion(part: PartNumber, q: Question, path: Path, report: Report, ready: boolean) {
  const needsPrompt = part === 3 || part === 4 || part === 5 || part === 7;
  const needsOptions = part >= 3;

  if (needsPrompt && !q.prompt) report(`Câu ${q.number} thiếu prompt`, [...path, "prompt"]);
  if (!needsPrompt && q.prompt) report(`Câu Part ${part} không có prompt`, [...path, "prompt"]);

  if (needsOptions && q.options?.length !== 4) {
    report(`Câu ${q.number} phải có đúng 4 lựa chọn`, [...path, "options"]);
  }
  if (!needsOptions && q.options) report(`Câu Part ${part} không có options`, [...path, "options"]);

  if (part === 5 && q.prompt && q.prompt.split(BLANK).length !== 2) {
    report(`Câu ${q.number} phải có đúng một ${BLANK}`, [...path, "prompt"]);
  }

  if (q.answer && !optionLabelsFor(part).includes(q.answer)) {
    report(`Đáp án câu ${q.number} không hợp lệ với Part ${part}`, [...path, "answer"]);
  }
  if (ready && !q.answer) report(`Đề ready: câu ${q.number} chưa có đáp án`, [...path, "answer"]);
}

function checkGroup(part: PartNumber, group: QuestionGroup, path: Path, report: Report) {
  const first = group.questions[0].number;
  const [minSize, maxSize] = GROUP_SIZE[part];
  const size = group.questions.length;
  if (size < minSize || size > maxSize) {
    const expected = minSize === maxSize ? `${minSize}` : `${minSize} đến ${maxSize}`;
    report(`Nhóm bắt đầu ở câu ${first} có ${size} câu, cần ${expected} câu`, [...path, "questions"]);
  }
  group.questions.forEach((q, i) => {
    if (q.number !== first + i) {
      report(`Các câu trong nhóm phải liền nhau (câu ${q.number})`, [...path, "questions", i, "number"]);
    }
  });

  const [minDocs, maxDocs] = expectedDocCount(part, first);
  const docs = group.documents?.length ?? 0;
  if (docs < minDocs || docs > maxDocs) {
    report(`Nhóm bắt đầu ở câu ${first} có ${docs} văn bản, cần ${minDocs}`, [...path, "documents"]);
  }

  const hasGraphic = group.questions.some((q) => /graphic/i.test(q.prompt ?? ""));
  const needsImage = part === 1 || ((part === 3 || part === 4) && hasGraphic);
  if (needsImage && !group.image) report(`Nhóm bắt đầu ở câu ${first} thiếu image`, [...path, "image"]);
  if (!needsImage && group.image) report(`Nhóm bắt đầu ở câu ${first} không được có image`, [...path, "image"]);

  if (!isListeningPart(part)) {
    if (group.clip) report("Chỉ nhóm Listening mới có clip", [...path, "clip"]);
    if (group.transcript) report("Chỉ nhóm Listening mới có transcript", [...path, "transcript"]);
  }
  if (group.clip && group.clip.start >= group.clip.end) {
    report(`Nhóm bắt đầu ở câu ${first} có clip.start không nhỏ hơn clip.end`, [...path, "clip"]);
  }
}

export const TestSchema = BaseTestSchema.superRefine((test, ctx) => {
  const report: Report = (message, path) => ctx.addIssue({ code: "custom", message, path });
  const ready = test.status === "ready";

  const kinds = test.sections.map((s) => s.kind);
  if (new Set(kinds).size !== kinds.length) report("Mỗi loại section chỉ xuất hiện một lần", ["sections"]);
  if (kinds.length === 2 && kinds[0] !== "listening") report("Listening phải đứng trước Reading", ["sections"]);

  let previous = 0;
  test.sections.forEach((section, si) => {
    const sectionPath: Path = ["sections", si];
    const info = SECTION_INFO[section.kind];
    const numbers: number[] = [];
    let previousPart = 0;
    let previousClipEnd = 0;

    if (section.kind === "reading" && section.audio) report("Phần Reading không có audio", [...sectionPath, "audio"]);
    if (section.kind === "listening" && ready && !section.audio) {
      report("Đề ready: phần Listening chưa có audio", [...sectionPath, "audio"]);
    }

    section.parts.forEach((part, pi) => {
      const partPath: Path = [...sectionPath, "parts", pi];
      if (!info.parts.includes(part.part)) report(`Part ${part.part} không thuộc ${info.name}`, [...partPath, "part"]);
      if (part.part <= previousPart) report("Các part phải tăng dần và không trùng", [...partPath, "part"]);
      previousPart = part.part;

      part.groups.forEach((group, gi) => {
        const groupPath: Path = [...partPath, "groups", gi];
        checkGroup(part.part, group, groupPath, report);
        if (group.clip) {
          if (!section.audio) report("Nhóm có clip nhưng phần Listening chưa có audio", [...groupPath, "clip"]);
          if (group.clip.start < previousClipEnd) {
            report("Các clip phải theo thứ tự và không chồng lên nhau", [...groupPath, "clip"]);
          }
          previousClipEnd = group.clip.end;
        }
        group.questions.forEach((q, qi) => {
          const qPath: Path = [...groupPath, "questions", qi];
          if (partOfNumber(q.number) !== part.part) {
            report(`Câu ${q.number} không thuộc Part ${part.part}`, [...qPath, "number"]);
          }
          if (q.number <= previous) report(`Câu ${q.number} phải lớn hơn câu ${previous}`, [...qPath, "number"]);
          previous = q.number;
          numbers.push(q.number);
          checkQuestion(part.part, q, qPath, report, ready);
        });
      });
    });

    // Quy tắc đủ số câu chỉ áp dụng cho đề ready.
    if (ready) {
      const full =
        numbers.length === info.last - info.first + 1 &&
        numbers[0] === info.first &&
        numbers[numbers.length - 1] === info.last;
      if (!full) report(`Đề ready phải có đủ câu ${info.first} đến ${info.last}`, sectionPath);
    }
  });
});

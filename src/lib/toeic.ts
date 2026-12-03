export type PartNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type SectionKind = "listening" | "reading";

export const OPTION_LABELS = ["A", "B", "C", "D"] as const;
export type OptionLabel = (typeof OPTION_LABELS)[number];

export const BLANK = "{{blank}}";

export const PART_INFO: Record<
  PartNumber,
  { section: SectionKind; first: number; last: number; name: string }
> = {
  1: { section: "listening", first: 1, last: 6, name: "Mô tả tranh" },
  2: { section: "listening", first: 7, last: 31, name: "Hỏi và đáp" },
  3: { section: "listening", first: 32, last: 70, name: "Hội thoại" },
  4: { section: "listening", first: 71, last: 100, name: "Bài nói ngắn" },
  5: { section: "reading", first: 101, last: 130, name: "Điền vào câu" },
  6: { section: "reading", first: 131, last: 146, name: "Điền vào đoạn văn" },
  7: { section: "reading", first: 147, last: 200, name: "Đọc hiểu" },
};

export const PART_NUMBERS: PartNumber[] = [1, 2, 3, 4, 5, 6, 7];

export const SECTION_INFO: Record<
  SectionKind,
  { name: string; first: number; last: number; parts: PartNumber[] }
> = {
  listening: { name: "Listening", first: 1, last: 100, parts: [1, 2, 3, 4] },
  reading: { name: "Reading", first: 101, last: 200, parts: [5, 6, 7] },
};

export function partOfNumber(number: number): PartNumber | null {
  for (const part of PART_NUMBERS) {
    const info = PART_INFO[part];
    if (number >= info.first && number <= info.last) return part;
  }
  return null;
}

/** Part 2 có 3 lựa chọn. Các part khác có 4 lựa chọn. */
export function optionLabelsFor(part: PartNumber): readonly OptionLabel[] {
  return part === 2 ? OPTION_LABELS.slice(0, 3) : OPTION_LABELS;
}

export function isListeningPart(part: PartNumber): boolean {
  return PART_INFO[part].section === "listening";
}

/** Nối các nhãn thành "a", "a and b" hoặc "a, b, and c". */
export function joinLabels(labels: string[]): string {
  if (labels.length <= 1) return labels.join("");
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, and ${labels[labels.length - 1]}`;
}

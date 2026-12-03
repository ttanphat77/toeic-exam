import type { QuestionGroup, Test } from "./schema";
import { PART_INFO, joinLabels, type PartNumber, type SectionKind } from "./toeic";

export type GroupRef = {
  /** Vị trí của nhóm trong toàn đề, tính từ 0. */
  index: number;
  section: SectionKind;
  part: PartNumber;
  group: QuestionGroup;
  first: number;
  last: number;
};

export function flattenGroups(test: Test): GroupRef[] {
  const refs: GroupRef[] = [];
  for (const section of test.sections) {
    for (const part of section.parts) {
      for (const group of part.groups) {
        refs.push({
          index: refs.length,
          section: section.kind,
          part: part.part,
          group,
          first: group.questions[0].number,
          last: group.questions[group.questions.length - 1].number,
        });
      }
    }
  }
  return refs;
}

export function countQuestions(test: Test): number {
  return flattenGroups(test).reduce((sum, ref) => sum + ref.group.questions.length, 0);
}

export function rangeLabel(first: number, last: number): string {
  return first === last ? `${first}` : `${first}-${last}`;
}

/** Danh sách mọi file ảnh và audio mà đề nhắc đến. */
export function mediaFiles(test: Test): string[] {
  const files: string[] = [];
  for (const section of test.sections) if (section.audio) files.push(section.audio);
  for (const { group } of flattenGroups(test)) {
    if (group.image) files.push(group.image.src);
    for (const doc of group.documents ?? []) files.push(doc.src);
  }
  return files;
}

/** Đường dẫn của file audio chung cho phần Listening, nếu đề có. */
export function listeningAudioUrl(test: Test): string | null {
  const audio = test.sections.find((s) => s.kind === "listening")?.audio;
  return audio ? mediaUrl(test.id, audio) : null;
}

export function mediaUrl(testId: string, src: string): string {
  return `/tests/${testId}/${src}`;
}

/** Dòng hướng dẫn tiếng Anh như trên đề, ví dụ "Questions 147-148 refer to the following e-mail." */
export function directionLine(ref: GroupRef): string | null {
  const range = `Questions ${rangeLabel(ref.first, ref.last)}`;
  if (ref.part === 3 || ref.part === 4) {
    const kind = ref.part === 3 ? "conversation" : "talk";
    return `${range} refer to the following ${kind}${ref.group.image ? " and graphic" : ""}.`;
  }
  if (ref.part === 6 || ref.part === 7) {
    const labels = (ref.group.documents ?? []).map((d) => d.label).filter((l): l is string => !!l);
    const what = labels.length > 0 ? joinLabels(labels) : "text";
    return `${range} refer to the following ${what}.`;
  }
  return null;
}

export function partTitle(part: PartNumber): string {
  return `Part ${part}: ${PART_INFO[part].name}`;
}

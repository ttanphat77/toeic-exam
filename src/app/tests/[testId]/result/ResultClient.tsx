"use client";

import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  Link,
  Progress,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { AudioPlayer } from "@/components/AudioPlayer";
import { GroupView } from "@/components/GroupView";
import { QuestionBlock } from "@/components/QuestionBlock";
import { Transcript } from "@/components/Transcript";
import { useAttempts, type Attempt } from "@/lib/attempts";
import type { Question, Test } from "@/lib/schema";
import { scoreAttempt } from "@/lib/scoring";
import { flattenGroups, listeningAudioUrl } from "@/lib/test-utils";
import { PART_INFO, SECTION_INFO } from "@/lib/toeic";

type Filter = "all" | "wrong" | "blank" | "flagged";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "wrong", label: "Câu sai" },
  { value: "blank", label: "Câu bỏ trống" },
  { value: "flagged", label: "Câu đánh dấu" },
];

function matches(filter: Filter, q: Question, attempt: Attempt) {
  const chosen = attempt.answers[q.number];
  if (filter === "wrong") return !!chosen && !!q.answer && chosen !== q.answer;
  if (filter === "blank") return !chosen;
  if (filter === "flagged") return attempt.flagged.includes(q.number);
  return true;
}

export function ResultClient({ test }: { test: Test }) {
  use(browser("Kết quả được đọc từ localStorage."));
  const attemptId = useSearchParams().get("attempt");
  const attempts = useAttempts();
  const [filter, setFilter] = useState<Filter>("all");
  const groups = useMemo(() => flattenGroups(test), [test]);
  const audioUrl = listeningAudioUrl(test);

  const attempt =
    attempts.find((a) => a.id === attemptId && a.testId === test.id && a.phase === "submitted") ??
    (attemptId
      ? undefined
      : attempts
          .filter((a) => a.testId === test.id && a.phase === "submitted")
          .sort((a, b) => b.startedAt - a.startedAt)[0]);

  if (!attempt) {
    return (
      <Container maxW="md" py="16" textAlign="center">
        <Text color="gray.600">Không tìm thấy bài làm này trên trình duyệt.</Text>
        <Link asChild mt="4" color="blue.700">
          <NextLink href={`/tests/${test.id}`}>Về trang đề</NextLink>
        </Link>
      </Container>
    );
  }

  // Chấm lại theo đáp án hiện tại của đề, phòng khi đáp án đã được sửa sau lần làm bài.
  const score = scoreAttempt(test, attempt.answers);
  const minutes = attempt.submittedAt ? Math.max(1, Math.round((attempt.submittedAt - attempt.startedAt) / 60_000)) : 0;
  const counts = Object.fromEntries(
    FILTERS.map((f) => [
      f.value,
      groups.reduce((sum, ref) => sum + ref.group.questions.filter((q) => matches(f.value, q, attempt)).length, 0),
    ]),
  ) as Record<Filter, number>;
  const visible = groups.filter((ref) => ref.group.questions.some((q) => matches(filter, q, attempt)));

  return (
    <Container maxW="6xl" py="8">
      <Stack gap="8">
        <Box as="section" rounded="lg" borderWidth="1px" borderColor="gray.200" bg="white" p="6">
          <Link asChild fontSize="sm" color="blue.700">
            <NextLink href={`/tests/${test.id}`}>← {test.title}</NextLink>
          </Link>
          <Heading as="h1" size="2xl" mt="2">
            Kết quả bài thi
          </Heading>
          <Text mt="1" fontSize="sm" color="gray.600">
            Nộp lúc{" "}
            {new Date(attempt.submittedAt ?? attempt.startedAt).toLocaleString("vi-VN", {
              dateStyle: "short",
              timeStyle: "short",
            })}
            . Thời gian làm bài khoảng {minutes} phút.
            {attempt.timedOut && " Bài được nộp tự động khi hết giờ."}
          </Text>

          {score.gradable ? (
            <>
              <Flex mt="5" wrap="wrap" gap="4">
                <Box rounded="lg" bg="blue.600" px="5" py="4" color="white">
                  <Text fontSize="sm" opacity="0.9">
                    Tổng điểm ước tính
                  </Text>
                  <Text fontSize="3xl" fontWeight="bold" fontVariantNumeric="tabular-nums">
                    {score.total}
                    <Text as="span" fontSize="md" fontWeight="normal" opacity="0.8">
                      {" "}
                      / {score.sections.length * 495}
                    </Text>
                  </Text>
                </Box>
                {score.sections.map((s) => (
                  <Box key={s.kind} rounded="lg" borderWidth="1px" borderColor="gray.200" px="5" py="4">
                    <Text fontSize="sm" color="gray.500">
                      {SECTION_INFO[s.kind].name}
                    </Text>
                    <Text fontSize="2xl" fontWeight="bold" fontVariantNumeric="tabular-nums">
                      {s.scaled}
                      <Text as="span" fontSize="md" fontWeight="normal" color="gray.500">
                        {" "}
                        / 495
                      </Text>
                    </Text>
                    <Text fontSize="sm" color="gray.600">
                      Đúng {s.correct}/{s.total} câu
                    </Text>
                  </Box>
                ))}
              </Flex>
              <Text mt="3" fontSize="xs" color="gray.500">
                Điểm được quy đổi tuyến tính từ tỉ lệ câu đúng. ETS không công bố bảng quy đổi chính thức, nên đây chỉ
                là điểm ước tính.
                {test.status === "draft" && " Đề này là đề nháp và có ít câu hơn đề thật, nên điểm chỉ để tham khảo."}
              </Text>
            </>
          ) : (
            <Text mt="4" rounded="md" bg="orange.50" px="3" py="2" fontSize="sm" color="orange.900">
              Đề chưa có đủ đáp án, nên web chưa chấm điểm được. Bạn vẫn xem lại được bài làm bên dưới.
            </Text>
          )}

          <Table.Root mt="6" size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Part</Table.ColumnHeader>
                <Table.ColumnHeader>Đúng</Table.ColumnHeader>
                <Table.ColumnHeader>Đã làm</Table.ColumnHeader>
                <Table.ColumnHeader w="1/3">Tỉ lệ đúng</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {score.sections.flatMap((s) =>
                s.parts.map((p) => {
                  const rate = p.total ? p.correct / p.total : 0;
                  return (
                    <Table.Row key={p.part}>
                      <Table.Cell>
                        Part {p.part} · {PART_INFO[p.part].name}
                      </Table.Cell>
                      <Table.Cell fontVariantNumeric="tabular-nums">
                        {score.gradable ? `${p.correct}/${p.total}` : "–"}
                      </Table.Cell>
                      <Table.Cell fontVariantNumeric="tabular-nums">
                        {p.answered}/{p.total}
                      </Table.Cell>
                      <Table.Cell>
                        {score.gradable && (
                          <HStack gap="2">
                            <Progress.Root flex="1" size="sm" colorPalette="blue" value={Math.round(rate * 100)}>
                              <Progress.Track>
                                <Progress.Range />
                              </Progress.Track>
                            </Progress.Root>
                            <Text w="10" textAlign="right" fontVariantNumeric="tabular-nums">
                              {Math.round(rate * 100)}%
                            </Text>
                          </HStack>
                        )}
                      </Table.Cell>
                    </Table.Row>
                  );
                }),
              )}
            </Table.Body>
          </Table.Root>

          <HStack mt="6" gap="3">
            <Button asChild colorPalette="blue">
              <NextLink href={`/tests/${test.id}/exam`}>Làm lại đề</NextLink>
            </Button>
            <Button asChild variant="outline">
              <NextLink href="/">Về danh sách đề</NextLink>
            </Button>
          </HStack>
        </Box>

        <Box as="section">
          <Flex mb="4" wrap="wrap" align="center" gap="2">
            <Heading as="h2" size="lg" mr="2">
              Xem lại bài
            </Heading>
            {FILTERS.map((f) => (
              <Button
                key={f.value}
                size="sm"
                rounded="full"
                variant={filter === f.value ? "solid" : "outline"}
                colorPalette="gray"
                bg={filter === f.value ? undefined : "white"}
                fontWeight="normal"
                onClick={() => setFilter(f.value)}
              >
                {f.label} ({counts[f.value]})
              </Button>
            ))}
          </Flex>

          {visible.length === 0 ? (
            <Text fontSize="sm" color="gray.500">
              Không có câu nào trong mục này.
            </Text>
          ) : (
            <Stack gap="6">
              {visible.map((ref) => (
                <Box key={ref.index} rounded="lg" borderWidth="1px" borderColor="gray.200" bg="white" p="5">
                  <GroupView
                    testId={test.id}
                    groupRef={ref}
                    extra={
                      ref.section === "listening" && (audioUrl || ref.group.transcript) ? (
                        <Stack gap="3">
                          {audioUrl && <AudioPlayer src={audioUrl} clip={ref.group.clip} />}
                          {ref.group.transcript && <Transcript text={ref.group.transcript} />}
                        </Stack>
                      ) : null
                    }
                  >
                    {ref.group.questions.map((q) => (
                      <QuestionBlock
                        key={q.number}
                        part={ref.part}
                        question={q}
                        selected={attempt.answers[q.number]}
                        flagged={attempt.flagged.includes(q.number)}
                        reveal
                      />
                    ))}
                  </GroupView>
                </Box>
              ))}
            </Stack>
          )}
        </Box>
      </Stack>
    </Container>
  );
}

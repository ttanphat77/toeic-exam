"use client";

import { Box, Button, Container, Flex, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useMemo, useState } from "react";
import { AudioPlayer } from "@/components/AudioPlayer";
import { GroupView } from "@/components/GroupView";
import { QuestionBlock } from "@/components/QuestionBlock";
import { Transcript } from "@/components/Transcript";
import type { Test } from "@/lib/schema";
import { flattenGroups, listeningAudioUrl, rangeLabel } from "@/lib/test-utils";
import type { OptionLabel, PartNumber } from "@/lib/toeic";

/** Luyện một part: không tính giờ, hiện đáp án ngay sau mỗi câu. */
export function PracticeClient({ test, part, partName }: { test: Test; part: PartNumber; partName: string }) {
  const groups = useMemo(() => flattenGroups(test).filter((g) => g.part === part), [test, part]);
  const audioUrl = listeningAudioUrl(test);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, OptionLabel>>({});

  const questions = groups.flatMap((g) => g.group.questions);
  const answeredCount = questions.filter((q) => answers[q.number]).length;
  const correctCount = questions.filter((q) => q.answer && answers[q.number] === q.answer).length;

  const header = (
    <Box mb="6">
      <Link asChild fontSize="sm" color="blue.700">
        <NextLink href={`/tests/${test.id}`}>← {test.title}</NextLink>
      </Link>
      <Flex mt="2" wrap="wrap" align="baseline" columnGap="4" rowGap="1">
        <Heading as="h1" size="xl">
          Luyện Part {part}: {partName}
        </Heading>
        <Text fontSize="sm" color="gray.600">
          Đã làm {answeredCount}/{questions.length} · Đúng {correctCount}
        </Text>
      </Flex>
    </Box>
  );

  if (index >= groups.length) {
    return (
      <Container maxW="3xl" py="8">
        {header}
        <Box rounded="lg" borderWidth="1px" borderColor="gray.200" bg="white" p="6" textAlign="center">
          <Text fontSize="lg" fontWeight="semibold">
            Bạn đã làm xong Part {part}.
          </Text>
          <Text mt="2" color="gray.600">
            Đúng {correctCount}/{questions.length} câu.
          </Text>
          <HStack mt="5" justify="center" gap="3">
            <Button
              colorPalette="blue"
              onClick={() => {
                setAnswers({});
                setIndex(0);
              }}
            >
              Luyện lại
            </Button>
            <Button asChild variant="outline">
              <NextLink href={`/tests/${test.id}`}>Chọn part khác</NextLink>
            </Button>
          </HStack>
        </Box>
      </Container>
    );
  }

  const current = groups[index];
  const groupDone = current.group.questions.every((q) => answers[q.number]);
  const listening = current.section === "listening";

  return (
    <Container maxW="7xl" py="8">
      {header}
      <Box rounded="lg" borderWidth="1px" borderColor="gray.200" bg="white" p="5">
        <Text mb="3" fontSize="sm" color="gray.500">
          Nhóm {index + 1}/{groups.length} · Câu {rangeLabel(current.first, current.last)}
        </Text>
        <GroupView
          testId={test.id}
          groupRef={current}
          extra={
            listening ? (
              <Stack gap="3">
                {audioUrl ? (
                  <>
                    <AudioPlayer key={current.index} src={audioUrl} clip={current.group.clip} />
                    {!current.group.clip && (
                      <Text fontSize="sm" color="orange.700">
                        Nhóm này chưa có mốc thời gian, nên trình phát mở cả file audio Listening.
                      </Text>
                    )}
                  </>
                ) : (
                  <Text fontSize="sm" color="orange.700">
                    Đề này chưa có audio Listening.
                  </Text>
                )}
                {groupDone && current.group.transcript && <Transcript text={current.group.transcript} defaultOpen />}
              </Stack>
            ) : null
          }
        >
          {current.group.questions.map((q) => (
            <QuestionBlock
              key={q.number}
              part={current.part}
              question={q}
              selected={answers[q.number]}
              onSelect={answers[q.number] ? undefined : (label) => setAnswers((a) => ({ ...a, [q.number]: label }))}
              reveal={!!answers[q.number]}
            />
          ))}
        </GroupView>
      </Box>

      <Flex as="nav" mt="6" align="center" justify="space-between">
        <Button variant="outline" bg="white" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          ← Nhóm trước
        </Button>
        <Button
          colorPalette="gray"
          onClick={() => {
            setIndex(index + 1);
            window.scrollTo({ top: 0 });
          }}
        >
          {index < groups.length - 1 ? "Nhóm sau →" : "Xem kết quả"}
        </Button>
      </Flex>
    </Container>
  );
}

"use client";

import {
  Box,
  Button,
  Container,
  Dialog,
  Flex,
  Grid,
  Heading,
  HStack,
  Link,
  List,
  Portal,
  SegmentGroup,
  Stack,
  Text,
} from "@chakra-ui/react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { browser, flushSync } from "react-dom";
import { AudioPlayer } from "@/components/AudioPlayer";
import { GroupView } from "@/components/GroupView";
import { QuestionBlock } from "@/components/QuestionBlock";
import {
  createAttempt,
  findActiveAttempt,
  removeAttempt,
  saveAttempt,
  type Attempt,
  type ListeningView,
} from "@/lib/attempts";
import type { Test } from "@/lib/schema";
import { scoreAttempt } from "@/lib/scoring";
import { flattenGroups, listeningAudioUrl, rangeLabel, type GroupRef } from "@/lib/test-utils";
import type { OptionLabel } from "@/lib/toeic";
import { Palette } from "./Palette";

function subscribeClock(onTick: () => void) {
  const id = window.setInterval(onTick, 250);
  return () => window.clearInterval(id);
}

/** Thời gian hiện tại tính bằng giây. Component tự vẽ lại mỗi khi sang giây mới. */
function useNowSeconds() {
  return useSyncExternalStore(
    subscribeClock,
    () => Math.floor(Date.now() / 1000),
    () => 0,
  );
}

function formatClock(totalSeconds: number) {
  const s = Math.max(0, totalSeconds);
  const minutes = Math.floor(s / 60);
  return `${String(minutes).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function countIn(groups: GroupRef[]) {
  return groups.reduce((sum, ref) => sum + ref.group.questions.length, 0);
}

export function ExamClient({ test }: { test: Test }) {
  use(browser("Bài làm được lưu trong localStorage."));

  const groups = useMemo(() => flattenGroups(test), [test]);
  const hasListening = groups.some((g) => g.section === "listening");
  const readingMinutes = test.sections.find((s) => s.kind === "reading")?.timeLimitMinutes ?? 0;

  const [attempt, setAttempt] = useState<Attempt | null>(() => findActiveAttempt(test.id) ?? null);
  // Người dùng phải bấm nút để bắt đầu. Cú bấm này cho phép trình duyệt tự phát audio.
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (attempt) saveAttempt(attempt);
  }, [attempt]);

  if (attempt && running && attempt.phase === "submitted") {
    return (
      <Container maxW="md" py="16" textAlign="center">
        <Text fontSize="lg" fontWeight="semibold">
          Bạn đã nộp bài.
        </Text>
        <HStack mt="6" justify="center" gap="3">
          <Button asChild colorPalette="blue">
            <NextLink href={`/tests/${test.id}/result?attempt=${attempt.id}`}>Xem kết quả</NextLink>
          </Button>
          <Button
            variant="outline"
            bg="white"
            onClick={() => {
              setAttempt(null);
              setRunning(false);
            }}
          >
            Làm lại đề
          </Button>
        </HStack>
      </Container>
    );
  }

  const active = attempt && attempt.phase !== "submitted" ? attempt : null;

  if (active && running) {
    return (
      <ExamRunner
        test={test}
        groups={groups}
        attempt={active}
        setAttempt={setAttempt}
        readingMinutes={readingMinutes}
      />
    );
  }

  return (
    <StartScreen
      test={test}
      groups={groups}
      active={active}
      readingMinutes={readingMinutes}
      onStart={() => {
        setAttempt(createAttempt(test.id, hasListening, readingMinutes));
        setRunning(true);
      }}
      onResume={() => setRunning(true)}
      onDiscard={() => {
        if (active && window.confirm("Bỏ bài đang làm dở? Các câu đã làm sẽ bị xóa.")) {
          removeAttempt(active.id);
          setAttempt(null);
        }
      }}
    />
  );
}

function StartScreen({
  test,
  groups,
  active,
  readingMinutes,
  onStart,
  onResume,
  onDiscard,
}: {
  test: Test;
  groups: GroupRef[];
  active: Attempt | null;
  readingMinutes: number;
  onStart: () => void;
  onResume: () => void;
  onDiscard: () => void;
}) {
  const listeningCount = countIn(groups.filter((g) => g.section === "listening"));
  const readingCount = countIn(groups.filter((g) => g.section === "reading"));

  return (
    <Container maxW="2xl" py="10">
      <Link asChild fontSize="sm" color="blue.700">
        <NextLink href={`/tests/${test.id}`}>← {test.title}</NextLink>
      </Link>
      <Heading as="h1" size="2xl" mt="2">
        Phòng thi
      </Heading>
      <List.Root mt="4" gap="1" ps="5" fontSize="sm" color="gray.700">
        {listeningCount > 0 && (
          <List.Item>
            Phần Listening có {listeningCount} câu. Audio phát liên tục, và bạn có thể tạm dừng hoặc tua audio. Bạn
            chọn hiện toàn bộ câu hỏi hoặc hiện từng câu, và bạn tự chuyển câu.
            {readingCount > 0 && " Khi làm xong, bạn tự bấm nút để sang phần Reading."}
          </List.Item>
        )}
        {readingCount > 0 && (
          <List.Item>
            Phần Reading có {readingCount} câu, làm trong {readingMinutes} phút. Khi hết giờ, bài được nộp tự động.
          </List.Item>
        )}
        <List.Item>Bài làm được lưu trên trình duyệt này. Nếu lỡ tải lại trang, bạn vẫn làm tiếp được.</List.Item>
      </List.Root>
      {listeningCount > 0 && (
        <Text mt="4" rounded="md" bg="blue.50" px="3" py="2" fontSize="sm" color="blue.900">
          Hãy bật loa hoặc đeo tai nghe trước khi bắt đầu.
        </Text>
      )}

      {active ? (
        <Box mt="6" rounded="lg" borderWidth="1px" borderColor="orange.300" bg="orange.50" p="4">
          <Text fontSize="sm" color="orange.900">
            Bạn có một bài đang làm dở, bắt đầu lúc{" "}
            {new Date(active.startedAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}.
            {active.phase === "listening" && " Audio sẽ phát tiếp từ gần chỗ bạn dừng."}
          </Text>
          <HStack mt="3" gap="2">
            <Button colorPalette="blue" onClick={onResume}>
              Làm tiếp
            </Button>
            <Button variant="outline" bg="white" onClick={onDiscard}>
              Bỏ bài này
            </Button>
          </HStack>
        </Box>
      ) : (
        <Button mt="6" size="lg" colorPalette="blue" onClick={onStart}>
          Bắt đầu làm bài
        </Button>
      )}
    </Container>
  );
}

function ExamRunner({
  test,
  groups,
  attempt,
  setAttempt,
  readingMinutes,
}: {
  test: Test;
  groups: GroupRef[];
  attempt: Attempt;
  setAttempt: Dispatch<SetStateAction<Attempt | null>>;
  readingMinutes: number;
}) {
  const router = useRouter();
  const listening = useMemo(() => groups.filter((g) => g.section === "listening"), [groups]);
  const reading = useMemo(() => groups.filter((g) => g.section === "reading"), [groups]);
  const [confirming, setConfirming] = useState<"submit" | "reading" | null>(null);
  const audioUrl = listeningAudioUrl(test);
  const nowSec = useNowSeconds();

  const update = useCallback(
    (fn: (a: Attempt) => Attempt) => setAttempt((prev) => (prev ? fn(prev) : prev)),
    [setAttempt],
  );

  const submit = useCallback(
    (timedOut: boolean) => {
      const done: Attempt = {
        ...attempt,
        phase: "submitted",
        submittedAt: Date.now(),
        timedOut,
        score: scoreAttempt(test, attempt.answers),
      };
      saveAttempt(done);
      setAttempt(done);
      router.push(`/tests/${test.id}/result?attempt=${done.id}`);
    },
    [attempt, router, setAttempt, test],
  );

  const remaining =
    attempt.phase === "reading" && attempt.readingDeadline !== null
      ? Math.ceil(attempt.readingDeadline / 1000) - nowSec
      : null;
  const timeUp = remaining !== null && nowSec > 0 && remaining <= 0;

  useEffect(() => {
    if (timeUp) submit(true);
  }, [timeUp, submit]);

  const isListening = attempt.phase === "listening";
  const showAll = isListening && attempt.listeningView === "all";
  const listeningViewIndex = Math.min(attempt.listeningViewIndex, listening.length - 1);
  // Nhóm đang hiện trên màn hình. Khi hiện toàn bộ câu hỏi Listening thì không có nhóm nào riêng.
  const viewing = !isListening ? reading[attempt.readingIndex] : showAll ? undefined : listening[listeningViewIndex];
  if (!isListening && !viewing) return null;

  const total = countIn(groups);
  const answered = Object.keys(attempt.answers).length;
  const listeningUnanswered = listening
    .flatMap((ref) => ref.group.questions)
    .filter((q) => attempt.answers[q.number] === undefined).length;

  // Người làm bài tự bấm nút để sang phần Reading. Audio phát hết thì bài vẫn ở phần Listening.
  const startReading = () => {
    update((a) => ({
      ...a,
      phase: "reading",
      readingIndex: 0,
      readingDeadline: Date.now() + readingMinutes * 60_000,
    }));
    setConfirming(null);
    window.scrollTo({ top: 0 });
  };

  const answer = (number: number, label: OptionLabel) =>
    update((a) => ({ ...a, answers: { ...a.answers, [number]: label } }));
  const toggleFlag = (number: number) =>
    update((a) => ({
      ...a,
      flagged: a.flagged.includes(number) ? a.flagged.filter((n) => n !== number) : [...a.flagged, number],
    }));
  const goReading = (index: number) => {
    update((a) => ({ ...a, readingIndex: index }));
    window.scrollTo({ top: 0 });
  };
  const goListening = (index: number) => {
    update((a) => ({ ...a, listeningViewIndex: index }));
    window.scrollTo({ top: 0 });
  };
  const scrollToGroup = (ref: GroupRef, behavior: ScrollBehavior = "smooth") =>
    document.getElementById(`group-${ref.index}`)?.scrollIntoView({ behavior, block: "start" });

  const setListeningView = (next: ListeningView) => {
    if (next === attempt.listeningView) return;
    if (next === "single") {
      update((a) => ({ ...a, listeningView: "single" }));
      window.scrollTo({ top: 0 });
    } else {
      // Chuyển sang hiện toàn bộ thì cuộn tới nhóm đang xem. Trang phải được vẽ lại trước khi cuộn.
      const target = viewing;
      flushSync(() => update((a) => ({ ...a, listeningView: "all" })));
      if (target) scrollToGroup(target, "instant");
    }
  };

  const renderGroup = (ref: GroupRef) => (
    <GroupView testId={test.id} groupRef={ref}>
      {ref.group.questions.map((q) => (
        <QuestionBlock
          key={q.number}
          part={ref.part}
          question={q}
          selected={attempt.answers[q.number]}
          onSelect={(label) => answer(q.number, label)}
          flagged={attempt.flagged.includes(q.number)}
          onToggleFlag={() => toggleFlag(q.number)}
        />
      ))}
    </GroupView>
  );

  const listeningNote = (
    <Text fontSize="sm" color="gray.500">
      {reading.length > 0
        ? "Khi làm xong phần Listening, bạn bấm nút “Sang phần Reading” ở đầu trang."
        : "Khi làm xong, bạn bấm nút “Nộp bài” ở đầu trang."}
    </Text>
  );

  return (
    <Flex flex="1" direction="column">
      <Box
        position="sticky"
        top="0"
        zIndex="sticky"
        borderBottomWidth="1px"
        borderColor="gray.200"
        bg="white/95"
        backdropFilter="blur(8px)"
      >
        <Flex mx="auto" maxW="7xl" wrap="wrap" align="center" columnGap="6" rowGap="2" px="4" py="2">
          <Box minW="0">
            <Text truncate fontSize="sm" fontWeight="semibold">
              {test.title}
            </Text>
            <Text fontSize="xs" color="gray.500">
              {isListening ? "Listening" : "Reading"}
              {viewing && ` · Câu ${rangeLabel(viewing.first, viewing.last)}`}
            </Text>
          </Box>
          <HStack ml="auto" gap="4">
            {remaining !== null && (
              <Text
                fontFamily="mono"
                fontSize="lg"
                fontWeight="semibold"
                fontVariantNumeric="tabular-nums"
                color={remaining <= 300 ? "red.600" : undefined}
                title="Thời gian còn lại"
              >
                {formatClock(remaining)}
              </Text>
            )}
            <Text fontSize="sm" color="gray.600">
              Đã làm {answered}/{total}
            </Text>
            {isListening && reading.length > 0 && (
              <Button size="sm" variant="outline" bg="white" onClick={() => setConfirming("reading")}>
                Sang phần Reading
              </Button>
            )}
            <Button size="sm" colorPalette="blue" onClick={() => setConfirming("submit")}>
              Nộp bài
            </Button>
          </HStack>
        </Flex>
        {isListening && (
          <Box borderTopWidth="1px" borderColor="gray.200" bg="gray.50">
            <Flex
              mx="auto"
              maxW="7xl"
              wrap="wrap"
              align="center"
              columnGap="6"
              rowGap="2"
              px="4"
              py="2"
              fontSize="sm"
            >
              {audioUrl ? (
                <AudioPlayer
                  src={audioUrl}
                  autoPlay
                  startAt={attempt.listeningPosition}
                  label="Audio Listening"
                  onPosition={(seconds) => update((a) => ({ ...a, listeningPosition: seconds }))}
                />
              ) : (
                <Text flex="1" color="orange.700">
                  Đề này chưa có audio Listening.
                </Text>
              )}
              <ViewToggle value={attempt.listeningView} onChange={setListeningView} />
            </Flex>
          </Box>
        )}
      </Box>

      <Grid
        mx="auto"
        w="full"
        maxW="7xl"
        flex="1"
        gap="8"
        px="4"
        py="6"
        templateColumns={{ base: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 17rem" }}
      >
        <div>
          {showAll ? (
            <>
              <Stack gap="6">
                {listening.map((ref) => (
                  <Box
                    as="section"
                    key={ref.index}
                    id={`group-${ref.index}`}
                    scrollMarginTop="36"
                    rounded="lg"
                    borderWidth="1px"
                    borderColor="gray.200"
                    bg="white"
                    p="5"
                  >
                    {renderGroup(ref)}
                  </Box>
                ))}
              </Stack>
              <Box mt="10" borderTopWidth="1px" borderColor="gray.200" pt="4">
                {listeningNote}
              </Box>
            </>
          ) : viewing && isListening ? (
            <>
              {renderGroup(viewing)}
              <GroupNav>
                <Button
                  variant="outline"
                  bg="white"
                  disabled={listeningViewIndex === 0}
                  onClick={() => goListening(listeningViewIndex - 1)}
                >
                  ← Câu trước
                </Button>
                <Button
                  colorPalette="gray"
                  disabled={listeningViewIndex >= listening.length - 1}
                  onClick={() => goListening(listeningViewIndex + 1)}
                >
                  Câu sau →
                </Button>
              </GroupNav>
              <Box mt="3">{listeningNote}</Box>
            </>
          ) : viewing ? (
            <>
              {renderGroup(viewing)}
              <GroupNav>
                <Button
                  variant="outline"
                  bg="white"
                  disabled={attempt.readingIndex === 0}
                  onClick={() => goReading(attempt.readingIndex - 1)}
                >
                  ← Nhóm trước
                </Button>
                {attempt.readingIndex < reading.length - 1 ? (
                  <Button colorPalette="gray" onClick={() => goReading(attempt.readingIndex + 1)}>
                    Nhóm sau →
                  </Button>
                ) : (
                  <Button colorPalette="blue" onClick={() => setConfirming("submit")}>
                    Nộp bài
                  </Button>
                )}
              </GroupNav>
            </>
          ) : null}
        </div>

        <Box as="aside" position={{ lg: "sticky" }} top={{ lg: "24" }} alignSelf={{ lg: "start" }}>
          <Palette
            groups={groups}
            attempt={attempt}
            currentIndex={viewing?.index ?? -1}
            canJump={(ref) => ref.section === attempt.phase}
            onJump={(ref) => {
              if (!isListening) goReading(reading.findIndex((r) => r.index === ref.index));
              else if (showAll) scrollToGroup(ref);
              else goListening(listening.findIndex((r) => r.index === ref.index));
            }}
          />
        </Box>
      </Grid>

      <ConfirmDialog
        open={confirming === "submit"}
        title="Nộp bài?"
        confirmLabel="Nộp bài"
        onCancel={() => setConfirming(null)}
        onConfirm={() => submit(false)}
      >
        <Text>{total - answered > 0 ? `Bạn còn ${total - answered} câu chưa làm.` : "Bạn đã làm hết các câu."}</Text>
        {isListening && <Text>Bạn vẫn đang ở phần Listening. Các câu chưa làm sẽ tính là bỏ trống.</Text>}
        <Text>Sau khi nộp, bạn không sửa bài được nữa.</Text>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirming === "reading"}
        title="Sang phần Reading?"
        confirmLabel="Sang phần Reading"
        onCancel={() => setConfirming(null)}
        onConfirm={startReading}
      >
        <Text>
          {listeningUnanswered > 0
            ? `Phần Listening còn ${listeningUnanswered} câu chưa làm.`
            : "Bạn đã làm hết các câu Listening."}
        </Text>
        <Text>Sau khi chuyển, audio dừng và bạn không quay lại phần Listening được.</Text>
        <Text>Phần Reading có {readingMinutes} phút. Đồng hồ bắt đầu đếm ngay khi bạn chuyển.</Text>
      </ConfirmDialog>
    </Flex>
  );
}

/** Thanh nút chuyển nhóm ở cuối trang. */
function GroupNav({ children }: { children: ReactNode }) {
  return (
    <Flex as="nav" mt="10" align="center" justify="space-between" borderTopWidth="1px" borderColor="gray.200" pt="4">
      {children}
    </Flex>
  );
}

/** Nút chọn cách hiện câu hỏi Listening. */
function ViewToggle({ value, onChange }: { value: ListeningView; onChange: (v: ListeningView) => void }) {
  return (
    <HStack gap="2" color="gray.500">
      <Text>Hiện câu hỏi</Text>
      <SegmentGroup.Root
        size="sm"
        value={value}
        onValueChange={(e) => {
          if (e.value === "all" || e.value === "single") onChange(e.value);
        }}
        aria-label="Cách hiện câu hỏi"
      >
        <SegmentGroup.Indicator />
        <SegmentGroup.Items
          items={[
            { value: "all", label: "Toàn bộ" },
            { value: "single", label: "Từng câu" },
          ]}
        />
      </SegmentGroup.Root>
    </HStack>
  );
}

function ConfirmDialog({
  open,
  title,
  confirmLabel,
  onCancel,
  onConfirm,
  children,
}: {
  open: boolean;
  title: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(e) => {
        if (!e.open) onCancel();
      }}
      placement="center"
      size="sm"
      role="alertdialog"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{title}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap="1" fontSize="sm" color="gray.600">
                {children}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="outline" onClick={onCancel}>
                Làm tiếp
              </Button>
              <Button colorPalette="blue" onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

import { Button, Flex, Stack, Text } from "@chakra-ui/react";
import type { Attempt } from "@/lib/attempts";
import type { GroupRef } from "@/lib/test-utils";
import { PART_INFO, type PartNumber } from "@/lib/toeic";

/** Bảng số câu. Câu đã làm tô xanh, câu đánh dấu có viền vàng, nhóm đang xem có viền đen. */
export function Palette({
  groups,
  attempt,
  currentIndex,
  canJump,
  onJump,
}: {
  groups: GroupRef[];
  attempt: Attempt;
  /** Vị trí của nhóm đang hiện, tính trong toàn đề. */
  currentIndex: number;
  canJump: (ref: GroupRef) => boolean;
  onJump: (ref: GroupRef) => void;
}) {
  const byPart = new Map<PartNumber, GroupRef[]>();
  for (const ref of groups) byPart.set(ref.part, [...(byPart.get(ref.part) ?? []), ref]);

  return (
    <Stack gap="4">
      {[...byPart.entries()].map(([part, refs]) => (
        <div key={part}>
          <Text mb="1.5" fontSize="xs" fontWeight="semibold" color="gray.500">
            Part {part} · {PART_INFO[part].name}
          </Text>
          <Flex wrap="wrap" gap="1.5">
            {refs.flatMap((ref) =>
              ref.group.questions.map((q) => {
                const answered = attempt.answers[q.number] !== undefined;
                const flagged = attempt.flagged.includes(q.number);
                const current = ref.index === currentIndex;
                return (
                  <Button
                    key={q.number}
                    size="xs"
                    h="8"
                    w="9"
                    minW="9"
                    px="0"
                    rounded="sm"
                    fontVariantNumeric="tabular-nums"
                    variant={answered ? "solid" : "outline"}
                    colorPalette={answered ? "blue" : "gray"}
                    bg={answered ? undefined : "white"}
                    boxShadow={
                      flagged
                        ? "0 0 0 1px var(--chakra-colors-white), 0 0 0 3px var(--chakra-colors-yellow-400)"
                        : undefined
                    }
                    outline={current ? "2px solid" : undefined}
                    outlineColor={current ? "gray.900" : undefined}
                    outlineOffset={current ? "4px" : undefined}
                    disabled={!canJump(ref)}
                    _disabled={{ opacity: 1, cursor: "not-allowed" }}
                    onClick={() => onJump(ref)}
                    title={flagged ? "Đã đánh dấu" : undefined}
                  >
                    {q.number}
                  </Button>
                );
              }),
            )}
          </Flex>
        </div>
      ))}
    </Stack>
  );
}

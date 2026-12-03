import { Box, Button, Circle, Flex, Text } from "@chakra-ui/react";
import type { Question } from "@/lib/schema";
import { BLANK, optionLabelsFor, type OptionLabel, type PartNumber } from "@/lib/toeic";
import { Markdown } from "./Markdown";

function Prompt({ text }: { text: string }) {
  const [before, after] = text.split(BLANK);
  if (after === undefined) return <>{text}</>;
  return (
    <>
      {before}
      <Box
        as="span"
        mx="1"
        display="inline-block"
        w="20"
        borderBottomWidth="2px"
        borderColor="gray.500"
        verticalAlign="baseline"
        aria-label="chỗ trống"
      />
      {after}
    </>
  );
}

type Props = {
  part: PartNumber;
  question: Question;
  selected?: OptionLabel;
  onSelect?: (label: OptionLabel) => void;
  /** Hiện đáp án đúng, đáp án đã chọn và lời giải thích. */
  reveal?: boolean;
  flagged?: boolean;
  onToggleFlag?: () => void;
};

export function QuestionBlock({ part, question, selected, onSelect, reveal, flagged, onToggleFlag }: Props) {
  const labels = optionLabelsFor(part);
  const lettersOnly = !question.options;
  const correct = question.answer;

  return (
    <Box id={`q-${question.number}`} scrollMarginTop="24">
      <Flex mb="2" align="flex-start" gap="3">
        <Text flex="1" fontWeight="medium" color="gray.900">
          <Text as="span" mr="2" fontWeight="bold">
            {question.number}.
          </Text>
          {question.prompt ? (
            <Prompt text={question.prompt} />
          ) : (
            <Text as="span" color="gray.500">
              Chọn đáp án
            </Text>
          )}
        </Text>
        {onToggleFlag && (
          <Button
            size="2xs"
            flexShrink="0"
            variant={flagged ? "subtle" : "outline"}
            colorPalette={flagged ? "orange" : "gray"}
            onClick={onToggleFlag}
          >
            {flagged ? "Đã đánh dấu" : "Đánh dấu"}
          </Button>
        )}
      </Flex>

      <Flex direction={lettersOnly ? "row" : "column"} wrap="wrap" gap={lettersOnly ? "2" : "1.5"}>
        {labels.map((label, i) => {
          const isSelected = selected === label;
          const isCorrect = reveal && correct === label;
          const isWrong = reveal && isSelected && correct !== undefined && correct !== label;
          const tone = isWrong ? "red" : isCorrect ? "green" : isSelected ? "blue" : null;
          return (
            <Button
              key={label}
              variant="outline"
              size="sm"
              h="auto"
              minH="9"
              px="3"
              py="1.5"
              gap="2"
              w={lettersOnly ? "auto" : "full"}
              justifyContent="flex-start"
              alignItems="flex-start"
              textAlign="left"
              whiteSpace="normal"
              fontWeight="normal"
              color="gray.900"
              borderColor={tone ? `${tone}.600` : "gray.300"}
              bg={tone ? `${tone}.50` : "white"}
              _hover={onSelect ? { borderColor: tone ? `${tone}.600` : "blue.400" } : undefined}
              disabled={!onSelect}
              _disabled={{ opacity: 1, cursor: "default" }}
              onClick={() => onSelect?.(label)}
            >
              <Circle
                size="5"
                flexShrink="0"
                fontSize="xs"
                fontWeight="bold"
                bg={tone ? `${tone}.600` : "gray.200"}
                color={tone ? "white" : "gray.700"}
              >
                {label}
              </Circle>
              {!lettersOnly && (
                <Text as="span" pt="1px">
                  {question.options?.[i]}
                </Text>
              )}
            </Button>
          );
        })}
      </Flex>

      {reveal && (
        <Box mt="2" rounded="md" bg="gray.100" px="3" py="2" fontSize="sm" color="gray.700">
          <Text mb="1" fontWeight="medium">
            {correct === undefined ? (
              <Text as="span" color="gray.500" fontWeight="normal">
                Câu này chưa có đáp án.
              </Text>
            ) : !selected ? (
              <Text as="span" color="orange.700">
                Bạn bỏ trống. Đáp án đúng là {correct}.
              </Text>
            ) : selected === correct ? (
              <Text as="span" color="green.700">
                Bạn chọn đúng ({correct}).
              </Text>
            ) : (
              <Text as="span" color="red.700">
                Bạn chọn {selected}. Đáp án đúng là {correct}.
              </Text>
            )}
          </Text>
          {question.explanation && <Markdown text={question.explanation} />}
        </Box>
      )}
    </Box>
  );
}

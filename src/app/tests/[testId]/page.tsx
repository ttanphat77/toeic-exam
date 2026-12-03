import type { Metadata } from "next";
import { Box, Button, Container, Flex, Heading, Link, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AttemptHistory } from "@/components/AttemptHistory";
import { StatusBadge } from "@/components/StatusBadge";
import { getTest, getTests } from "@/lib/tests";
import { PART_INFO, SECTION_INFO } from "@/lib/toeic";

export function generateStaticParams() {
  return getTests().map((t) => ({ testId: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/tests/[testId]">): Promise<Metadata> {
  const { testId } = await params;
  return { title: getTest(testId)?.title ?? "Không tìm thấy đề" };
}

export default function TestPage({ params }: PageProps<"/tests/[testId]">) {
  return (
    <Container maxW="4xl" py="8">
      <Link asChild fontSize="sm" color="blue.700">
        <NextLink href="/">← Danh sách đề</NextLink>
      </Link>
      {/* params nằm trong Suspense để phần khung trang dùng chung được cho mọi đề khi điều hướng. */}
      <Suspense
        fallback={
          <Text mt="4" fontSize="sm" color="gray.500">
            Đang tải đề…
          </Text>
        }
      >
        <TestDetails params={params} />
      </Suspense>
    </Container>
  );
}

async function TestDetails({ params }: Pick<PageProps<"/tests/[testId]">, "params">) {
  const { testId } = await params;
  const test = getTest(testId);
  if (!test) notFound();

  return (
    <Stack mt="2" gap="8">
      <Box>
        <Flex align="center" gap="3">
          <Heading as="h1" size="2xl">
            {test.title}
          </Heading>
          <StatusBadge status={test.status} />
        </Flex>
        {test.status === "draft" && (
          <Text mt="2" fontSize="sm" color="orange.800">
            Đây là đề nháp. Đề có thể có ít câu hơn đề thật, nên điểm quy đổi chỉ để tham khảo.
          </Text>
        )}
      </Box>

      <Box as="section" rounded="lg" borderWidth="1px" borderColor="gray.200" bg="white" p="5">
        <Heading as="h2" size="lg">
          Thi thử
        </Heading>
        <Text mt="1" fontSize="sm" color="gray.600">
          Bạn làm cả đề theo đúng trình tự như thi thật. Audio Listening phát liên tục, và bạn có thể tạm dừng hoặc tua
          audio. Phần Reading có đồng hồ đếm ngược và tự nộp bài khi hết giờ.
        </Text>
        <Button asChild mt="4" colorPalette="blue">
          <NextLink href={`/tests/${test.id}/exam`}>Vào phòng thi</NextLink>
        </Button>
      </Box>

      <Box as="section" rounded="lg" borderWidth="1px" borderColor="gray.200" bg="white" p="5">
        <Heading as="h2" size="lg">
          Luyện theo part
        </Heading>
        <Text mt="1" fontSize="sm" color="gray.600">
          Chế độ này không tính giờ. Đáp án và lời giải thích hiện ngay sau mỗi câu.
        </Text>
        <Stack mt="4" gap="4">
          {test.sections.map((section) => (
            <div key={section.kind}>
              <Heading as="h3" size="sm" color="gray.500">
                {SECTION_INFO[section.kind].name}
              </Heading>
              <SimpleGrid mt="2" gap="2" columns={{ base: 1, sm: 2 }}>
                {section.parts.map((part) => {
                  const count = part.groups.reduce((s, g) => s + g.questions.length, 0);
                  return (
                    <Flex
                      key={part.part}
                      asChild
                      align="center"
                      justify="space-between"
                      rounded="md"
                      borderWidth="1px"
                      borderColor="gray.200"
                      px="3"
                      py="2"
                      fontSize="sm"
                      _hover={{ borderColor: "blue.400", bg: "blue.50" }}
                    >
                      <NextLink href={`/tests/${test.id}/practice/${part.part}`}>
                        <span>
                          <Text as="span" fontWeight="medium">
                            Part {part.part}
                          </Text>{" "}
                          · {PART_INFO[part.part].name}
                        </span>
                        <Text as="span" color="gray.500">
                          {count} câu
                        </Text>
                      </NextLink>
                    </Flex>
                  );
                })}
              </SimpleGrid>
            </div>
          ))}
        </Stack>
      </Box>

      <Box as="section">
        <Heading as="h2" size="lg" mb="3">
          Các lần làm đề này
        </Heading>
        <Suspense
          fallback={
            <Text fontSize="sm" color="gray.500">
              Đang tải lịch sử bài làm…
            </Text>
          }
        >
          <AttemptHistory titles={{ [test.id]: test.title }} testId={test.id} />
        </Suspense>
      </Box>
    </Stack>
  );
}

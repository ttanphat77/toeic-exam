import { Box, Container, Flex, Heading, List, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { Suspense } from "react";
import { AttemptHistory } from "@/components/AttemptHistory";
import { StatusBadge } from "@/components/StatusBadge";
import { getTests } from "@/lib/tests";
import { SECTION_INFO } from "@/lib/toeic";

export default function Home() {
  const tests = getTests();
  const titles = Object.fromEntries(tests.map((t) => [t.id, t.title]));

  return (
    <Container maxW="6xl" py="8">
      <Stack gap="10">
        <Box as="section">
          <Heading as="h1" size="2xl">
            Danh sách đề
          </Heading>
          <SimpleGrid mt="4" gap="4" columns={{ base: 1, sm: 2, lg: 3 }}>
            {tests.map((test) => (
              <Box
                key={test.id}
                asChild
                display="block"
                rounded="lg"
                borderWidth="1px"
                borderColor="gray.200"
                bg="white"
                p="5"
                shadow="xs"
                transition="all 0.15s"
                _hover={{ borderColor: "blue.400", shadow: "md" }}
              >
                <NextLink href={`/tests/${test.id}`}>
                  <Flex align="center" justify="space-between" gap="2">
                    <Heading as="h2" size="lg">
                      {test.title}
                    </Heading>
                    <StatusBadge status={test.status} />
                  </Flex>
                  <List.Root variant="plain" mt="3" gap="1" fontSize="sm" color="gray.600">
                    {test.sections.map((section) => {
                      const count = section.parts.reduce(
                        (sum, part) => sum + part.groups.reduce((s, g) => s + g.questions.length, 0),
                        0,
                      );
                      return (
                        <List.Item key={section.kind}>
                          {SECTION_INFO[section.kind].name}: {count} câu
                          {section.kind === "reading" && `, ${section.timeLimitMinutes} phút`}
                        </List.Item>
                      );
                    })}
                  </List.Root>
                </NextLink>
              </Box>
            ))}
          </SimpleGrid>
        </Box>

        <Box as="section">
          <Heading as="h2" size="lg" mb="3">
            Bài làm gần đây
          </Heading>
          <Suspense
            fallback={
              <Text fontSize="sm" color="gray.500">
                Đang tải lịch sử bài làm…
              </Text>
            }
          >
            <AttemptHistory titles={titles} />
          </Suspense>
        </Box>
      </Stack>
    </Container>
  );
}

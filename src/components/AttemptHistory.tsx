"use client";

import { Box, Flex, Link, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { use } from "react";
import { browser } from "react-dom";
import { useAttempts } from "@/lib/attempts";

function formatDate(ms: number) {
  return new Date(ms).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

/** Lịch sử bài làm lưu trong trình duyệt. Chỉ hiện ở phía trình duyệt. */
export function AttemptHistory({ titles, testId }: { titles: Record<string, string>; testId?: string }) {
  use(browser("Lịch sử bài làm được lưu trong localStorage."));
  const attempts = useAttempts()
    .filter((a) => !testId || a.testId === testId)
    .filter((a) => titles[a.testId])
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, 10);

  if (attempts.length === 0) {
    return (
      <Text fontSize="sm" color="gray.500">
        Chưa có bài làm nào.
      </Text>
    );
  }

  return (
    <Box as="ul" borderWidth="1px" borderColor="gray.200" rounded="lg" bg="white" listStyleType="none">
      {attempts.map((a, i) => {
        const done = a.phase === "submitted";
        const score = a.score?.total;
        return (
          <Flex
            as="li"
            key={a.id}
            wrap="wrap"
            align="center"
            columnGap="4"
            rowGap="1"
            px="4"
            py="3"
            fontSize="sm"
            borderTopWidth={i > 0 ? "1px" : "0"}
            borderColor="gray.200"
          >
            {!testId && <Text fontWeight="medium">{titles[a.testId]}</Text>}
            <Text color="gray.500">{formatDate(a.startedAt)}</Text>
            {done ? (
              <Text color="gray.700">
                {score != null ? `Điểm ước tính: ${score}` : "Chưa chấm được"}
                {a.timedOut && " · Hết giờ"}
              </Text>
            ) : (
              <Text fontWeight="medium" color="orange.700">
                Đang làm dở
              </Text>
            )}
            <Link asChild ml="auto" fontWeight="medium" color="blue.700">
              <NextLink href={done ? `/tests/${a.testId}/result?attempt=${a.id}` : `/tests/${a.testId}/exam`}>
                {done ? "Xem kết quả" : "Làm tiếp"}
              </NextLink>
            </Link>
          </Flex>
        );
      })}
    </Box>
  );
}

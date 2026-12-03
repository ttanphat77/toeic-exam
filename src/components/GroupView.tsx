import { Box, Grid, Stack, Text } from "@chakra-ui/react";
import type { ReactNode } from "react";
import { partTitle, type GroupRef } from "@/lib/test-utils";
import { GroupMedia, hasMedia } from "./GroupMedia";

/**
 * Bố cục của một nhóm câu hỏi.
 * Nhóm có ảnh hoặc văn bản thì chia hai cột: ảnh bên trái, câu hỏi bên phải.
 * Nhóm không có ảnh thì hiện một cột ở giữa.
 */
export function GroupView({
  testId,
  groupRef,
  extra,
  children,
}: {
  testId: string;
  groupRef: GroupRef;
  /** Phần hiện phía trên câu hỏi, ví dụ trình phát audio hoặc transcript. */
  extra?: ReactNode;
  children: ReactNode;
}) {
  const header = (
    <Text mb="4" fontSize="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wide" color="blue.700">
      {partTitle(groupRef.part)}
    </Text>
  );
  const media = <GroupMedia testId={testId} groupRef={groupRef} />;

  if (!hasMedia(groupRef)) {
    return (
      <Box mx="auto" maxW="2xl">
        {header}
        <Stack gap="5">
          {media}
          {extra}
          {children}
        </Stack>
      </Box>
    );
  }

  return (
    <Box>
      {header}
      <Grid gap="8" templateColumns={{ base: "minmax(0, 1fr)", lg: "minmax(0, 1.3fr) minmax(0, 1fr)" }}>
        <Box>{media}</Box>
        <Stack gap="5">
          {extra}
          {children}
        </Stack>
      </Grid>
    </Box>
  );
}

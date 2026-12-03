import { Box, Stack, Text } from "@chakra-ui/react";
import NextImage from "next/image";
import { directionLine, mediaUrl, type GroupRef } from "@/lib/test-utils";

/** Dòng hướng dẫn, ảnh Part 1, hình vẽ Part 3, 4 và văn bản Part 6, 7 của một nhóm. */
export function GroupMedia({ testId, groupRef }: { testId: string; groupRef: GroupRef }) {
  const { group } = groupRef;
  const direction = directionLine(groupRef);
  const images = [...(group.image ? [{ ...group.image, label: undefined }] : []), ...(group.documents ?? [])];
  if (!direction && images.length === 0) return null;

  return (
    <Stack gap="4">
      {direction && (
        <Text fontSize="sm" fontWeight="semibold" color="gray.700">
          {direction}
        </Text>
      )}
      {images.map((img) => (
        <Box
          key={img.src}
          asChild
          display="block"
          w="full"
          maxW="2xl"
          h="auto"
          rounded="sm"
          borderWidth="1px"
          borderColor="gray.200"
          bg="white"
        >
          <NextImage
            src={mediaUrl(testId, img.src)}
            alt={img.label ? `Văn bản: ${img.label}` : `Hình của câu ${groupRef.first}`}
            width={img.width}
            height={img.height}
            unoptimized
          />
        </Box>
      ))}
    </Stack>
  );
}

export function hasMedia(groupRef: GroupRef): boolean {
  return !!groupRef.group.image || (groupRef.group.documents?.length ?? 0) > 0;
}

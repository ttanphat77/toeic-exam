"use client";

import { Collapsible } from "@chakra-ui/react";
import { Markdown } from "./Markdown";

export function Transcript({ text, defaultOpen = false }: { text: string; defaultOpen?: boolean }) {
  return (
    <Collapsible.Root
      defaultOpen={defaultOpen}
      borderWidth="1px"
      borderColor="gray.200"
      bg="white"
      rounded="md"
      px="3"
      py="2"
      fontSize="sm"
    >
      <Collapsible.Trigger fontWeight="medium" color="gray.700" cursor="pointer">
        <Collapsible.Context>{(api) => (api.open ? "▾ Transcript" : "▸ Transcript")}</Collapsible.Context>
      </Collapsible.Trigger>
      <Collapsible.Content>
        <Markdown text={text} mt="2" color="gray.800" />
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

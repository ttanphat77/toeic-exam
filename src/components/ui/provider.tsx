"use client";

import { ChakraProvider, createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";
import type { ReactNode } from "react";

// Web chỉ có giao diện sáng, nên Provider không cần bộ chuyển chế độ màu.
const config = defineConfig({
  globalCss: {
    body: { bg: "gray.50", color: "gray.900" },
  },
  theme: {
    tokens: {
      fonts: {
        heading: { value: "var(--font-inter), sans-serif" },
        body: { value: "var(--font-inter), sans-serif" },
      },
    },
  },
});

const system = createSystem(defaultConfig, config);

export function Provider({ children }: { children: ReactNode }) {
  return <ChakraProvider value={system}>{children}</ChakraProvider>;
}

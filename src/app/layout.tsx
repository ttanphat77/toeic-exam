import { Box, Container, Flex, Link } from "@chakra-ui/react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import NextLink from "next/link";
import { EmotionRegistry } from "@/components/ui/emotion-registry";
import { Provider } from "@/components/ui/provider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: { default: "Thi thử TOEIC", template: "%s · Thi thử TOEIC" },
  description: "Web thi thử và luyện TOEIC Listening & Reading.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={inter.variable}>
      <body>
        <EmotionRegistry>
          <Provider>
            <Flex direction="column" minH="100dvh">
              <Box as="header" borderBottomWidth="1px" borderColor="gray.200" bg="white">
                <Container maxW="6xl" px="4" h="14" display="flex" alignItems="center">
                  <Link asChild fontSize="lg" fontWeight="bold" color="blue.700" _hover={{ textDecoration: "none" }}>
                    <NextLink href="/">Thi thử TOEIC</NextLink>
                  </Link>
                </Container>
              </Box>
              <Flex as="main" direction="column" flex="1">
                {children}
              </Flex>
            </Flex>
          </Provider>
        </EmotionRegistry>
      </body>
    </html>
  );
}

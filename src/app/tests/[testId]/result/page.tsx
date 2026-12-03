import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Text } from "@chakra-ui/react";
import { Suspense } from "react";
import { getTest, getTests } from "@/lib/tests";
import { ResultClient } from "./ResultClient";

export function generateStaticParams() {
  return getTests().map((t) => ({ testId: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/tests/[testId]/result">): Promise<Metadata> {
  const { testId } = await params;
  return { title: `Kết quả: ${getTest(testId)?.title ?? ""}` };
}

export default function ResultPage({ params }: PageProps<"/tests/[testId]/result">) {
  return (
    <Suspense
      fallback={
        <Text px="4" py="10" textAlign="center" color="gray.500">
          Đang tải kết quả…
        </Text>
      }
    >
      <ResultLoader params={params} />
    </Suspense>
  );
}

async function ResultLoader({ params }: Pick<PageProps<"/tests/[testId]/result">, "params">) {
  const { testId } = await params;
  const test = getTest(testId);
  if (!test) notFound();
  return <ResultClient test={test} />;
}

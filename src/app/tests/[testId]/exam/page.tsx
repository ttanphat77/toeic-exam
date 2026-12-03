import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Text } from "@chakra-ui/react";
import { Suspense } from "react";
import { getTest, getTests } from "@/lib/tests";
import { ExamClient } from "./ExamClient";

export function generateStaticParams() {
  return getTests().map((t) => ({ testId: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/tests/[testId]/exam">): Promise<Metadata> {
  const { testId } = await params;
  return { title: `Thi thử: ${getTest(testId)?.title ?? ""}` };
}

export default function ExamPage({ params }: PageProps<"/tests/[testId]/exam">) {
  return (
    <Suspense
      fallback={
        <Text px="4" py="10" textAlign="center" color="gray.500">
          Đang mở phòng thi…
        </Text>
      }
    >
      <ExamLoader params={params} />
    </Suspense>
  );
}

async function ExamLoader({ params }: Pick<PageProps<"/tests/[testId]/exam">, "params">) {
  const { testId } = await params;
  const test = getTest(testId);
  if (!test) notFound();
  return <ExamClient test={test} />;
}

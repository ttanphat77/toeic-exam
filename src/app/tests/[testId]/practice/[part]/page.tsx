import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Text } from "@chakra-ui/react";
import { Suspense } from "react";
import { getTest, getTests } from "@/lib/tests";
import { PART_INFO, type PartNumber } from "@/lib/toeic";
import { PracticeClient } from "./PracticeClient";

export function generateStaticParams() {
  return getTests().flatMap((t) =>
    t.sections.flatMap((s) => s.parts.map((p) => ({ testId: t.id, part: String(p.part) }))),
  );
}

function findPart(testId: string, partParam: string) {
  const test = getTest(testId);
  const part = Number(partParam) as PartNumber;
  if (!test || !test.sections.some((s) => s.parts.some((p) => p.part === part))) return null;
  return { test, part };
}

export async function generateMetadata({ params }: PageProps<"/tests/[testId]/practice/[part]">): Promise<Metadata> {
  const { testId, part } = await params;
  const found = findPart(testId, part);
  return { title: found ? `Luyện Part ${found.part}: ${found.test.title}` : "Không tìm thấy" };
}

export default function PracticePage({ params }: PageProps<"/tests/[testId]/practice/[part]">) {
  return (
    <Suspense
      fallback={
        <Text px="4" py="10" textAlign="center" color="gray.500">
          Đang tải bài luyện…
        </Text>
      }
    >
      <PracticeLoader params={params} />
    </Suspense>
  );
}

async function PracticeLoader({ params }: Pick<PageProps<"/tests/[testId]/practice/[part]">, "params">) {
  const { testId, part } = await params;
  const found = findPart(testId, part);
  if (!found) notFound();

  return (
    <PracticeClient
      key={`${found.test.id}-${found.part}`}
      test={found.test}
      part={found.part}
      partName={PART_INFO[found.part].name}
    />
  );
}

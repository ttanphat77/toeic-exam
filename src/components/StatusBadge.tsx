import { Badge } from "@chakra-ui/react";
import type { Test } from "@/lib/schema";

export function StatusBadge({ status }: { status: Test["status"] }) {
  return status === "ready" ? (
    <Badge colorPalette="green" rounded="full" px="2">
      Sẵn sàng
    </Badge>
  ) : (
    <Badge colorPalette="orange" rounded="full" px="2">
      Nháp
    </Badge>
  );
}

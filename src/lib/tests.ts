import "server-only";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { TestSchema, type Test } from "./schema";
import { mediaFiles } from "./test-utils";

// Đọc và kiểm tra mọi đề trong src/data/tests khi build.
// Đề sai cấu trúc hoặc thiếu file ảnh, audio sẽ làm build thất bại.

const DATA_DIR = path.join(process.cwd(), "src", "data", "tests");
const PUBLIC_DIR = path.join(process.cwd(), "public", "tests");

function loadTestFile(file: string): Test {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf-8"));
  const result = TestSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Đề ${file} không hợp lệ:\n${z.prettifyError(result.error)}`);
  }
  const test = result.data;
  if (file !== `${test.id}.json`) {
    throw new Error(`File ${file} phải có tên trùng với id "${test.id}"`);
  }
  const missing = mediaFiles(test).filter((src) => !fs.existsSync(path.join(PUBLIC_DIR, test.id, src)));
  if (missing.length > 0) {
    throw new Error(`Đề ${test.id} thiếu file trong public/tests/${test.id}/: ${missing.join(", ")}`);
  }
  return test;
}

let cache: Test[] | null = null;

export function getTests(): Test[] {
  // Khi chạy dev, đọc lại file mỗi lần để thấy ngay thay đổi trong JSON.
  if (cache && process.env.NODE_ENV === "production") return cache;
  const files = fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();
  cache = files.map(loadTestFile);
  return cache;
}

export function getTest(id: string): Test | undefined {
  return getTests().find((t) => t.id === id);
}

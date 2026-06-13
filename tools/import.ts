import { readFileSync } from "node:fs";

import { queries, type UpsertWordInput } from "../src/server/db";
import type { Segment } from "../src/lib/types";

type ImportItem = UpsertWordInput & {
  word?: string;
  segments?: Segment[] | null;
};

const file = process.argv[2];
if (!file) {
  console.error("用法: npm run import -- <data.json>");
  process.exit(1);
}

let items: ImportItem[];
try {
  const parsed = JSON.parse(readFileSync(file, "utf8")) as unknown;
  if (!Array.isArray(parsed)) {
    console.error("JSON 顶层必须是数组");
    process.exit(1);
  }
  items = parsed as ImportItem[];
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`读取/解析失败: ${message}`);
  process.exit(1);
}

let ok = 0;
let withSeg = 0;
let warn = 0;

for (const item of items) {
  if (!item?.word) {
    console.warn("跳过：缺少 word ->", JSON.stringify(item));
    warn += 1;
    continue;
  }

  if (Array.isArray(item.segments) && item.segments.length > 0) {
    const joined = item.segments.map((segment) => segment.text).join("").toLowerCase();
    if (joined !== item.word.trim().toLowerCase()) {
      console.warn(`"${item.word}" 部件拼接为 "${joined}"，与原词不一致`);
      warn += 1;
    }
    withSeg += 1;
  }

  queries.upsertWord(item as UpsertWordInput);
  ok += 1;
}

const counts = queries.counts();
console.log(`\n导入完成：处理 ${ok} 个（其中带拆解 ${withSeg} 个，警告 ${warn} 条）`);
console.log(`数据库现状：共 ${counts.total} 个，已拆解 ${counts.done}，待拆解 ${counts.pending}\n`);


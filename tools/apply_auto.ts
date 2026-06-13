// @ts-nocheck
// 应用工作流产出的 data/auto/batch_*.json：
//   valid 词 -> 入库拆解；valid:false 的词（OCR 噪声/人名）-> 从库删除。
// 用法：npm run apply:auto
import db, { queries } from '../src/server/db';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// 可传入批文件目录（默认 data/auto）：tsx tools/apply_auto.ts data/auto34
const dir = path.isAbsolute(process.argv[2] || '')
  ? process.argv[2]
  : path.join(__dirname, '..', process.argv[2] || path.join('data', 'auto'));

const files = readdirSync(dir).filter((f) => /^batch_\d+\.json$/.test(f)).sort();
let upserted = 0, deleted = 0, warned = 0, parseErr = 0;
const delStmt = db.prepare('DELETE FROM words WHERE word = ?');

for (const f of files) {
  let items;
  try {
    items = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
  } catch (e) {
    console.warn(`✗ 解析失败 ${f}: ${e.message}`);
    parseErr++;
    continue;
  }
  if (!Array.isArray(items)) { console.warn(`✗ ${f} 非数组`); parseErr++; continue; }

  for (const it of items) {
    if (!it || !it.word) continue;
    const w = it.word.trim().toLowerCase();
    if (it.valid === false) {
      delStmt.run(w);
      deleted++;
      continue;
    }
    if (!Array.isArray(it.segments) || !it.segments.length) {
      console.warn(`⚠ ${w}: 无 segments，跳过`); warned++; continue;
    }
    const joined = it.segments.map((s) => (s.text || '')).join('').toLowerCase();
    if (joined !== w) {
      console.warn(`⚠ ${w}: 部件拼接为 "${joined}" 不一致（仍入库）`); warned++;
    }
    queries.upsertWord(it);
    upserted++;
  }
}

const c = queries.counts();
console.log(`\n应用完成：文件 ${files.length}，入库拆解 ${upserted}，删除非词 ${deleted}，警告 ${warned}，解析失败 ${parseErr}`);
console.log(`数据库现状：共 ${c.total}，已拆解 ${c.done}，待拆解 ${c.pending}`);

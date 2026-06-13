// @ts-nocheck
// 计算 NCE3+NCE4 的待拆解目标词：(nce3_words ∪ nce4_words) ∩ (DB中 decomposed=0)
// 这样只处理 3/4 册的词，不碰 NCE2(并行任务) 的数据。输出 data/pending_nce34.json
import Database from 'better-sqlite3';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const set = new Set();
for (const f of ['data/nce3_words.json', 'data/nce4_words.json']) {
  const p = path.join(root, f);
  if (!existsSync(p)) { console.warn('缺少', f); continue; }
  for (const it of JSON.parse(readFileSync(p, 'utf8'))) set.add(it.word.toLowerCase());
}

const db = new Database(path.join(root, 'words.db'));
const pending = new Set(
  db.prepare('SELECT word FROM words WHERE decomposed = 0').all().map((r) => r.word)
);
const target = [...set].filter((w) => pending.has(w)).sort();
writeFileSync(path.join(root, 'data', 'pending_nce34.json'), JSON.stringify(target), 'utf8');
console.log(`NCE3∪4 词: ${set.size}，其中待拆解(目标): ${target.length} -> data/pending_nce34.json`);

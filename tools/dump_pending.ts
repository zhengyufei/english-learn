// @ts-nocheck
// 导出所有待拆解(decomposed=0)的单词到 data/pending.json
import { queries } from '../src/server/db';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pending = queries.list({ status: 'pending' });
// queries.list 限 1000 条，这里直接查全量
import Database from 'better-sqlite3';
const db = new Database(path.join(__dirname, '..', 'words.db'));
const rows = db.prepare('SELECT word FROM words WHERE decomposed = 0 ORDER BY word ASC').all();
const words = rows.map((r) => r.word);
writeFileSync(path.join(__dirname, '..', 'data', 'pending.json'),
  JSON.stringify(words), 'utf8');
console.log('pending words:', words.length);

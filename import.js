// 批量导入脚本 —— 我（Claude）拆完词根后用它落库。
//
// 用法：
//   node import.js data/xxx.json
//
// JSON 格式：一个数组，每个元素：
//   {
//     "word": "incredible",
//     "phonetic": "/ɪnˈkredəbl/",      // 整词 IPA，可选
//     "definition": "难以置信的",         // 可选
//     "audio_url": "https://…/incredible.mp3",  // 整词读音，可选；为空则前端用 TTS 朗读
//     "segments": [                      // 可选；没有则记为"待拆解"
//       { "text": "in",   "type": "prefix", "phon": "ɪn",    "meaning": "否定，不" },
//       { "text": "cred", "type": "root",   "phon": "ˈkred", "meaning": "相信", "audio_url": "…/cred.mp3" },
//       { "text": "ible", "type": "suffix", "phon": "əbl",   "meaning": "能……的" }
//     ]
//   }
// type ∈ prefix(前缀) | root(词根) | suffix(后缀) | connector(连接成分)
// 每个 segment 可带 phon(该部件 IPA) 与 audio_url(该词根读音)；词根按 text+type 复用，读音只存一份。
import { readFileSync } from 'node:fs';
import { queries } from './db.js';

const file = process.argv[2];
if (!file) {
  console.error('用法: node import.js <data.json>');
  process.exit(1);
}

let items;
try {
  items = JSON.parse(readFileSync(file, 'utf8'));
} catch (e) {
  console.error(`读取/解析失败: ${e.message}`);
  process.exit(1);
}
if (!Array.isArray(items)) {
  console.error('JSON 顶层必须是数组');
  process.exit(1);
}

let ok = 0, withSeg = 0, warn = 0;
for (const item of items) {
  if (!item || !item.word) { console.warn('跳过：缺少 word ->', JSON.stringify(item)); warn++; continue; }
  // 校验：各部件拼起来是否等于原词（仅警告，不阻止）
  if (Array.isArray(item.segments) && item.segments.length) {
    const joined = item.segments.map((s) => s.text).join('').toLowerCase();
    if (joined !== item.word.trim().toLowerCase()) {
      console.warn(`⚠ "${item.word}" 部件拼接为 "${joined}"，与原词不一致`);
      warn++;
    }
    withSeg++;
  }
  queries.upsertWord(item);
  ok++;
}

const c = queries.counts();
console.log(`\n导入完成：处理 ${ok} 个（其中带拆解 ${withSeg} 个，警告 ${warn} 条）`);
console.log(`数据库现状：共 ${c.total} 个，已拆解 ${c.done}，待拆解 ${c.pending}\n`);

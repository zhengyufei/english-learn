import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { existsSync, mkdirSync, createReadStream } from 'node:fs';
import { writeFile, rename } from 'node:fs/promises';
import crypto from 'node:crypto';
import { queries, upstreamVoiceUrl, AUDIO_TYPE } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 本地音频缓存目录
const AUDIO_DIR = path.join(__dirname, 'audio');
mkdirSync(AUDIO_DIR, { recursive: true });
const inflight = new Map(); // 同一音频并发请求时只回源一次

// --- API ---

// 发音（带本地缓存）：GET /api/audio?text=incredible&type=2
// 命中磁盘 -> 直接返回；未命中 -> 回源拉取并存盘，下次即离线可用。
app.get('/api/audio', async (req, res) => {
  const text = (req.query.text || '').toString().trim();
  const type = (req.query.type || AUDIO_TYPE).toString();
  if (!text) return res.status(400).json({ error: 'text required' });

  const safe = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
  const hash = crypto.createHash('sha1').update(`${type}:${text.toLowerCase()}`).digest('hex').slice(0, 10);
  const file = path.join(AUDIO_DIR, `${safe}.${type}.${hash}.mp3`);

  const sendFile = () => {
    res.type('audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    createReadStream(file).pipe(res);
  };

  if (existsSync(file)) return sendFile();

  try {
    // 合并并发的同一请求
    if (!inflight.has(file)) {
      inflight.set(file, (async () => {
        const r = await fetch(upstreamVoiceUrl(text, type));
        if (!r.ok) throw new Error(`upstream ${r.status}`);
        const buf = Buffer.from(await r.arrayBuffer());
        const tmp = `${file}.${process.pid}.tmp`;
        await writeFile(tmp, buf);
        await rename(tmp, file); // 原子落盘，避免读到半截文件
      })().finally(() => inflight.delete(file)));
    }
    await inflight.get(file);
    sendFile();
  } catch (e) {
    res.status(502).json({ error: String(e) }); // 失败时前端回退到浏览器 TTS
  }
});

// 列表 / 搜索 / 过滤：GET /api/words?q=&frag=port&type=root&status=done
app.get('/api/words', (req, res) => {
  res.json(queries.list({
    q: (req.query.q || '').toString().trim(),
    frag: (req.query.frag || '').toString().trim(),
    type: (req.query.type || '').toString().trim(),
    status: (req.query.status || 'all').toString(),
  }));
});

// 计数：GET /api/counts
app.get('/api/counts', (_req, res) => res.json(queries.counts()));

// 单词详情：GET /api/words/incredible
app.get('/api/words/:word', (req, res) => {
  const w = queries.getByWord(req.params.word.toLowerCase());
  if (!w) return res.status(404).json({ error: 'not found' });
  res.json(w);
});

// 导入单词：POST /api/words  { word, definition?, phonetic?, audio_url?, segments? }
// 也支持批量原词：POST /api/words  { words: ["foo", "bar", ...] }
app.post('/api/words', (req, res) => {
  const body = req.body || {};
  if (Array.isArray(body.words)) {
    const inserted = body.words
      .filter((w) => typeof w === 'string' && w.trim())
      .map((w) => queries.upsertWord({ word: w }));
    return res.json({ inserted: inserted.length, words: inserted });
  }
  if (!body.word || !body.word.trim()) {
    return res.status(400).json({ error: 'word is required' });
  }
  res.json(queries.upsertWord(body));
});

// 设置拆解结果：PUT /api/words/:id/segments  { segments, definition?, phonetic?, audio_url? }
app.put('/api/words/:id/segments', (req, res) => {
  const id = Number(req.params.id);
  const { segments, definition, phonetic, audio_url } = req.body || {};
  if (!Array.isArray(segments) || !segments.length) {
    return res.status(400).json({ error: 'segments array is required' });
  }
  const w = queries.setSegments(id, { segments, definition, phonetic, audio_url });
  if (!w) return res.status(404).json({ error: 'not found' });
  res.json(w);
});

// 更新词根（含读音）：PUT /api/roots  { text, type, phon?, meaning?, audio_url? }
app.put('/api/roots', (req, res) => {
  const { text, type } = req.body || {};
  if (!text || !type) return res.status(400).json({ error: 'text and type are required' });
  res.json(queries.updateRoot(req.body));
});

// 片段统计（过滤下拉用）：GET /api/segments
app.get('/api/segments', (_req, res) => res.json(queries.segStats()));

const PORT = process.env.PORT || 5173;
app.listen(PORT, () => {
  console.log(`\n  词根单词本已启动：http://localhost:${PORT}\n`);
});

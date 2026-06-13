import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database(path.join(__dirname, 'words.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// --- 表结构（正规化：词根独立成表并复用） ---
//
// words        单词表
//   word        原单词（唯一）
//   phonetic    整词 IPA 音标
//   definition  中文释义
//   audio_url   整词读音（音频地址，可空；为空时前端用 TTS 朗读）
//   decomposed  0=待拆解  1=已拆解
//
// roots        词根/词缀字典表（同一 text+type 只存一行，多个单词共享）
//   text        部件拼写，如 cred
//   type        prefix(前缀) | root(词根) | suffix(后缀) | connector(连接成分)
//   phon        该部件 IPA，如 ˈkred
//   meaning     含义
//   audio_url   该词根读音（音频地址，可空；为空时前端用 TTS 朗读）
//
// word_roots   关联表：一个单词由哪些词根、按什么顺序组成
//   word_id, root_id, position(从 0 起的顺序)
db.exec(`
  CREATE TABLE IF NOT EXISTS words (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    word          TEXT NOT NULL UNIQUE,
    phonetic      TEXT,
    definition    TEXT,
    definition_en TEXT,
    audio_url     TEXT,
    decomposed    INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS roots (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    text        TEXT NOT NULL,
    type        TEXT NOT NULL,
    phon        TEXT,
    meaning     TEXT,
    audio_url   TEXT,
    UNIQUE(text, type)
  );

  CREATE TABLE IF NOT EXISTS word_roots (
    word_id   INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
    root_id   INTEGER NOT NULL REFERENCES roots(id) ON DELETE CASCADE,
    position  INTEGER NOT NULL,
    PRIMARY KEY (word_id, position)
  );

  CREATE INDEX IF NOT EXISTS idx_words_word ON words(word);
  CREATE INDEX IF NOT EXISTS idx_roots_text ON roots(text);
  CREATE INDEX IF NOT EXISTS idx_wr_root ON word_roots(root_id);
`);

// 兼容旧库：补列
const wordCols = db.prepare(`PRAGMA table_info(words)`).all().map((c) => c.name);
if (!wordCols.includes('definition_en')) {
  db.exec(`ALTER TABLE words ADD COLUMN definition_en TEXT`);
}

// 读音相关。type 为口音开关（1/2 = 英音/美音），听着不对改这个数字即可。
export const AUDIO_TYPE = 2;
// 上游真实音源（有道发音）—— 仅在本地缓存未命中时，由 /api/audio 回源拉取。
export function upstreamVoiceUrl(text, type = AUDIO_TYPE) {
  return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text.trim())}&type=${type}`;
}
// 落库 / 前端播放用的地址：指向本地缓存端点（未命中会回源并存盘，命中则读磁盘）。
export function localVoiceUrl(text, type = AUDIO_TYPE) {
  return `/api/audio?text=${encodeURIComponent(text.trim())}&type=${type}`;
}

// 取某个单词的有序词根片段
const segStmt = db.prepare(`
  SELECT r.text, r.type, r.phon, r.meaning, r.audio_url
  FROM word_roots wr JOIN roots r ON r.id = wr.root_id
  WHERE wr.word_id = ?
  ORDER BY wr.position
`);

function rowToWord(row) {
  if (!row) return null;
  return {
    id: row.id,
    word: row.word,
    phonetic: row.phonetic,
    definition: row.definition,
    definition_en: row.definition_en,
    audio_url: row.audio_url,
    decomposed: !!row.decomposed,
    segments: segStmt.all(row.id).map((s) => ({
      text: s.text,
      type: s.type,
      phon: s.phon,
      meaning: s.meaning,
      audio_url: s.audio_url,
    })),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// 词根 upsert：按 (text,type) 唯一，非空字段才覆盖。返回 root id。
const rootUpsert = db.prepare(`
  INSERT INTO roots (text, type, phon, meaning, audio_url)
  VALUES (@text, @type, @phon, @meaning, @audio_url)
  ON CONFLICT(text, type) DO UPDATE SET
    phon      = COALESCE(excluded.phon, roots.phon),
    meaning   = COALESCE(excluded.meaning, roots.meaning),
    audio_url = COALESCE(excluded.audio_url, roots.audio_url)
  RETURNING id
`);

export const queries = {
  // 列表 / 搜索 / 过滤
  //   q frag type status —— 同前；frag/type 作用于关联的词根
  list({ q = '', frag = '', type = '', status = 'all' } = {}) {
    const where = [];
    const params = {};
    let from = 'FROM words w';
    if (frag || type) {
      from = 'FROM words w JOIN word_roots wr ON wr.word_id = w.id JOIN roots r ON r.id = wr.root_id';
      if (frag) { where.push('r.text LIKE @frag'); params.frag = `%${frag}%`; }
      if (type) { where.push('r.type = @type'); params.type = type; }
    }
    if (q) { where.push('w.word LIKE @q'); params.q = `%${q}%`; }
    if (status === 'done') where.push('w.decomposed = 1');
    if (status === 'pending') where.push('w.decomposed = 0');

    let sql = `SELECT DISTINCT w.* ${from}`;
    if (where.length) sql += ' WHERE ' + where.join(' AND ');
    sql += ' ORDER BY w.word ASC LIMIT 1000';
    return db.prepare(sql).all(params).map(rowToWord);
  },

  counts() {
    const total = db.prepare('SELECT COUNT(*) c FROM words').get().c;
    const done = db.prepare('SELECT COUNT(*) c FROM words WHERE decomposed = 1').get().c;
    return { total, done, pending: total - done };
  },

  getByWord(word) {
    return rowToWord(db.prepare('SELECT * FROM words WHERE word = ?').get(word.trim().toLowerCase()));
  },

  getById(id) {
    return rowToWord(db.prepare('SELECT * FROM words WHERE id = ?').get(id));
  },

  // 导入/更新一个词（带或不带拆解）。已存在则更新。供批量导入脚本与 API 使用。
  upsertWord({ word, phonetic = null, definition = null, definition_en = null, audio_url = null, segments = null }) {
    const w = word.trim().toLowerCase();
    const hasSeg = Array.isArray(segments) && segments.length > 0;
    const wordAudio = audio_url || localVoiceUrl(w); // 未提供则指向本地缓存端点
    const tx = db.transaction(() => {
      db.prepare(`
        INSERT INTO words (word, phonetic, definition, definition_en, audio_url, decomposed)
        VALUES (@word, @phonetic, @definition, @definition_en, @audio_url, @decomposed)
        ON CONFLICT(word) DO UPDATE SET
          phonetic      = COALESCE(@phonetic, words.phonetic),
          definition    = COALESCE(@definition, words.definition),
          definition_en = COALESCE(@definition_en, words.definition_en),
          audio_url  = COALESCE(@audio_url, words.audio_url),
          decomposed = CASE WHEN @decomposed = 1 THEN 1 ELSE words.decomposed END,
          updated_at = datetime('now')
      `).run({ word: w, phonetic, definition, definition_en, audio_url: wordAudio, decomposed: hasSeg ? 1 : 0 });

      const wordId = db.prepare('SELECT id FROM words WHERE word = ?').get(w).id;

      if (hasSeg) {
        // 重建该词的词根关联
        db.prepare('DELETE FROM word_roots WHERE word_id = ?').run(wordId);
        segments.forEach((s, pos) => {
          const { id: rootId } = rootUpsert.get({
            text: s.text.trim().toLowerCase(),
            type: s.type,
            phon: s.phon ?? null,
            meaning: s.meaning ?? null,
            audio_url: s.audio_url || localVoiceUrl(s.text), // 未提供则指向本地缓存端点
          });
          db.prepare('INSERT INTO word_roots (word_id, root_id, position) VALUES (?, ?, ?)')
            .run(wordId, rootId, pos);
        });
      }
    });
    tx();
    return this.getByWord(w);
  },

  // 更新某个词的拆解（API 用）
  setSegments(id, { segments, phonetic, definition, audio_url }) {
    const cur = this.getById(id);
    if (!cur) return null;
    return this.upsertWord({ word: cur.word, segments, phonetic, definition, audio_url });
  },

  // 直接更新某个词根（含读音）：按 text+type 定位
  updateRoot({ text, type, phon, meaning, audio_url }) {
    rootUpsert.get({
      text: text.trim().toLowerCase(), type,
      phon: phon ?? null, meaning: meaning ?? null, audio_url: audio_url ?? null,
    });
    return db.prepare('SELECT * FROM roots WHERE text = ? AND type = ?')
      .get(text.trim().toLowerCase(), type);
  },

  // 片段统计（过滤下拉 / 词根管理用）：按类型分组，count = 使用该词根的单词数
  segStats() {
    const rows = db.prepare(`
      SELECT r.text, r.type, r.meaning, r.phon, r.audio_url, COUNT(wr.word_id) c
      FROM roots r LEFT JOIN word_roots wr ON wr.root_id = r.id
      GROUP BY r.id
      ORDER BY c DESC, r.text ASC
    `).all();
    const out = { prefix: [], root: [], suffix: [], connector: [] };
    for (const r of rows) {
      (out[r.type] ||= []).push({
        text: r.text, meaning: r.meaning, phon: r.phon, audio_url: r.audio_url, count: r.c,
      });
    }
    return out;
  },
};

export default db;

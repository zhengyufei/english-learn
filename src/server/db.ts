import Database from "better-sqlite3";
import path from "node:path";

import type { Segment, SegmentStat, SegmentStats, SegmentType, WordEntry, WordFilters } from "@/lib/types";

type DbInstance = Database.Database;

declare global {
  var __englishLearnDb: DbInstance | undefined;
}

const ROOT_DIR = process.cwd();
const DB_PATH = path.join(ROOT_DIR, "words.db");

const db = globalThis.__englishLearnDb ?? new Database(DB_PATH);
globalThis.__englishLearnDb = db;

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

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

const wordCols = db.prepare("PRAGMA table_info(words)").all() as Array<{ name: string }>;
if (!wordCols.some((column) => column.name === "definition_en")) {
  db.exec("ALTER TABLE words ADD COLUMN definition_en TEXT");
}

export const AUDIO_TYPE = 2;

export function upstreamVoiceUrl(text: string, type: string | number = AUDIO_TYPE) {
  return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text.trim())}&type=${type}`;
}

export function localVoiceUrl(text: string, type: string | number = AUDIO_TYPE) {
  return `/api/audio?text=${encodeURIComponent(text.trim())}&type=${type}`;
}

interface WordRow {
  id: number;
  word: string;
  phonetic: string | null;
  definition: string | null;
  definition_en: string | null;
  audio_url: string | null;
  decomposed: number;
  created_at: string;
  updated_at: string;
}

interface SegmentRow {
  text: string;
  type: SegmentType;
  phon: string | null;
  meaning: string | null;
  audio_url: string | null;
}

const segStmt = db.prepare(`
  SELECT r.text, r.type, r.phon, r.meaning, r.audio_url
  FROM word_roots wr JOIN roots r ON r.id = wr.root_id
  WHERE wr.word_id = ?
  ORDER BY wr.position
`);

function rowToWord(row: WordRow | undefined): WordEntry | null {
  if (!row) return null;
  return {
    id: row.id,
    word: row.word,
    phonetic: row.phonetic,
    definition: row.definition,
    definition_en: row.definition_en,
    audio_url: row.audio_url,
    decomposed: Boolean(row.decomposed),
    segments: (segStmt.all(row.id) as SegmentRow[]).map((segment) => ({
      text: segment.text,
      type: segment.type,
      phon: segment.phon,
      meaning: segment.meaning,
      audio_url: segment.audio_url,
    })),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const rootUpsert = db.prepare(`
  INSERT INTO roots (text, type, phon, meaning, audio_url)
  VALUES (@text, @type, @phon, @meaning, @audio_url)
  ON CONFLICT(text, type) DO UPDATE SET
    phon      = COALESCE(excluded.phon, roots.phon),
    meaning   = COALESCE(excluded.meaning, roots.meaning),
    audio_url = COALESCE(excluded.audio_url, roots.audio_url)
  RETURNING id
`);

export interface UpsertWordInput {
  word: string;
  phonetic?: string | null;
  definition?: string | null;
  definition_en?: string | null;
  audio_url?: string | null;
  segments?: Segment[] | null;
}

export const queries = {
  list({ q = "", frag = "", type = "", status = "all" }: Partial<WordFilters> = {}) {
    const where: string[] = [];
    const params: Record<string, string> = {};
    let from = "FROM words w";

    if (frag || type) {
      from = "FROM words w JOIN word_roots wr ON wr.word_id = w.id JOIN roots r ON r.id = wr.root_id";
      if (frag) {
        where.push("r.text LIKE @frag");
        params.frag = `%${frag}%`;
      }
      if (type) {
        where.push("r.type = @type");
        params.type = type;
      }
    }
    if (q) {
      where.push("w.word LIKE @q");
      params.q = `%${q}%`;
    }
    if (status === "done") where.push("w.decomposed = 1");
    if (status === "pending") where.push("w.decomposed = 0");

    let sql = `SELECT DISTINCT w.* ${from}`;
    if (where.length) sql += ` WHERE ${where.join(" AND ")}`;
    sql += " ORDER BY w.word ASC LIMIT 1000";
    return (db.prepare(sql).all(params) as WordRow[]).map((row) => rowToWord(row)).filter(Boolean) as WordEntry[];
  },

  counts() {
    const total = db.prepare("SELECT COUNT(*) c FROM words").get() as { c: number };
    const done = db.prepare("SELECT COUNT(*) c FROM words WHERE decomposed = 1").get() as { c: number };
    return { total: total.c, done: done.c, pending: total.c - done.c };
  },

  getByWord(word: string) {
    return rowToWord(db.prepare("SELECT * FROM words WHERE word = ?").get(word.trim().toLowerCase()) as WordRow | undefined);
  },

  getById(id: number) {
    return rowToWord(db.prepare("SELECT * FROM words WHERE id = ?").get(id) as WordRow | undefined);
  },

  upsertWord({ word, phonetic = null, definition = null, definition_en = null, audio_url = null, segments = null }: UpsertWordInput) {
    const normalized = word.trim().toLowerCase();
    const hasSegments = Array.isArray(segments) && segments.length > 0;
    const wordAudio = audio_url || localVoiceUrl(normalized);

    const tx = db.transaction(() => {
      db.prepare(`
        INSERT INTO words (word, phonetic, definition, definition_en, audio_url, decomposed)
        VALUES (@word, @phonetic, @definition, @definition_en, @audio_url, @decomposed)
        ON CONFLICT(word) DO UPDATE SET
          phonetic      = COALESCE(@phonetic, words.phonetic),
          definition    = COALESCE(@definition, words.definition),
          definition_en = COALESCE(@definition_en, words.definition_en),
          audio_url     = COALESCE(@audio_url, words.audio_url),
          decomposed    = CASE WHEN @decomposed = 1 THEN 1 ELSE words.decomposed END,
          updated_at    = datetime('now')
      `).run({
        word: normalized,
        phonetic,
        definition,
        definition_en,
        audio_url: wordAudio,
        decomposed: hasSegments ? 1 : 0,
      });

      const wordId = (db.prepare("SELECT id FROM words WHERE word = ?").get(normalized) as { id: number }).id;

      if (hasSegments) {
        db.prepare("DELETE FROM word_roots WHERE word_id = ?").run(wordId);
        segments.forEach((segment, position) => {
          const root = rootUpsert.get({
            text: segment.text.trim().toLowerCase(),
            type: segment.type,
            phon: segment.phon ?? null,
            meaning: segment.meaning ?? null,
            audio_url: segment.audio_url || localVoiceUrl(segment.text),
          }) as { id: number };
          db.prepare("INSERT INTO word_roots (word_id, root_id, position) VALUES (?, ?, ?)").run(wordId, root.id, position);
        });
      }
    });

    tx();
    return this.getByWord(normalized);
  },

  setSegments(id: number, input: { segments: Segment[]; phonetic?: string | null; definition?: string | null; definition_en?: string | null; audio_url?: string | null }) {
    const current = this.getById(id);
    if (!current) return null;
    return this.upsertWord({ word: current.word, ...input });
  },

  updateRoot({ text, type, phon = null, meaning = null, audio_url = null }: Segment) {
    rootUpsert.get({
      text: text.trim().toLowerCase(),
      type,
      phon,
      meaning,
      audio_url,
    });
    return db.prepare("SELECT * FROM roots WHERE text = ? AND type = ?").get(text.trim().toLowerCase(), type);
  },

  segStats(): SegmentStats {
    const rows = db.prepare(`
      SELECT r.text, r.type, r.meaning, r.phon, r.audio_url, COUNT(wr.word_id) c
      FROM roots r LEFT JOIN word_roots wr ON wr.root_id = r.id
      GROUP BY r.id
      ORDER BY c DESC, r.text ASC
    `).all() as Array<SegmentStat & { type: SegmentType; c: number }>;

    const output: SegmentStats = { prefix: [], root: [], suffix: [], connector: [] };
    for (const row of rows) {
      output[row.type].push({
        text: row.text,
        type: row.type,
        meaning: row.meaning,
        phon: row.phon,
        audio_url: row.audio_url,
        count: row.c,
      });
    }
    return output;
  },
};

export default db;

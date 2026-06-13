import crypto from "node:crypto";
import { createReadStream, existsSync, mkdirSync } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

import { AUDIO_TYPE, upstreamVoiceUrl } from "@/server/db";

const AUDIO_DIR = path.join(process.cwd(), "audio");
mkdirSync(AUDIO_DIR, { recursive: true });

const inflight = new Map<string, Promise<void>>();

export function audioFileFor(text: string, type: string | number = AUDIO_TYPE) {
  const safe = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";
  const hash = crypto.createHash("sha1").update(`${type}:${text.toLowerCase()}`).digest("hex").slice(0, 10);
  return path.join(AUDIO_DIR, `${safe}.${type}.${hash}.mp3`);
}

export async function ensureAudioFile(text: string, type: string | number = AUDIO_TYPE) {
  const file = audioFileFor(text, type);
  if (existsSync(file)) return file;

  if (!inflight.has(file)) {
    inflight.set(file, (async () => {
      const response = await fetch(upstreamVoiceUrl(text, type));
      if (!response.ok) throw new Error(`upstream ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      const tmp = `${file}.${process.pid}.tmp`;
      await writeFile(tmp, buffer);
      await rename(tmp, file);
    })().finally(() => inflight.delete(file)));
  }

  await inflight.get(file);
  return file;
}

export function streamAudioFile(file: string) {
  return Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>;
}

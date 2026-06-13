// @ts-nocheck
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import db from '../src/server/db';

const OUT = process.argv[2] || 'data/nce2_enriched.json';
const IPA_MAP = process.argv[3] || 'data/nce2_ipa_map.json';
const DICT_MODULES = process.env.ECDICT_NODE_MODULES
  || path.join(os.tmpdir(), 'english-learn-dict-tools', 'node_modules');

const ecdictPath = path.join(DICT_MODULES, 'ecdict', 'dist', 'ecdict.js');
if (!existsSync(ecdictPath)) {
  console.error(`ECDICT not found: ${ecdictPath}`);
  console.error('Install it first, for example: npm install --prefix "%TEMP%\\english-learn-dict-tools" --no-save --no-package-lock ecdict');
  process.exit(1);
}

const { searchWord } = await import(pathToFileURL(ecdictPath));
const ipaMap = JSON.parse(readFileSync(IPA_MAP, 'utf8'));

const pending = db.prepare('SELECT word FROM words WHERE decomposed = 0 ORDER BY word').all().map((r) => r.word);

const dictCache = new Map();
function lookup(word) {
  const key = word.toLowerCase();
  if (!dictCache.has(key)) {
    dictCache.set(key, searchWord(key, { caseInsensitive: true }) || null);
  }
  return dictCache.get(key);
}

const prefixMeaning = new Map(Object.entries({
  un: ['ʌn', '否定，不；相反'],
  re: ['riː', '再；重新'],
  dis: ['dɪs', '否定；相反；分开'],
  in: ['ɪn', '否定，不；向内'],
  im: ['ɪm', '否定，不；向内'],
  il: ['ɪl', '否定，不'],
  ir: ['ɪr', '否定，不'],
  non: ['nɒn', '非；无'],
  pre: ['priː', '在前；预先'],
  post: ['poʊst', '在后；后置'],
  over: ['ˈoʊvər', '过度；在上'],
  under: ['ˈʌndər', '在下；不足'],
  out: ['aʊt', '向外；超过'],
  mis: ['mɪs', '错误；坏'],
  ex: ['eks', '向外；以前的'],
  de: ['diː', '除去；向下；反向'],
  anti: ['ˈænti', '反对；抗'],
  inter: ['ˈɪntər', '在……之间；相互'],
  trans: ['træns', '横过；转移'],
  sub: ['sʌb', '在下；次级'],
  super: ['ˈsuːpər', '在上；超越'],
  pro: ['proʊ', '向前；赞成'],
  en: ['en', '使成为；置于……中'],
  em: ['em', '使成为；置于……中'],
  fore: ['fɔːr', '在前；预先'],
  a: ['ə', '在；向；处于……状态'],
  ab: ['æb', '离开；远离'],
  ad: ['æd', '向；朝向'],
  ac: ['æk', '向；朝向'],
  af: ['əf', '向；朝向'],
  ag: ['əɡ', '向；朝向'],
  al: ['əl', '向；朝向'],
  an: ['æn', '向；朝向'],
  ap: ['æp', '向；朝向'],
  ar: ['ɑːr', '向；朝向'],
  as: ['æs', '向；朝向'],
  at: ['æt', '向；朝向'],
  be: ['bɪ', '使；在……周围'],
}));

const suffixMeaning = new Map(Object.entries({
  s: ['z', '复数或第三人称单数'],
  es: ['ɪz', '复数或第三人称单数'],
  ies: ['iz', 'y 结尾词的复数或第三人称单数'],
  ed: ['d', '过去式或过去分词'],
  d: ['d', '过去式或过去分词'],
  ied: ['id', 'y 结尾词的过去式或过去分词'],
  ing: ['ɪŋ', '现在分词或动名词'],
  ly: ['li', '副词后缀；以……方式'],
  er: ['ər', '人；物；比较级'],
  est: ['ɪst', '最高级'],
  or: ['ər', '……的人或物'],
  ist: ['ɪst', '从事……的人；主义者'],
  ism: ['ɪzəm', '主义；制度；行为'],
  ness: ['nəs', '性质；状态'],
  ment: ['mənt', '行为；结果；状态'],
  tion: ['ʃən', '行为；结果；名词后缀'],
  sion: ['ʒən', '行为；结果；名词后缀'],
  ation: ['eɪʃən', '行为；结果；名词后缀'],
  able: ['əbəl', '能……的；可……的'],
  ible: ['əbəl', '能……的；可……的'],
  al: ['əl', '……的；名词/形容词后缀'],
  ial: ['iəl', '……的；形容词后缀'],
  y: ['i', '有……性质的；名词后缀'],
  ity: ['əti', '性质；状态'],
  ty: ['ti', '性质；状态'],
  ous: ['əs', '充满……的；有……性质的'],
  ful: ['fəl', '充满……的'],
  less: ['ləs', '无……的'],
  ship: ['ʃɪp', '身份；关系；状态'],
  hood: ['hʊd', '身份；时期；状态'],
  ward: ['wərd', '向……方向'],
  wards: ['wərdz', '向……方向'],
  ive: ['ɪv', '有……性质的；能……的'],
  en: ['ən', '使成为；由……制成'],
  ish: ['ɪʃ', '有点……的；属于……的'],
  ic: ['ɪk', '……的；与……有关的'],
  ical: ['ɪkəl', '……的；与……有关的'],
  ate: ['eɪt', '使成为；动词后缀'],
}));

const autoPrefixes = [
  'under', 'over', 'non', 'out', 'un',
];
const prefixes = autoPrefixes.sort((a, b) => b.length - a.length);
const suffixes = [...suffixMeaning.keys()].sort((a, b) => b.length - a.length);

const irregularMeaning = new Map(Object.entries({
  went: 'go 的过去式；去；走',
  gone: 'go 的过去分词；去了的',
  was: 'be 的过去式；是；在',
  were: 'be 的过去式；是；在',
  been: 'be 的过去分词；曾经是；已经在',
  did: 'do 的过去式；做；干',
  done: 'do 的过去分词；完成的',
  had: 'have 的过去式/过去分词；有；已经',
  made: 'make 的过去式/过去分词；制作；使成为',
  said: 'say 的过去式/过去分词；说',
  told: 'tell 的过去式/过去分词；告诉',
  took: 'take 的过去式；拿；带；花费',
  taken: 'take 的过去分词；被拿走的',
  came: 'come 的过去式；来',
  seen: 'see 的过去分词；看见',
  saw: 'see 的过去式；看见',
  gave: 'give 的过去式；给',
  given: 'give 的过去分词；给出的',
  found: 'find 的过去式/过去分词；找到',
  bought: 'buy 的过去式/过去分词；买',
  brought: 'bring 的过去式/过去分词；带来',
  thought: 'think 的过去式/过去分词；想；认为',
  caught: 'catch 的过去式/过去分词；抓住',
  taught: 'teach 的过去式/过去分词；教',
  left: 'leave 的过去式/过去分词；离开；留下',
  lost: 'lose 的过去式/过去分词；丢失',
  felt: 'feel 的过去式/过去分词；感觉',
  heard: 'hear 的过去式/过去分词；听见',
  held: 'hold 的过去式/过去分词；握住；举行',
  kept: 'keep 的过去式/过去分词；保持',
  slept: 'sleep 的过去式/过去分词；睡觉',
  spent: 'spend 的过去式/过去分词；花费',
  built: 'build 的过去式/过去分词；建造',
  wrote: 'write 的过去式；写',
  written: 'write 的过去分词；写成的',
  spoke: 'speak 的过去式；说话',
  spoken: 'speak 的过去分词；说出的',
  began: 'begin 的过去式；开始',
  begun: 'begin 的过去分词；开始了的',
  ran: 'run 的过去式；跑',
  run: '跑；运行',
  knew: 'know 的过去式；知道',
  known: 'know 的过去分词；已知的',
  wore: 'wear 的过去式；穿戴',
  worn: 'wear 的过去分词；穿旧的；用坏的',
  ate: 'eat 的过去式；吃',
  eaten: 'eat 的过去分词；吃过的',
  drank: 'drink 的过去式；喝',
  drunk: 'drink 的过去分词；喝醉的',
  drew: 'draw 的过去式；画；拉',
  drawn: 'draw 的过去分词；画出的；拉出的',
  flew: 'fly 的过去式；飞',
  flown: 'fly 的过去分词；飞过的',
  grew: 'grow 的过去式；生长',
  grown: 'grow 的过去分词；长大的',
  threw: 'throw 的过去式；扔',
  thrown: 'throw 的过去分词；扔出的',
  rose: 'rise 的过去式；上升',
  risen: 'rise 的过去分词；升起的',
  met: 'meet 的过去式/过去分词；遇见',
  paid: 'pay 的过去式/过去分词；支付',
  put: '放置；put 的原形/过去式/过去分词',
  read: '读；read 的原形/过去式/过去分词',
}));

const manualDefinitions = new Map(Object.entries({
  aah: ['啊；呀（表示惊讶、明白或放松的感叹词）', 'an exclamation expressing surprise, understanding, or relief'],
  ability: ['能力；才能', 'the power or skill to do something'],
  ing: ['-ing 后缀；表示现在分词或动名词', 'the suffix forming present participles and gerunds'],
  politeness: ['礼貌；有礼貌', 'polite behavior; good manners'],
  unnoticed: ['未被注意的；被忽视的', 'not noticed; ignored'],
}));

function stripPos(text) {
  return text
    .replace(/\\n/g, '\n')
    .replace(/\[[^\]]+\]/g, '')
    .replace(/\b(vt|vi|v|n|a|adj|adv|prep|pron|conj|int|interj)\.\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function uniq(parts) {
  const seen = new Set();
  return parts.filter((part) => {
    const key = part.toLowerCase();
    if (!part || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function zhDefinition(info, word) {
  if (manualDefinitions.has(word)) return manualDefinitions.get(word)[0];
  if (info?.translation) {
    const parts = info.translation.replace(/\\n/g, '\n')
      .split(/[\n,;，；]+/)
      .map(stripPos)
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((s) => !/^[a-z]+$/i.test(s));
    const clean = uniq(parts).slice(0, 5).join('；');
    if (clean) return clean;
  }
  if (irregularMeaning.has(word)) return irregularMeaning.get(word);
  if (/^[a-z]{1,4}$/.test(word)) return '英文缩写或教材中的短词形';
  return '教材中出现的英文词或专有名词';
}

function enDefinition(info, word) {
  if (manualDefinitions.has(word)) return manualDefinitions.get(word)[1];
  if (info?.definition) {
    const parts = info.definition.replace(/\\n/g, '\n')
      .split(/\n+/)
      .map((line) => line.replace(/^[a-z]\s+/, '').replace(/^[a-z]\.\s*/, '').trim())
      .filter(Boolean);
    const clean = uniq(parts).slice(0, 2).join('; ');
    if (clean) return clean.length > 280 ? `${clean.slice(0, 277)}...` : clean;
  }
  if (info?.translation) return `an English word or form meaning: ${zhDefinition(info, word)}`;
  if (/^[a-z]{1,4}$/.test(word)) return 'a short English form, abbreviation, or OCR-preserved textbook token';
  return 'an English word, name, or form appearing in the textbook';
}

function oldPhoneticToIpa(raw) {
  if (!raw) return null;
  let s = raw.trim();
  s = s
    .replace(/ә/g, 'ə')
    .replace(/'/g, 'ˈ')
    .replace(/\./g, 'ˌ')
    .replace(/i:/g, 'iː')
    .replace(/u:/g, 'uː')
    .replace(/ɔ:/g, 'ɔː')
    .replace(/ɒ:/g, 'ɔː')
    .replace(/ɑ:/g, 'ɑː')
    .replace(/ə:/g, 'ɜː')
    .replace(/ai/g, 'aɪ')
    .replace(/au/g, 'aʊ')
    .replace(/ei/g, 'eɪ')
    .replace(/ou/g, 'oʊ')
    .replace(/ɔi/g, 'ɔɪ');
  return s ? `/${s}/` : null;
}

function wordPhonetic(word, info) {
  return ipaMap[word] || oldPhoneticToIpa(info?.phonetic) || `/${word}/`;
}

function phonNoSlash(text) {
  return text ? text.replace(/^\/|\/$/g, '') : null;
}

function segmentPhon(text, fallback = null) {
  return phonNoSlash(ipaMap[text]) || fallback;
}

function rootMeaning(text, originalWord = text) {
  const info = lookup(text) || lookup(originalWord);
  return zhDefinition(info, text);
}

function seg(text, type, meaning, phon = null) {
  return { text, type, phon: phon || segmentPhon(text), meaning };
}

function infoLooksLexical(info) {
  if (!info?.word) return false;
  const text = `${info.translation || ''}\n${info.definition || ''}`.toLowerCase();
  if (/\babbr\b|缩写|人名|女子名|男子名/.test(text)) return false;
  return !!(info.translation || info.definition || info.phonetic);
}

function dictLooksReal(word) {
  const info = lookup(word);
  return infoLooksLexical(info);
}

function splitInflection(word, info) {
  const base = info?.lemma || info?.word;
  if (!base || base === word || base.length < 2) return null;

  const rootZh = rootMeaning(base, word);
  const root = (text) => seg(text, 'root', rootZh, segmentPhon(base));

  if (word === `${base}s`) return [root(base), seg('s', 'suffix', suffixMeaning.get('s')[1], suffixMeaning.get('s')[0])];
  if (word === `${base}es`) return [root(base), seg('es', 'suffix', suffixMeaning.get('es')[1], suffixMeaning.get('es')[0])];
  if (word === `${base}d`) return [root(base), seg('d', 'suffix', suffixMeaning.get('d')[1], suffixMeaning.get('d')[0])];
  if (word === `${base}ed`) return [root(base), seg('ed', 'suffix', suffixMeaning.get('ed')[1], suffixMeaning.get('ed')[0])];
  if (word === `${base}ing`) return [root(base), seg('ing', 'suffix', suffixMeaning.get('ing')[1], suffixMeaning.get('ing')[0])];
  if (base.endsWith('e') && word === `${base.slice(0, -1)}ing`) {
    return [root(base.slice(0, -1)), seg('ing', 'suffix', suffixMeaning.get('ing')[1], suffixMeaning.get('ing')[0])];
  }
  if (base.endsWith('y') && word === `${base.slice(0, -1)}ies`) {
    return [root(base.slice(0, -1)), seg('ies', 'suffix', suffixMeaning.get('ies')[1], suffixMeaning.get('ies')[0])];
  }
  if (base.endsWith('y') && word === `${base.slice(0, -1)}ied`) {
    return [root(base.slice(0, -1)), seg('ied', 'suffix', suffixMeaning.get('ied')[1], suffixMeaning.get('ied')[0])];
  }
  for (const ending of ['ing', 'ed', 'er', 'est']) {
    const doubled = `${base}${base.at(-1)}${ending}`;
    if (word === doubled) {
      return [root(`${base}${base.at(-1)}`), seg(ending, 'suffix', suffixMeaning.get(ending)[1], suffixMeaning.get(ending)[0])];
    }
  }
  return null;
}

function splitDerivation(word) {
  for (const suffix of suffixes) {
    if (suffix === 'ty') continue;
    if (!word.endsWith(suffix) || word.length <= suffix.length + 2) continue;
    const stem = word.slice(0, -suffix.length);
    const candidates = [stem];
    if (suffix === 'ies') candidates.push(`${stem}y`);
    if (suffix === 'ied') candidates.push(`${stem}y`);
    if (suffix === 'ing') candidates.push(`${stem}e`);
    if (suffix === 'd') candidates.push(`${stem}e`);
    if (suffix === 'ed') candidates.push(`${stem}e`);
    if (suffix === 'able' || suffix === 'ible') candidates.push(`${stem}e`);
    const base = candidates.find((candidate) => candidate.length >= 3 && dictLooksReal(candidate));
    if (!base) continue;
    const [phon, meaning] = suffixMeaning.get(suffix);
    return [
      seg(stem, 'root', rootMeaning(base, word), segmentPhon(base)),
      seg(suffix, 'suffix', meaning, phon),
    ];
  }
  return null;
}

function splitPrefix(word) {
  for (const prefix of prefixes) {
    if (!word.startsWith(prefix) || word.length <= prefix.length + 3) continue;
    const rest = word.slice(prefix.length);
    if (!dictLooksReal(rest)) continue;
    const [phon, meaning] = prefixMeaning.get(prefix);
    return [
      seg(prefix, 'prefix', meaning, phon),
      seg(rest, 'root', rootMeaning(rest, word)),
    ];
  }
  return null;
}

function splitCompound(word) {
  let best = null;
  for (let i = 3; i <= word.length - 3; i++) {
    const left = word.slice(0, i);
    const right = word.slice(i);
    if (suffixMeaning.has(left) || suffixMeaning.has(right) || prefixMeaning.has(left) || prefixMeaning.has(right)) continue;
    if (!dictLooksReal(left) || !dictLooksReal(right)) continue;
    const score = Math.min(left.length, right.length);
    if (!best || score > best.score) best = { left, right, score };
  }
  if (!best) return null;
  return [
    seg(best.left, 'root', rootMeaning(best.left, word)),
    seg(best.right, 'root', rootMeaning(best.right, word)),
  ];
}

function buildSegments(word, info) {
  if (word === 'aah') return [seg('aah', 'root', manualDefinitions.get('aah')[0], 'ɑː')];
  if (word === 'ability') {
    return [
      seg('abil', 'root', '能；能力', 'əˈbɪl'),
      seg('ity', 'suffix', suffixMeaning.get('ity')[1], suffixMeaning.get('ity')[0]),
    ];
  }
  if (word === 'ing') return [seg('ing', 'suffix', manualDefinitions.get('ing')[0], suffixMeaning.get('ing')[0])];
  if (word === 'politeness') {
    return [
      seg('polite', 'root', rootMeaning('polite', word), segmentPhon('polite')),
      seg('ness', 'suffix', suffixMeaning.get('ness')[1], suffixMeaning.get('ness')[0]),
    ];
  }
  if (word === 'unnoticed') {
    return [
      seg('un', 'prefix', prefixMeaning.get('un')[1], prefixMeaning.get('un')[0]),
      seg('notice', 'root', rootMeaning('notice', word), segmentPhon('notice')),
      seg('d', 'suffix', suffixMeaning.get('d')[1], suffixMeaning.get('d')[0]),
    ];
  }

  if (irregularMeaning.has(word)) {
    return [seg(word, 'root', irregularMeaning.get(word), segmentPhon(word))];
  }

  return splitInflection(word, info)
    || splitDerivation(word)
    || splitPrefix(word)
    || (!infoLooksLexical(info) ? splitCompound(word) : null)
    || [seg(word, 'root', zhDefinition(info, word), segmentPhon(word))];
}

function isGenericDefinition(text) {
  return text.startsWith('教材中出现')
    || text.includes('英文缩写或教材中的短词形')
    || text.startsWith('an English word, name, or form')
    || text.startsWith('a short English form');
}

function segmentDerivedZh(word, segments) {
  if (segments.length < 2) return null;
  const first = segments[0];
  const last = segments.at(-1);
  const rootMeaningText = segments
    .filter((s) => s.type === 'root')
    .map((s) => s.meaning)
    .filter(Boolean)[0];
  if (!rootMeaningText) return null;
  if (first.type === 'prefix' && first.text === 'un') return `不${rootMeaningText}`;
  if (last.type !== 'suffix') return null;
  if (['s', 'es', 'ies'].includes(last.text)) return `${rootMeaningText}的复数或第三人称单数形式`;
  if (['ed', 'd', 'ied'].includes(last.text)) return `${rootMeaningText}的过去式或过去分词形式`;
  if (last.text === 'ing') return `${rootMeaningText}的现在分词或动名词形式`;
  if (last.text === 'ly') return `以${rootMeaningText}的方式`;
  if (last.text === 'ness') return `${rootMeaningText}的性质或状态`;
  if (last.text === 'ment') return `${rootMeaningText}的行为、结果或状态`;
  if (['tion', 'sion', 'ation'].includes(last.text)) return `${rootMeaningText}的行为或结果`;
  return `${rootMeaningText}（含 ${last.meaning}）`;
}

function segmentDerivedEn(word, segments) {
  if (segments.length < 2) return null;
  const root = segments.find((s) => s.type === 'root');
  const last = segments.at(-1);
  if (!root) return null;
  if (segments[0].type === 'prefix' && segments[0].text === 'un') return `not or opposite of ${root.text}`;
  if (last.type !== 'suffix') return null;
  if (['s', 'es', 'ies'].includes(last.text)) return `plural or third-person singular form of ${root.text}`;
  if (['ed', 'd', 'ied'].includes(last.text)) return `past tense or past participle form of ${root.text}`;
  if (last.text === 'ing') return `present participle or gerund form of ${root.text}`;
  if (last.text === 'ly') return `in a manner related to ${root.text}`;
  if (last.text === 'ness') return `the quality or state of being ${root.text}`;
  if (last.text === 'ment') return `the action, result, or state related to ${root.text}`;
  if (['tion', 'sion', 'ation'].includes(last.text)) return `the action or result related to ${root.text}`;
  return `a form built from ${root.text} with the suffix ${last.text}`;
}

const items = [];
const issues = [];

for (const word of pending) {
  const info = lookup(word);
  const segments = buildSegments(word, info);
  const fallbackZh = segmentDerivedZh(word, segments);
  const fallbackEn = segmentDerivedEn(word, segments);
  const definition = zhDefinition(info, word);
  const definition_en = enDefinition(info, word);
  const item = {
    word,
    phonetic: wordPhonetic(word, info),
    definition: isGenericDefinition(definition) && fallbackZh ? fallbackZh : definition,
    definition_en: isGenericDefinition(definition_en) && fallbackEn ? fallbackEn : definition_en,
    segments,
  };

  const joined = item.segments.map((s) => s.text).join('').toLowerCase();
  if (joined !== word) issues.push(`${word}: ${joined}`);
  if (!item.phonetic || !item.definition || !item.definition_en || !item.segments.length) issues.push(`${word}: missing field`);
  items.push(item);
}

if (issues.length) {
  console.error(`Refusing to write: ${issues.length} validation issues`);
  console.error(issues.slice(0, 40).join('\n'));
  process.exit(1);
}

writeFileSync(OUT, JSON.stringify(items, null, 2), 'utf8');
console.log(`wrote ${items.length} enriched words -> ${OUT}`);

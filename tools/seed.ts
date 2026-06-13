import { queries, type UpsertWordInput } from "../src/server/db";

const seed: UpsertWordInput[] = [
  {
    word: "incredible",
    phonetic: "/ɪnˈkredəbl/",
    definition: "难以置信的；惊人的",
    definition_en: "impossible to believe; extremely good or large",
    segments: [
      { text: "in", type: "prefix", phon: "ɪn", meaning: "否定，不" },
      { text: "cred", type: "root", phon: "ˈkred", meaning: "相信（拉丁语 credere）" },
      { text: "ible", type: "suffix", phon: "əbl", meaning: "能……的（形容词后缀）" },
    ],
  },
  {
    word: "transport",
    phonetic: "/trænsˈpɔːrt/",
    definition: "运输",
    definition_en: "to carry people or goods from one place to another",
    segments: [
      { text: "trans", type: "prefix", phon: "træns", meaning: "横过，转移" },
      { text: "port", type: "root", phon: "ˈpɔːrt", meaning: "搬运，运（拉丁语 portare）" },
    ],
  },
  {
    word: "biography",
    phonetic: "/baɪˈɒɡrəfi/",
    definition: "传记",
    definition_en: "the story of a person's life written by someone else",
    segments: [
      { text: "bio", type: "root", phon: "baɪˈɒ", meaning: "生命" },
      { text: "graph", type: "root", phon: "ɡrə", meaning: "写，记录" },
      { text: "y", type: "suffix", phon: "fi", meaning: "名词后缀" },
    ],
  },
  {
    word: "telephone",
    phonetic: "/ˈtelɪfoʊn/",
    definition: "电话",
    definition_en: "a system or device for speaking to someone far away",
    segments: [
      { text: "tele", type: "root", phon: "ˈtelɪ", meaning: "远的" },
      { text: "phone", type: "root", phon: "foʊn", meaning: "声音" },
    ],
  },
  {
    word: "predict",
    phonetic: "/prɪˈdɪkt/",
    definition: "预测",
    definition_en: "to say what will happen in the future",
    segments: [
      { text: "pre", type: "prefix", phon: "prɪ", meaning: "在……前" },
      { text: "dict", type: "root", phon: "ˈdɪkt", meaning: "说（拉丁语 dicere）" },
    ],
  },
  {
    word: "geology",
    phonetic: "/dʒiˈɒlədʒi/",
    definition: "地质学",
    definition_en: "the study of rocks and the physical structure of the earth",
    segments: [
      { text: "ge", type: "root", phon: "dʒi", meaning: "地球，土地" },
      { text: "o", type: "connector", phon: "ˈɒ", meaning: "连接元音" },
      { text: "log", type: "root", phon: "lə", meaning: "学说，研究" },
      { text: "y", type: "suffix", phon: "dʒi", meaning: "名词后缀" },
    ],
  },
  {
    word: "export",
    phonetic: "/ɪkˈspɔːrt/",
    definition: "出口",
    definition_en: "to send goods to another country for sale",
    segments: [
      { text: "ex", type: "prefix", phon: "ɪkˈs", meaning: "向外" },
      { text: "port", type: "root", phon: "pɔːrt", meaning: "搬运，运" },
    ],
  },
  { word: "spectator" },
];

let added = 0;
for (const item of seed) {
  const before = queries.getByWord(item.word);
  queries.upsertWord(item);
  if (!before) added += 1;
}

const counts = queries.counts();
console.log(`种子数据完成：新增 ${added} 个，共 ${counts.total} 个（已拆解 ${counts.done}，待拆解 ${counts.pending}）。`);


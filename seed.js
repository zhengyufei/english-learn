// 初始示例数据：演示「单个词根」「两个词根」「前缀+词根+后缀」等多种拆解结构，
// 含每段 IPA(phon)。读音 audio_url 留空 —— 前端会用浏览器 TTS 朗读。
// 运行：npm run seed
import { queries } from './db.js';

const SEED = [
  {
    word: 'incredible', phonetic: '/ɪnˈkredəbl/', definition: '难以置信的；惊人的',
    segments: [
      { text: 'in',   type: 'prefix', phon: 'ɪn',    meaning: '否定，不' },
      { text: 'cred', type: 'root',   phon: 'ˈkred', meaning: '相信（拉丁语 credere）' },
      { text: 'ible', type: 'suffix', phon: 'əbl',   meaning: '能……的（形容词后缀）' },
    ],
  },
  {
    word: 'transport', phonetic: '/trænsˈpɔːrt/', definition: '运输',
    segments: [
      { text: 'trans', type: 'prefix', phon: 'træns', meaning: '横过，转移' },
      { text: 'port',  type: 'root',   phon: 'ˈpɔːrt', meaning: '搬运，运（拉丁语 portare）' },
    ],
  },
  {
    word: 'biography', phonetic: '/baɪˈɒɡrəfi/', definition: '传记',
    segments: [
      { text: 'bio',   type: 'root',   phon: 'baɪˈɒ', meaning: '生命' },
      { text: 'graph', type: 'root',   phon: 'ɡrə',   meaning: '写，记录' },
      { text: 'y',     type: 'suffix', phon: 'fi',    meaning: '名词后缀' },
    ],
  },
  {
    word: 'telephone', phonetic: '/ˈtelɪfoʊn/', definition: '电话',
    segments: [
      { text: 'tele',  type: 'root', phon: 'ˈtelɪ', meaning: '远的' },
      { text: 'phone', type: 'root', phon: 'foʊn',  meaning: '声音' },
    ],
  },
  {
    word: 'predict', phonetic: '/prɪˈdɪkt/', definition: '预测',
    segments: [
      { text: 'pre',  type: 'prefix', phon: 'prɪ',   meaning: '在……前' },
      { text: 'dict', type: 'root',   phon: 'ˈdɪkt', meaning: '说（拉丁语 dicere）' },
    ],
  },
  {
    word: 'geology', phonetic: '/dʒiˈɒlədʒi/', definition: '地质学',
    segments: [
      { text: 'ge',  type: 'root',      phon: 'dʒi',  meaning: '地球，土地' },
      { text: 'o',   type: 'connector', phon: 'ˈɒ',   meaning: '连接元音' },
      { text: 'log', type: 'root',      phon: 'lə',   meaning: '学说，研究' },
      { text: 'y',   type: 'suffix',    phon: 'dʒi',  meaning: '名词后缀' },
    ],
  },
  {
    word: 'export', phonetic: '/ɪkˈspɔːrt/', definition: '出口',
    segments: [
      { text: 'ex',   type: 'prefix', phon: 'ɪkˈs',  meaning: '向外' },
      { text: 'port', type: 'root',   phon: 'pɔːrt', meaning: '搬运，运' },
    ],
  },
  // 未拆解的词，演示「待拆解」状态
  { word: 'spectator' },
];

let added = 0;
for (const item of SEED) {
  const before = queries.getByWord(item.word);
  queries.upsertWord(item);
  if (!before) added++;
}
const c = queries.counts();
console.log(`种子数据完成：新增 ${added} 个，共 ${c.total} 个（已拆解 ${c.done}，待拆解 ${c.pending}）。`);

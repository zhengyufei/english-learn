# 词根单词本（english-learn）

一个本地优先的英语词根学习应用：把单词按 `prefix` / `root` / `suffix` / `connector` 拆解，用颜色、IPA、中英释义和发音辅助记忆。

当前版本已经迁移为 **Next.js + React + TypeScript**，数据仍使用项目根目录的 `words.db`，发音缓存仍在 `audio/`。

## 快速开始

```bash
npm install
npm run dev
```

然后访问 `http://localhost:3000`。

常用命令：

```bash
npm test
npm run typecheck
npm run build
npm run import -- data/你的文件.json
npm run seed
```

## 技术栈

- Next.js App Router + React + TypeScript
- Tailwind CSS + shadcn-style 本地 UI 组件
- Radix UI primitives：Select、Tabs、ScrollArea
- lucide-react 图标
- TanStack Query：接口数据缓存、loading、error
- Zustand：筛选条件和当前选中单词
- Vitest + React Testing Library + MSW：组件、纯函数和 API client 测试
- better-sqlite3：本地 SQLite

## 架构

| 路径 | 作用 |
|---|---|
| `src/app/` | Next App Router 页面、布局、API route handlers |
| `src/components/` | React 业务组件和本地 UI primitives |
| `src/lib/` | 共享类型、API client、词根展示工具函数 |
| `src/server/` | SQLite 查询和发音缓存，仅服务端使用 |
| `src/store/` | Zustand 客户端状态 |
| `src/test/` | Vitest/RTL 测试配置 |
| `tools/*.ts` | 数据导入、待拆解导出、自动批处理辅助脚本 |
| `data/` | 导入和批处理用 JSON 数据 |
| `words.db` | SQLite 数据库 |
| `audio/` | 发音本地缓存，Git 忽略 |

## 数据库表结构

```text
words
  word          原单词（小写，唯一）
  phonetic      整词 IPA（带斜杠，如 /ɪnˈkredəbl/）
  definition    中文释义
  definition_en 英文释义
  audio_url     整词读音地址
  decomposed    0=待拆解  1=已拆解

roots
  text          部件拼写
  type          prefix | root | suffix | connector
  phon          该部件 IPA（不带斜杠）
  meaning       中文含义
  audio_url     该词根读音地址

word_roots
  word_id, root_id, position
```

## 导入数据格式

```json
[
  {
    "word": "incredible",
    "phonetic": "/ɪnˈkredəbl/",
    "definition": "难以置信的",
    "definition_en": "impossible to believe",
    "segments": [
      { "text": "in", "type": "prefix", "phon": "ɪn", "meaning": "否定，不" },
      { "text": "cred", "type": "root", "phon": "ˈkred", "meaning": "相信" },
      { "text": "ible", "type": "suffix", "phon": "əbl", "meaning": "能……的" }
    ]
  }
]
```

导入：

```bash
npm run import -- data/你的文件.json
```

只想先占位待拆解时，写 `{ "word": "example" }` 即可。

## 词根拆解规范

1. 各部件 `text` 顺序拼接后必须等于原单词小写形式。
2. 站得住脚再切分；不确定就整词作为单一 `root`。
3. `prefix` 是前缀，`suffix` 是后缀，`connector` 是连接成分，`root` 是实义核心。
4. 屈折/派生也拆：`books = book+s`，`cleaned = clean+ed`，`quickly = quick+ly`。
5. 复合词拆成各词根：`bedroom = bed+room`。
6. 有拼写变化时，以能拼回原词的表面形式为准。
7. `definition` 写中文，`definition_en` 写英文，`segment.meaning` 写中文含义。

## API

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/words?q=&frag=&type=&status=` | 搜索和过滤单词 |
| POST | `/api/words` | 导入单个单词或 `{ words: [] }` |
| GET | `/api/words/:word` | 单词详情 |
| PUT | `/api/words/:id/segments` | 更新某词拆解 |
| GET | `/api/counts` | 总数 / 已拆解 / 待拆解 |
| GET | `/api/segments` | 词根按类型分组统计 |
| PUT | `/api/roots` | 更新某个词根 |
| GET | `/api/audio?text=&type=` | 发音缓存端点 |

## 数据安全

- `words.db` 是主数据文件，会纳入 Git。
- `audio/` 不纳入 Git，按需缓存发音。
- `words.db-shm`、`words.db-wal` 不纳入 Git。
- 迁移和普通开发不要直接删库、重建库或清理 `audio/`。

# Next.js Migration Review

## 目标

这次改造把原来的 Express + 静态 HTML/CSS/DOM JavaScript 应用迁移为 Next.js App Router + React + TypeScript。核心目标有两个：

1. 让项目架构从脚本式页面升级为现代前端工程。
2. 展示一套适合 AI 协作继续扩展的 React 组件化写法。

迁移过程中没有重建 `words.db`，也没有清理 `audio/`。数据库完整性检查结果为 `ok`，当前词库统计为 `total=8669`、`done=8669`、`pending=0`。

## 用例先行

迁移前先写了用例文档：`docs/use-cases/nextjs-migration-use-cases.md`。覆盖的核心路径是：

- 查看总词数、已拆解、待拆解。
- 按单词、词根片段、片段类型、拆解状态筛选。
- 点击单词查看彩色拆解、IPA、中英释义和片段含义。
- 播放整词与片段发音，沿用本地 `audio/` 缓存。
- 继续用脚本导入 JSON 数据。
- 能运行测试、类型检查、lint 和生产构建。

## 技术选型

采用了你给出的 `F:\ai-react` 方向，并用 AnySearch 查了一轮流行组件路线，结论是：

- `Next.js + React + TypeScript`：作为主应用框架。
- `App Router`：使用新 Next 项目的默认路由模型。
- `Tailwind CSS`：做页面布局和视觉系统。
- `shadcn-style local components + Radix UI`：组件代码在本项目内，方便继续改样式和行为。
- `lucide-react`：按钮和工具图标。
- `TanStack Query`：管理 `/api/*` 数据请求、缓存、loading 和 error。
- `Zustand`：管理筛选条件和当前选中单词。
- `MSW + Vitest + React Testing Library`：测试 API client、纯函数和 React 组件。
- `better-sqlite3`：保留原 SQLite 数据层。

## React 写法

React 端倾向于小组件组合，而不是把所有逻辑塞进一个页面文件：

- `WordExplorer`：页面主容器，只负责组合查询、状态和主要布局。
- `FilterToolbar`：搜索、类型选择、状态 tabs、清除。
- `RootRail`：词根快速筛选。
- `WordList`：单词列表。
- `WordDetail`：单词详情、拆解表格、发音按钮。
- `SegmentedWord`：统一渲染 `morn·ing` 这类彩色拆解。
- `SpeakButton`：统一处理发音按钮。
- `src/components/ui/*`：本地 shadcn 风格基础组件。

服务端数据放在 `src/server/*`，客户端只通过 `src/lib/api-client.ts` 访问 API，避免 React 组件直接碰 SQLite。

## UI 思路

界面没有做落地页，而是直接进入学习工具：

- 顶部显示工具名称和统计数字。
- 中间是紧凑筛选栏。
- 主体为三栏：词根、单词、详情。
- 配色保留词根学习的重点：前缀、词根、后缀、连接成分各自有明确颜色，多词根循环色。
- 使用图标按钮承载朗读、搜索、清除等动作，按钮带可访问 `aria-label`。

整体是学习工作台风格，信息密度比营销页更高，适合反复查词和对比词根。

## 改造后架构

```text
src/app/
  layout.tsx
  page.tsx
  globals.css
  api/*/route.ts

src/components/
  ui/*
  filter-toolbar.tsx
  root-rail.tsx
  word-list.tsx
  word-detail.tsx
  word-explorer.tsx

src/lib/
  api-client.ts
  segments.ts
  types.ts
  utils.ts

src/server/
  db.ts
  audio.ts

src/store/
  use-word-filters.ts

tools/
  *.ts
```

旧的 `server.js`、`db.js`、`import.js`、`seed.js`、`public/*.js/html/css`、`tools/*.mjs` 已移除或迁移。当前源码检查没有 `.js/.mjs/.cjs/.jsx` 文件。

## 验收结果

已通过：

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

额外检查：

- `words.db` integrity check: `ok`
- 数据统计：`total=8669`、`done=8669`、`pending=0`
- `rg --files | rg "\.(js|mjs|cjs|jsx)$"`：无源码残留
- 浏览器验证：`http://localhost:3000` 可打开，首屏数据加载正常，搜索 `morning` 可看到拆解和朗读按钮，修复后无新的控制台 error/warn。

## 后续建议

- 如果要继续做编辑能力，可以新增受控表单组件，复用 `PUT /api/words/:id/segments`。
- 如果词库继续变大，可以给 `/api/words` 增加分页，TanStack Query 可以自然接 `useInfiniteQuery`。
- 如果要做移动端深度适配，可以把三栏布局进一步做成 tab/抽屉式工作流。


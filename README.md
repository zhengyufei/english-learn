# 词根单词本（english-learn）

一个**本地网页应用**：把英语单词按 **词根 / 词缀**（prefix·root·suffix·connector）彩色拆分展示，配 IPA 音标分段、中英释义、整词与词根的真人发音。核心目的是**按词根记忆**，而不是死背整串字母。

> 例：`in·cred·ible` = in(不) + cred(相信) + ible(能…的) → "难以置信的"；多个词根用不同颜色，一眼可辨。

---

## 快速开始

```bash
npm install          # 依赖：express + better-sqlite3
npm run seed         # 写入示例数据（首次可选）
npm start            # 启动，访问 http://localhost:5173
```

- 数据库是项目根目录的 `words.db`（SQLite，自动创建）。
- 前端是纯 HTML/JS，改 `public/` 下文件后**刷新浏览器**即可，无需重启。
- 改了 `db.js` / `server.js` 需要**重启** `npm start`。

> Windows 提示：停止服务用
> `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ? { $_.CommandLine -like '*server.js*' } | % { Stop-Process $_.ProcessId -Force }`

---

## 架构

| 文件 | 作用 |
|---|---|
| `db.js` | SQLite 表结构、所有查询、读音 URL 生成。**唯一写库入口** `queries.upsertWord()` |
| `server.js` | Express，提供 JSON API + 静态前端 + **发音缓存端点** |
| `import.js` | 命令行批量导入：`node import.js <data.json>`（已存在则更新）|
| `seed.js` | 示例数据 |
| `public/` | 前端（index.html / app.js / style.css）——查词、过滤、词根 chip、🔊 |
| `tools/` | 从 PDF/词表扩充词库的流水线脚本（见下）|
| `data/` | 导入用的 JSON 数据文件 |
| `audio/` | 发音文件本地缓存（点击时按需回源、存盘，下次离线播放）|

---

## 数据库表结构（正规化，词根独立复用）

```
words        单词表
  word          原单词（小写，唯一）
  phonetic      整词 IPA（带斜杠，如 /ɪnˈkredəbl/）
  definition    中文释义
  definition_en 英文释义
  audio_url     整词读音地址（默认指向本地缓存端点）
  decomposed    0=待拆解  1=已拆解

roots        词根/词缀字典（同一 text+type 只存一行，多个单词共享）
  text          部件拼写（小写）
  type          prefix | root | suffix | connector
  phon          该部件 IPA（不带斜杠）
  meaning       中文含义
  audio_url     该词根读音地址

word_roots   关联表：单词由哪些词根、按什么顺序组成
  word_id, root_id, position(从0起)
```

同一个词根（如 `port` 携带）只存一份、被多个单词共享；给它配一次读音/释义，所有相关词都生效。

---

## 导入数据格式（扩充单词的标准方式）

写一个 JSON 数组，每个元素是一个单词。**这是给单词补全/拆解的唯一标准格式**：

```json
[
  {
    "word": "incredible",
    "phonetic": "/ɪnˈkredəbl/",
    "definition": "难以置信的",
    "definition_en": "impossible to believe",
    "segments": [
      { "text": "in",   "type": "prefix", "phon": "ɪn",    "meaning": "否定，不" },
      { "text": "cred", "type": "root",   "phon": "ˈkred", "meaning": "相信（拉丁 credere）" },
      { "text": "ible", "type": "suffix", "phon": "əbl",   "meaning": "能……的" }
    ]
  }
]
```

然后：

```bash
node import.js data/你的文件.json
```

字段说明：
- 只想**先入库占位**（待拆解）：给 `{ "word": "xxx" }` 即可，省略 `segments`。
- `audio_url` 一般**不用填**：`upsertWord` 会自动指向本地缓存端点 `/api/audio?text=...`，点击时回源有道发音并存盘。
- `phon` 不带斜杠；整词 `phonetic` 带斜杠。

### 词根拆解规范（务必遵守，保证一致性）

1. **各部件的 `text` 顺序拼接后必须等于原单词**（小写）。`import.js` 会校验并对不一致项告警。
2. 只做**站得住脚的**切分；查不到可靠词源就**整词作为一个 `root`**（单一词素的词如 cat/dog/red 就是一段）。**不要编造假词根。**
3. 类型：
   - `prefix` 前缀：un- in- ex- re- dis- pre- trans- …
   - `suffix` 后缀：-s -ed -ing -er -ly -tion/-ion -ful -ness -y …
   - `connector` 连接成分：构词连接元音（如 speed**o**meter 的 -o-）
   - `root` 词根：其余有实义的核心部件
4. 屈折/派生也要拆：`books`=book+s，`cleaned`=clean+ed，`quickly`=quick+ly。
5. 复合词拆成各词根：`bedroom`=bed+room，`afternoon`=after+noon，`newspaper`=news+paper。
6. 派生时拼写有增删（如 beauty→beauti+ful、Dane→dan+ish）时，以**能拼回原词的表面形式**为准（保证第 1 条）。
7. 释义：`definition` 中文、`definition_en` 英文；每个 `segment.meaning` 写该部件的中文含义。

---

## API

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/words?q=&frag=&type=&status=` | 列表/搜索/过滤。`frag`=按词根片段，`type`=prefix/root/suffix/connector，`status`=all/done/pending |
| GET | `/api/words/:word` | 单词详情（含拆解 segments）|
| GET | `/api/counts` | 总数 / 已拆解 / 待拆解 |
| GET | `/api/segments` | 词根按类型分组统计（过滤下拉/词根复用）|
| GET | `/api/audio?text=&type=` | 发音（命中本地缓存直接返回，未命中回源有道并存盘）|
| POST | `/api/words` | 导入：`{word,...}` 单个，或 `{words:[...]}` 批量原词 |
| PUT | `/api/words/:id/segments` | 更新某词拆解 |
| PUT | `/api/roots` | 更新某词根（含读音）|

读音口音：`db.js` 里 `AUDIO_TYPE`（1/2 = 英/美音），改后重新生成链接即可。

---

## 从零扩充词库的完整流水线（tools/）

适用于"丢一本扫描版 PDF / 一份词表进来，自动扩充词库"。以新概念 1 为例已跑通，脚本可复用。

### A. 已经有词表（最简单）
直接按上面的"导入数据格式"写 JSON → `node import.js`。

### B. 从扫描版 PDF 提取（需要 OCR）

依赖（一次性安装）：
```bash
python -m pip install pymupdf wordfreq pyspellchecker
scoop install tesseract        # Windows；并下载 eng.traineddata 到 tessdata
```

1. **OCR 全本** → 纯文本
   改 `tools/ocr_all.py` 顶部的 `PDF` 路径，然后：
   ```bash
   python tools/ocr_all.py      # 输出 tools/nce1_ocr.txt
   ```
   （`tools/probe.py` 可先探测是否扫描件、`tools/ocr_test.py` 抽页验证质量。）

2. **分词 + 去重 + 过滤** → 待入库词表
   ```bash
   python tools/tokenize_words.py   # 输出 data/nce1_words.json + data/nce1_ranked.json + tools/tokenize_report.txt
   ```
   过滤逻辑：英文词典(pyspellchecker) + 词频(wordfreq) + **大小写**（剔除几乎总大写的人名/缩写）+ 长度。月份/星期/语言等"常大写但是真词"在脚本里有白名单 `RESCUE_CAP`。被剔除项见 `tools/rejected_words.txt`。

3. **入库（待拆解）**
   ```bash
   node import.js data/nce1_words.json
   ```

4. **批量拆解补全**（用 Claude 生成 IPA+中英释义+词根，并剔除 OCR 噪声/人名）
   - 导出待拆解清单：`node tools/dump_pending.mjs`（→ `data/pending.json`）
   - 用**多智能体工作流**并行处理：每个子代理读取一段词，按上面的"拆解规范"产出 JSON 写到 `data/auto/batch_*.json`，对 OCR 噪声/人名标记 `{ "valid": false, "reason": "..." }`。
     （工作流脚本见 `~/.claude/.../workflows/scripts/enrich-nce1-*.js`，可作模板；或不用工作流，由 agent 直接按 batch 生成 JSON。）
   - 应用结果（有效词入库、非词从库删除、校验拼接）：
     ```bash
     node tools/apply_auto.mjs
     ```

> 小批量人工补全/订正：直接写一个 `data/xxx.json` 走 `node import.js` 覆盖即可（`upsertWord` 是 upsert）。

---

## 给后续 agent 的提示

- **加词永远走 `import.js` + 标准 JSON 格式**，不要直接写 SQL，保证词根表复用与读音生成一致。
- 拆解**严格遵守上面的 7 条规范**，尤其第 1 条（部件拼接 == 原词）。
- 大批量（上千词）才用多智能体工作流；几十词直接生成 JSON 导入更省。
- OCR 结果难免有残留噪声/人名，拆解时顺手用 `valid:false` 标记并由 `apply_auto.mjs` 清理。
- 不确定的词源拆分，宁可整词作单一 `root`，也不要编造词根。

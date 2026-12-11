# Giants · 巨人肩上

Stand on the shoulders of giants. 站上巨人的肩膀。

https://giants.leisurecat.cloud — 一座以人物为单位的纪念馆。首页是一座旋转书架，每位人物是一本竖立的书；轻触书脊进入他的馆。每座馆骨架相同（长卷 / 原典 / 语录 / 生平 / 对话），外观单独设计。

第一期：首页转盘 + 巴菲特馆（1930–2026）。芒格、乔布斯在书架上占位，显示“即将开放”。

## 结构

```
public/                     静态页面，无构建步骤、无框架
  index.html                首页：CSS 3D 旋转书架（拖动惯性、上下换领域、轻触放大进入）、随机一位、可搜索列表
  people.json               书架上的所有人物（数据驱动）
  assets/lang.js            中 / 英界面切换（记在 localStorage，全站共用）
  buffett/                  巴菲特馆
    index.html  hall.css  hall.js
    brk.css                 彩蛋：“伯克希尔官网模式”的纯 HTML 样式
    data/performance.json   1965–2025 每股市值 / 账面价值 / 标普 500 年度变化（取自股东信表格）
    data/letters.json       1965–2025 全部年份的信件索引、官网链接、11 封导读（中英对照摘录 + 要点）
    data/quotes.json        37 条逐字核对过的语录 + 8 条“存疑 / 误传”
    data/timeline.json      生平节点，每条带出处和“问问他”的预填问题
src/
  worker.js                 Cloudflare Worker：POST /api/chat
  search.js                 BM25 关键词检索（在 Worker 内存里建索引）
  verify.js                 回答里的“原话”必须能在检索到的段落里逐字找到，否则删去并告知读者
  personas.js               每位可对话人物的口吻与时间边界（事实只来自检索到的原文）
  corpus/buffett.json       检索语料：1977–2024 致股东信 + 2025-11-10 感恩节信，按段切块。
                            不进 git（不转载全文），部署和测试前用下面的脚本生成
scripts/build_buffett_corpus.py   从伯克希尔官网重新生成语料（需要 curl、pdftotext）
tests/                      npm test：语录逐字核对、业绩数据核对、检索与引文校验
```

## 对话怎么工作

1. 用 DeepSeek（`deepseek-flash`，与桌游站 `/api/pick` 相同的接入方式）把问题转成英文检索词——信件是英文的。
2. 在语料里做 BM25 检索，取 6 段。
3. 再调一次 DeepSeek，按 JSON 输出 `quote`（必须逐字摘自某一段）和 `infer`（按他思路的推断）。
4. `verify.js` 逐条核对引文，核不上的删掉，前端会显示“有 n 条引文没能在原信里逐字找到，已经删去”。
5. 前端：原话用实线框，可展开看所在段落并打开官网原信；推断用虚线。

密钥：Worker secret `DEEPSEEK_API_KEY`（`wrangler secret put DEEPSEEK_API_KEY`）。没有密钥时接口返回 503 和明确提示，不会换模型或返回假数据。限流：每个 IP 每分钟 10 次。

## 加一位新人物

1. 在 `public/people.json` 加一项：`id`、`status`（`open` / `soon`）、`shelf`（领域，首页按它分层；新领域还要在 `public/index.html` 的 `SHELVES` 里加一行）、`name`、`short`、`years`、`spine`（书脊配色），开放后再加 `href` 和 `quote`。
2. 新建 `public/<id>/`：页面、样式各自设计；数据放 `public/<id>/data/`。可以参照 `buffett/` 的栏目骨架。
3. 如果要对话：生成 `src/corpus/<id>.json`（同样的 `{id, src, title, url, text}` 段落格式），在 `src/worker.js` 的 `CORPORA` 和 `src/personas.js` 里各加一项，前端请求时传 `person: "<id>"`。
4. 在 `tests/` 里为新数据加核对（引文逐字出现在语料里），`npm test` 通过再部署。

## 本地开发与部署

```
python3 scripts/build_buffett_corpus.py /tmp/brk   # 先生成语料（只需一次）
npm test
npx wrangler dev        # http://localhost:8787
npx wrangler deploy     # 部署到 giants.leisurecat.cloud（自定义域名在 wrangler.jsonc）
```

## 原则

- 事实必须可查：语录只收能在原文里逐字找到的；找不到出处的进“存疑”。数字取自伯克希尔公开的表格。
- 只摘录、链接原文，不整篇转载。中文是本站译文，以英文为准。
- 基于公开资料的 AI 模拟，与本人、家属及相关公司无关。不做声音。

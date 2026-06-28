---
name: pretty-card
description: 把任意一段文本变成一张可视化卡片 PNG（杂志风知识卡 / 小红书图文 / 概念卡）。当用户想把文字、概念、知识点、笔记做成好看的图片用于分享（尤其小红书、公众号、PPT 配图）时使用。输入可以是粘贴的文本、本地文件、网页抓取的内容或插件传来的数据；输出是一张高清 PNG。依赖 shot-scraper CLI（playwright<1.51）。
---

# pretty-card

把**任意一段文本**渲染成一张**可视化卡片 PNG**。沿用杂志感视觉规范：暖色调、衬线大标题、编号要点、清晰的顶/底信息条。

## 何时触发

用户表达类似意图时：
- “把这段话/这个概念做成一张卡片 / 知识卡 / 小红书图”
- “帮我做一张讲 XX 的图，发小红书 / 公众号”
- “把这篇笔记/文章变成图文卡片”
- 浏览器插件抓到一段内容，要求生成配图

## 依赖（先确认）

- `shot-scraper` CLI + 无头浏览器，且 **playwright 必须 < 1.51**（≥1.51 移除了 `devtools` 参数，shot-scraper 会在截图时报 `TypeError: launch() got an unexpected keyword argument 'devtools'`）。
- `render.sh` 已封装好查找逻辑：优先用 PATH 里的 `shot-scraper`，找不到则回退到 `~/.venvs/shot-scraper/bin/shot-scraper`。
- 若未安装，按 `render.sh` 报错里的三行命令装好即可。

## 工作流程

1. **理解输入文本**：读用户给的文本（粘贴 / 文件 / 抓取结果都行），提炼成卡片字段：
   - 顶部：序号（如 `No. 01`）+ 栏目标识
   - 标签：一个英文小标签（如 `CONCEPT` / `TIPS` / `GUIDE`）
   - 大标题：中文主标题 +（可选）一行英文术语（英文会以橙色斜体衬线呈现，是视觉焦点）
   - 副标题：一句话点出核心
   - 要点：**2–4 个**，每个 = 编号 + 短标题 + 一句话说明（说明控制在 ~30 字内）
   - 底部：品牌名 + 课程/出处信息
   提炼时抓重点、做减法——卡片是“一眼能读完”，不是塞满文字。

2. **选风格与尺寸**（用户没指定就用默认）：
   - 风格 `data-style`：`magazine`（默认·杂志暖橙）/ `xhs`（小红书·珊瑚红圆角）/ `morandi`（莫兰迪雾灰）/ `minimal`（极简黑白）
   - 尺寸 `data-size`：`portrait`（默认·1080×1350 竖版）/ `square`（1080×1080 方版）/ `landscape`（1280×720 横版）

3. **生成 HTML**：复制 `template.html`，替换所有 `<!-- FILL -->` 区域的占位文字，并在 `<body>` 上设好 `data-style` / `data-size`。把成品写到工作目录（如 `<主题>-card.html`）。

4. **渲染 PNG**：调用 `render.sh`，宽高要和尺寸对应：

   | data-size | 命令宽高 |
   |-----------|---------|
   | portrait  | `1080 1350` |
   | square    | `1080 1080` |
   | landscape | `1280 720`  |

   ```bash
   bash .claude/skills/pretty-card/render.sh <你的.html> <输出.png> 1080 1350
   ```
   （`--retina` 已内置，输出为 2 倍高清图，即 portrait → 2160×2700。）

5. **自检并交付**：用 Read 打开生成的 PNG 看一眼，确认字体加载正常、没有文字溢出或截断，然后把成品路径告诉用户。若有溢出 → 减少要点数量或精简文字后重渲。

## 视觉规范要点（沿用 vibe-card.html）

- 字体：中文标题 思源宋体（Noto Serif SC），英文术语 Playfair Display 斜体，正文 思源黑体（Noto Sans SC）—— 均经 Google Fonts 加载，所以 `render.sh` 用 `--wait 2500` 等字体就位。
- magazine 配色：背景米色 `#ece7de`、主色橙 `#e8682a`、深墨字 `#2b2722`。
- 结构靠两条粗实线（顶/底）和细分隔线营造杂志排版感；编号用大号衬线橙字。

## 参考

- `template.html` —— 参数化模板（含 4 风格 × 3 尺寸的全部 CSS）
- `examples/vibe-coding.html` + `examples/vibe-coding.png` —— “什么是 Vibe Coding” 完整示例（magazine + portrait）

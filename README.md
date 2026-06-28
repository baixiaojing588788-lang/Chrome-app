# Pretty Card · 文字变视觉卡片

把**任意一段文字 → 杂志感视觉卡片 PNG**，主要用于发**小红书 / 公众号**配图。

输入一段话或一个概念，输出一张排版讲究、暖色调、有杂志感的高清图片。同一套视觉规范，提供**三种用法**：命令行出图、Claude Skill、浏览器自助工具（网页版 + Chrome 插件）。

![示例卡片](vibe-card.png)

---

## 三种形态，挑你顺手的用

| 形态 | 适合谁 | 是否需要装东西 |
| --- | --- | --- |
| **Chrome 插件** | 想随手就用：网页选中文字右键即可生成 | 仅需把 `extension/` 导入 Chrome（开发者模式，本地） |
| **网页工具** | 想要一个本地小工具，双击就开 | 不需要，双击 `pretty-card-studio.html` 即可 |
| **CLI / Skill** | 想要像素级精确、批量出图、用 Google 字体 | 需要 `shot-scraper`（Playwright）环境 |

> 三者**共享同一套视觉规范**，效果一致；插件 / 网页版是 Skill 视觉规范在浏览器里的复刻。

---

## 快速上手

### 方式一：Chrome 插件（最省事）

1. Chrome 地址栏输入 `chrome://extensions`，打开右上角 **开发者模式**。
2. 点 **加载已解压的扩展程序**，选中本项目的 `extension/` 文件夹。
3. 工具栏出现 Pretty Card 图标后即可使用：
   - 点图标 → 右侧侧边栏工作台，输入文字、选风格、生成、下载。
   - 或在任意网页**选中文字 → 右键 → 用 Pretty Card 生成卡片**。

详细图文说明见 [extension/README.md](extension/README.md)。

### 方式二：网页工具（双击即用）

直接用浏览器打开 `pretty-card-studio.html` 即可，无需安装、无后端、纯本地出图。

### 方式三：CLI / Claude Skill（最高保真）

依赖 [`shot-scraper`](https://github.com/simonw/shot-scraper)（基于 Playwright 无头浏览器），用 Google Fonts 渲染像素级精确的卡片：

```bash
bash .claude/skills/pretty-card/render.sh <输入.html> <输出.png> 1080 1350
```

> ⚠️ 兼容性约束：Playwright 必须 `<1.51`（shot-scraper 1.8 仍依赖已被移除的 `launch(devtools=...)`）。

---

## 视觉规范

- **布局**：顶部条（序号 + 栏目）→ 标签 + 大标题（中文 + 英文斜体）+ 副标题 → 2~4 个编号要点 → 底部品牌信息，靠两条粗线分隔，杂志排版感。
- **配色**（默认 magazine）：背景米色 `#ece7de`、主色橙 `#e8682a`、深墨字 `#2b2722`。
- **风格**：`magazine`（杂志暖橙）/ `xhs`（小红书珊瑚红圆角）/ `morandi`（莫兰迪雾灰）/ `minimal`（极简黑白）。
- **尺寸**：`portrait`（1080×1350，默认）/ `square`（1080×1080）/ `landscape`（1280×720）。

---

## 目录结构

```
.
├── pretty-card-studio.html       # 网页工具（单文件，双击即用）
├── vibe-card.html / .png         # 最早的手写示例
├── extension/                    # Chrome 插件（MV3，侧边栏 + 右键，纯离线）
│   ├── manifest.json  background.js  sidepanel.html  sidepanel.js
│   ├── lib/  icons/  README.md
└── .claude/skills/pretty-card/   # Claude Skill（视觉规范真相源 + shot-scraper 渲染）
    ├── SKILL.md  template.html  render.sh  examples/
```

---

## 文案智能拆分

- **默认**：内置纯前端拆分，把整段文字自动分成标题 / 副标题 / 要点，零依赖、离线。
- **可选**：填自己的 Anthropic API Key，前端直连把文本精炼成结构化卡片内容；失败自动回退到内置拆分。Key 只存浏览器本地 `localStorage`。

---

## 说明

纯本地工具，浏览器内出图、无后端、无数据上传。Chrome 插件为开发者模式本地加载，未上架商店。

# Pretty Card 项目

把**任意文字 → 杂志感视觉卡片 PNG**（主要用于发小红书/公众号配图）。
从一个 CLI 截图工具起步，逐步沉淀为「Skill + 网页工具 + Chrome 插件」三种形态，共享同一套视觉规范。

> 本文件是项目的长期记忆，供后续持续迭代时快速进入上下文。

---

## 用户背景（重要）

- **不懂技术**，需要把技术细节的选择转成「体验/形态」层面的问题来问。
- 这是一台**公司电脑**（装了 Puppet 配置管理，IT 可能可见所装软件）；涉及"装东西"时要提醒合规，但技术操作都在用户目录、可逆。
- 目标产出是**发小红书的视觉卡片**，审美偏杂志感、暖色调。
- 用中文沟通。

---

## 三种形态（按演进顺序）

### 1. `shot-scraper` CLI（底层出图能力）
- 网页截图工具（Simon Willison 出品），用 Playwright 无头浏览器把 HTML 渲染成 PNG。
- 安装在独立 venv：`~/.venvs/shot-scraper/`，命令全路径 `~/.venvs/shot-scraper/bin/shot-scraper`。
- 已软链到 `~/.local/bin/shot-scraper`；用户已手动把 `~/.local/bin` 加进 PATH（在 `~/.bash_profile`）。
  - ⚠️ **本工具环境（非交互 shell）里 PATH 可能不含它，脚本中一律用全路径**。
- ⚠️ **关键兼容性约束：Playwright 必须 `<1.51`**（当前锁 `1.48.0`）。
  - 原因：Playwright ≥1.51 移除了 `launch(devtools=...)` 参数，shot-scraper 1.8 仍在传它，否则截图时报
    `TypeError: launch() got an unexpected keyword argument 'devtools'`（`--version` 不报、一截图就报）。
  - 重装/升级后若复现，降级 Playwright：`~/.venvs/shot-scraper/bin/pip install 'playwright<1.51' && ~/.venvs/shot-scraper/bin/shot-scraper install`。

### 2. `pretty-card` Skill（视觉规范的单一真相源）
- 位置：`.claude/skills/pretty-card/`
- 用 shot-scraper 渲染，输出**像素级精确**、用 Google Fonts（Playfair Display + 思源宋体/黑体）的卡片。
- 文件：`SKILL.md`（流程说明）、`template.html`（4 风格 × 3 尺寸的参数化模板）、`render.sh`（封装 shot-scraper）、`examples/`。
- **视觉规范以此为准**，网页版/插件版都是对它的浏览器内复刻。
- 适合：要最高保真成品、批量、或在对话里让 Claude 直接出图。

### 3. 网页工具 + Chrome 插件（用户自助）
- `pretty-card-studio.html` — 单文件本地网页版（Bento Grid 工作台，深色主题）。
- `extension/` — Chrome 插件（Manifest V3，**侧边栏 Side Panel** 形态 + 网页选中文字**右键生成**）。
- 二者都在**浏览器内**用 `html-to-image` 把卡片 DOM 导出成 PNG，无后端。

---

## 视觉规范（所有形态统一）

- 布局：顶部条（序号+栏目）→ 标签(CONCEPT) + 大标题(中文+英文斜体) + 副标题 → 2~4 个编号要点 → 底部品牌+信息，靠两条粗线分隔，杂志排版感。
- 配色（默认 magazine）：背景米色 `#ece7de`、主色橙 `#e8682a`、深墨字 `#2b2722`。
- 风格：`magazine`(杂志暖橙) / `xhs`(小红书珊瑚红圆角) / `morandi`(莫兰迪雾灰) / `minimal`(极简黑白)。
- 尺寸：`portrait`(1080×1350，默认) / `square`(1080×1080) / `landscape`(1280×720)。
- 字体：
  - Skill 版（shot-scraper）：Google Fonts —— Playfair Display(英文斜体) + 思源宋体(中文标题) + 思源黑体(正文)。
  - 网页/插件版：见下方「关键坑 2」，用**系统字体回退**（宋体/苹方/Georgia）。

---

## 关键技术决策 & 踩过的坑

### 坑 1：Playwright 版本（见上）—— 锁 `<1.51`。

### 坑 2：`html-to-image` 内联中文字体会卡死
- 浏览器内出图，`html-to-image` 默认会把页面所有 Google Fonts 字体 fetch 下来内联成 base64。
- **中文字体（思源/Noto SC）文件巨大，这一步会挂起**（无头环境实测 22s 仍卡 loading）。
- **解决**：导出时 `toPng(node, { skipFonts:true, pixelRatio:2 })` 跳过字体内联；卡片 CSS 用系统字体回退栈：
  - 标题 `"Songti SC","STSong",serif` / 正文 `"PingFang SC",system-ui` / 英文 `"Georgia",serif`。
  - 结果：导出**秒出**（实测单卡 ~130ms），视觉杂志感保留。
- 同时加了 15s 超时保护（`Promise.race`）。

### 坑 3：Chrome 插件 Manifest V3 的 CSP
- **禁止远程 `<script>`**（CDN）→ `html-to-image` 必须**下载到本地** `extension/lib/`。
- **禁止内联 `<script>`** → 所有 JS 抽到独立文件 `sidepanel.js`（内联 `<style>` 允许，故 CSS 仍内联在 html）。
- 离线化顺带把 UI 的 Google Fonts 也去掉，改系统字体 → 插件**完全离线**、无远程依赖。

### 坑 4：用 shot-scraper 调试网页"交互"不可靠（调试方法论）
- `shot-scraper --javascript '...click()...'` 注入点击来测异步出图流程，**时序与截图时机不可靠**，会误报"卡住"（实际功能正常）。
- **可靠做法**：在页面 JS 里临时加 `setTimeout(()=>go.click(), 800)` **页面内自动触发** + 顶部固定 `debug` 条打点，再用 shot-scraper **纯加载截图**看日志。验证完删除临时代码。
- 这套方法定位到「流程其实全程 DONE」，避免了对着假象瞎改。

---

## AI 文案方案（"本地 claude 模型"）

- 默认：**内置智能拆分**（`localDesign`，纯前端正则，把文本拆成标题/副标题/要点），零依赖、离线。
- 可选：勾选后填用户自己的 **Anthropic API Key**，前端 `fetch` 直连 `api.anthropic.com`（带 `anthropic-dangerous-direct-browser-access` header），用 `claude-sonnet-4-6` 把文本精炼成结构化 JSON；失败自动回退到内置拆分。Key 只存 localStorage。
- ⚠️ 浏览器/插件**无法**调用本地 shot-scraper 或某个本地 Claude 会话（浏览器跑不了 shell）——这是"纯本地浏览器内方案"的边界，已和用户讲明。

---

## 目录结构

```
浏览器插件/                        # 项目根
├── CLAUDE.md                     # 本文件
├── pretty-card-studio.html       # 网页工具（单文件，双击即用）
├── vibe-card.html / .png         # 最早的手写示例
├── .claude/skills/pretty-card/   # Skill（视觉规范真相源 + shot-scraper 渲染）
│   ├── SKILL.md  template.html  render.sh
│   └── examples/
└── extension/                    # Chrome 插件（MV3，侧边栏 + 右键）
    ├── manifest.json  background.js  sidepanel.html  sidepanel.js
    ├── lib/html-to-image.js      # 本地出图库
    ├── icons/                    # 16/48/128 + icon.html
    └── README.md                 # 安装/使用说明（给用户看）
```

---

## 如何验证改动（开发流程）

- **Skill / 卡片视觉**：改 `template.html` → `bash .claude/skills/pretty-card/render.sh <in.html> <out.png> 1080 1350` → 用 Read 看 PNG。
- **网页工具**：改 `pretty-card-studio.html` → `~/.venvs/shot-scraper/bin/shot-scraper pretty-card-studio.html --width 1240 --height 980 --wait 2500 -o out.png` 看 UI；测出图用「坑 4」的页面内自动触发法。
- **插件**：改 `extension/` → `chrome://extensions` 点刷新 ↻ → 真机测；UI 可用 shot-scraper 截 `sidepanel.html`（宽度 ~400 模拟侧栏）。
- 出图卡片样式（`.pc*`）在 studio 和 sidepanel 两处**各有一份拷贝**，改视觉时注意两边同步（未来可考虑抽成共享文件）。

---

## 后续迭代方向（候选）

- [ ] **自定义品牌**：让用户填页脚品牌名/栏目/序号/头像，存 localStorage。
- [ ] **链接抓正文**：插件加 content script，从当前网页提取正文自动填入（目前右键只带"选中文字"）。
- [ ] **字体一致性**：想让网页/插件版也用 Playfair+思源，需打包 woff2 子集到本地（注意中文字体体积，可能要按字裁剪）。
- [ ] **更多风格/模板**：增加风格主题；要点数自适应排版。
- [ ] **消除重复**：`.pc*` 卡片样式现有两份拷贝（studio + sidepanel），抽成单一共享 CSS。
- [ ] **批量/PDF**：一次导出多尺寸，或合成多页 PDF。
- [ ] 插件上架或打包 .zip 分发（目前是开发者模式加载）。
```

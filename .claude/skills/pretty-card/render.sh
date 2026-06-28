#!/usr/bin/env bash
# pretty-card 渲染脚本：把一个 HTML 卡片渲染成高清 PNG
# 用法: render.sh <input.html> <output.png> [width] [height]
# 默认尺寸 1080x1350（小红书竖版）。--retina 会输出 2 倍图。
set -euo pipefail

HTML="${1:?用法: render.sh <input.html> <output.png> [width] [height]}"
PNG="${2:?需要指定输出 png 路径}"
W="${3:-1080}"
H="${4:-1350}"

# 定位 shot-scraper：优先 PATH，其次本机已知 venv，否则报错
if command -v shot-scraper >/dev/null 2>&1; then
  SS="shot-scraper"
elif [ -x "$HOME/.venvs/shot-scraper/bin/shot-scraper" ]; then
  SS="$HOME/.venvs/shot-scraper/bin/shot-scraper"
else
  echo "✗ 找不到 shot-scraper。请先安装：" >&2
  echo "    python3 -m venv ~/.venvs/shot-scraper" >&2
  echo "    ~/.venvs/shot-scraper/bin/pip install shot-scraper 'playwright<1.51'" >&2
  echo "    ~/.venvs/shot-scraper/bin/shot-scraper install" >&2
  exit 1
fi

# --wait 2500：留足时间给 Google Fonts（Playfair / 思源宋黑）加载
"$SS" "$HTML" --width "$W" --height "$H" --retina --wait 2500 -o "$PNG"
echo "✅ 已生成：$PNG"

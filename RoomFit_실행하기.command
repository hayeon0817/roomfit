#!/bin/zsh
export PATH="/Users/hayeon/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "$(dirname "$0")"

PORT=4173
URL="http://localhost:${PORT}"

echo "========================================="
echo "  roomfit 앱을 실행하고 있어요..."
echo "  주소: ${URL}"
echo "  (종료하려면 이 창을 닫거나 Ctrl+C)"
echo "========================================="

# 이미 실행 중이면 브라우저만 바로 열기
if lsof -i :${PORT} -sTCP:LISTEN >/dev/null 2>&1; then
  open "${URL}"
  exit 0
fi

# 빌드 파일이 없으면 먼저 빌드
if [ ! -f "dist/index.html" ]; then
  npm run build
fi

# 1초 뒤 기본 브라우저로 자동 열기
(sleep 1 && open "${URL}") &

npm run preview -- --port ${PORT} --host

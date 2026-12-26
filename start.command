#!/bin/zsh
# 두 번 눌러 실행. 이 창을 닫으면 Launch Lab도 꺼집니다.
cd "$(dirname "$0")" || exit 1
if curl -s -o /dev/null http://localhost:4747/api/status; then open http://localhost:4747; exit 0; fi
(sleep 1; open http://localhost:4747) &
exec python3 server/server.py

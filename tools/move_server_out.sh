#!/bin/bash
# この Mac のサーバーを止めて、セーブ等を非公開のデータ用リポジトリに預ける（デスクトップへ引っ越すとき用）
#   使い方:  bash tools/move_server_out.sh
#   このあと、デスクトップ（Windows）で tools\windows\install_server.ps1 を実行すると、そこからセーブを読み込んで始まる
cd "$(dirname "$0")/.."
PORT=${PORT:-8765}
GH=tools/bin/gh; [ -x "$GH" ] || GH=gh
OWNER=$("$GH" api user --jq .login 2>/dev/null)
[ -n "$OWNER" ] || { echo "GitHub にログインしていません（$GH auth login）"; exit 1; }
DATA_REPO=$(grep -E '^DATA_REPO=' tools/server.conf 2>/dev/null | cut -d= -f2-)
DATA_REPO=${DATA_REPO:-$OWNER/nakama-data}

echo "🔧 メンテナンスを開始します（遊んでいる人はロビーに戻り、セーブされます）…"
touch tools/maintenance
sleep 4

echo "⏹  見張りと公開URLを止めます…"
bash tools/install_keep_online.sh --remove >/dev/null 2>&1

echo "⏹  サーバーを止めます（最後のセーブを書き出します）…"
PID=$(pgrep -f "server.py $PORT" | head -1)
if [ -n "$PID" ]; then
  kill "$PID" 2>/dev/null
  for i in $(seq 1 50); do kill -0 "$PID" 2>/dev/null || break; sleep 0.2; done
fi
rm -f tools/maintenance

echo "📦 セーブ等を $DATA_REPO に預けます…"
# Mac の python は証明書の場所を知らないことがあるので教える
SSL_CERT_FILE=${SSL_CERT_FILE:-/etc/ssl/cert.pem} python3 tools/data_push.py "$DATA_REPO" || { echo "⚠️ 預けられませんでした。もう一度実行してね"; exit 1; }
echo ""
echo "✅ Mac 側の準備ができました。次はデスクトップで install_server.ps1 を実行してね"
echo "   （Mac でまたサーバーを動かしたくなったら: bash tools/install_keep_online.sh）"

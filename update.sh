#!/bin/bash
# ゲームを更新する（毎回これを使う）
#   1. メンテナンス開始：遊んでいる人はロビーに戻り「メンテナンス中」になる（セーブは保存される）
#   2. GitHub Pages に新しいゲームを公開して、反映されるまで待つ
#   3. サーバーを新しい内容で起動し直す
#   4. メンテナンス終了：遊んでいる人の画面は自動で最新版に読み込み直される
#   使い方:  bash update.sh
cd "$(dirname "$0")"
PORT=${PORT:-8765}   # このゲーム専用（8000番はほかのテスト用サーバーとぶつかりやすい）
GH=tools/bin/gh; [ -x "$GH" ] || GH=gh

# このPCでサーバーが動いていないとき（サーバーはデスクトップ）：公開だけする。
# サーバー側の見張りが新しい版に気づいて、メンテナンス → 更新 → メンテナンス終了 を自動でやる
if ! pgrep -f "server.py $PORT" >/dev/null 2>&1; then
  echo "📦 GitHub に公開しています…"
  bash publish_github.sh || { echo "公開に失敗しました"; exit 1; }
  echo "✅ 公開しました。サーバー（デスクトップ）が1分ほどで気づいて、メンテナンスしながら自動で更新します"
  bash tools/sync_portal.sh   # ゲームコレクション（mononokatari.com）にも同じ版を出す
  exit 0
fi

echo "🔧 メンテナンスを開始します…"
touch tools/maintenance
sleep 2

echo "📦 GitHub に公開しています…"
if ! bash publish_github.sh; then
  echo "公開に失敗しました。メンテナンスを終了します"
  rm -f tools/maintenance
  exit 1
fi

# GitHub Pages に反映されるのを待つ（最大4分）
REPO=$(grep -E '^REPO=' tools/github.conf 2>/dev/null | cut -d= -f2-)
SHA=$(git rev-parse HEAD)
if [ -n "$REPO" ]; then
  echo "⏳ 公開ページへの反映を待っています…"
  for i in $(seq 1 48); do
    LINE=$("$GH" api "repos/$REPO/pages/builds/latest" --jq '.status + " " + .commit' 2>/dev/null)
    if [ "$LINE" = "built $SHA" ]; then echo "   反映されました"; break; fi
    sleep 5
  done
fi

echo "🔄 サーバーを起動し直しています…"
PID=$(pgrep -f "server.py $PORT" | head -1)   # このゲームのサーバーだけ（同じポートの別のサーバーは止めない）
if [ -n "$PID" ]; then
  kill "$PID" 2>/dev/null
  for i in $(seq 1 50); do kill -0 "$PID" 2>/dev/null || break; sleep 0.2; done
fi
nohup python3 server.py "$PORT" >> tools/server.log 2>&1 &
for i in $(seq 1 25); do pgrep -f "server.py $PORT" >/dev/null && break; sleep 0.2; done
sleep 1

rm -f tools/maintenance
echo "✅ 更新完了！ メンテナンスを終了しました（遊んでいる人の画面は自動で最新版になります）"
bash tools/sync_portal.sh   # ゲームコレクション（mononokatari.com）にも同じ版を出す

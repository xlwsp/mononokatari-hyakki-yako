#!/bin/bash
# ゲームコレクション（mononokatari.com）の「百鬼夜行」を、このゲームの最新版にそろえる
#   使い方:  bash tools/sync_portal.sh      （update.sh の最後に自動で呼ばれる）
# ゲームコレクションのフォルダ（~/game-portal）がないパソコンでは、何もしない
cd "$(dirname "$0")/.."
GAME=$(pwd)
P=${PORTAL:-$HOME/game-portal}
D="$P/games/hyakki-yako/game"
[ -d "$D" ] || { echo "（ゲームコレクションのフォルダがないので、mononokatari.com の更新はとばします）"; exit 0; }

cd "$P" || exit 1
# もう1台のPC・別の作業で変わった分を先に取りこむ（自分が変えていない途中の変更があれば、さわらない）
if [ -n "$(git status --porcelain)" ]; then
  echo "⚠️ ゲームコレクションに、まだ保存していない変更があるので、mononokatari.com の更新はとばしました"
  exit 1
fi
git pull -q --rebase origin main || { echo "⚠️ ゲームコレクションを最新にできませんでした"; exit 1; }

# ゲーム本体をコピー（遊ぶのに必要なものだけ。元絵 images/ やサーバー用のファイルは入れない）
rsync -a --delete --exclude .DS_Store "$GAME/js/" "$D/js/"
rsync -a --delete --exclude .DS_Store "$GAME/assets/" "$D/assets/"
rsync -a --delete --exclude .DS_Store "$GAME/sounds/" "$D/sounds/"
cp "$GAME/index.html" "$GAME/version.json" "$D/"

# 広告の読み込みなどを入れ直して、ページを作り直す
python3 tools/generate.py >/dev/null || { echo "⚠️ ページを作り直せませんでした"; git checkout -q -- . ; exit 1; }

if [ -z "$(git status --porcelain)" ]; then echo "mononokatari.com はもう最新です"; exit 0; fi
git add -A
git commit -q -m "百鬼夜行を最新版に更新" || exit 1
git push -q origin main || { echo "⚠️ mononokatari.com に送れませんでした"; exit 1; }
echo "🌐 mononokatari.com の百鬼夜行も更新しました（反映まで1〜2分）"

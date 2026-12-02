# モノノカタリ -百鬼夜行-（このリポジトリで作業する Claude へ）

## ユーザーについて
- **返事はいつも日本語で、やさしく**。英語の専門用語は使わないか、かならず言いかえる（英語が苦手）。
- Mac（学校にも持っていく）と Windows のデスクトップの**両方**でゲームを作る。

## しくみ
- 画面：Phaser 3（`index.html`, `js/`）。GitHub Pages（このリポジトリの main）で公開。
- サーバー：`server.py`（Python）。ゲームの計算は `js/sim.js` を Mac では jsc、それ以外では Node.js で動かす。ポートは **8765**。
- 公開URL：Cloudflare の一時URL。見張りスクリプトが `server` ブランチの `server.json` に書き、ゲームはそこを見てつなぐ。
- **サーバーはデスクトップ（Windows）の `~\mononokatari-server` フォルダで動く**（`tools/windows/keep_online.ps1` が見張り、
  main に新しい版が来たら自動でメンテナンス → 更新）。そのフォルダは**直接いじらない**。
- セーブ等（`tools/*.json`, `tools/feedback.jsonl`）はサーバーのPCと、非公開のデータ用リポジトリ（`tools/server.conf` の DATA_REPO）にある。

## 守ること
- 作業を始める前に `git pull --rebase origin main`（もう1台で変えた分を取りこむ）。
- **更新はかならず `bash update.sh`**（公開 → サーバー側が自動でメンテナンスしながら更新）。
- セーブは**前の形と互換を保つ**（消えると困る）。`tools/saves.json` などを消さない。
- **`tools/*.json`・`tools/*.conf`・トークンをコミットしない／画面に出さない**（プレイヤーの合言葉が入っている）。
- このリポジトリは公開。`images/`（元の絵）は入れない（加工済みは `assets/`、作り直しは `tools/prepare_assets.py`）。
- 新しい公開リポジトリを勝手に作らない。データ用リポジトリは**非公開のまま**。
- ユーザーのメールアドレスなどの個人情報を外に出さない。

# デスクトップ（Windows）でサーバーとゲーム作りをする手順

ゴール：
- **デスクトップ**がゲームのサーバーになる（Mac を閉じても遊べる）
- **Mac でもデスクトップでも**、Claude でゲームを作って更新できる

デスクトップには、フォルダを**2つ**作ります。

| フォルダ | 使い道 |
|---|---|
| `C:\Users\（名前）\mononokatari-server` | **サーバー専用**。自動で最新版に書きかわるので、ここではいじらない |
| `C:\Users\（名前）\MyGame` | **ゲーム作り用**。Claude Code はここで開く |

---

## 1. ソフトを入れる（デスクトップで1回だけ）
スタートボタンを右クリック →「ターミナル」（または「Windows PowerShell」）を開いて、1行ずつ貼りつけて Enter：

```
winget install --id Git.Git -e
winget install --id Python.Python.3.13 -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id GitHub.cli -e
winget install --id Cloudflare.cloudflared -e
```

ぜんぶ終わったら、**ターミナルを閉じて開き直す**。

## 2. GitHub にログイン
```
gh auth login
```
質問には「GitHub.com」→「HTTPS」→「Yes」→「Login with a web browser」をえらぶ。
画面に出た8文字のコードをブラウザに入れて、ログインする。

## 3. ゲームをダウンロード（フォルダを2つ）
```
cd ~
git clone https://github.com/xlwsp/mononokatari-hyakki-yako.git mononokatari-server
git clone https://github.com/xlwsp/mononokatari-hyakki-yako.git MyGame
gh auth setup-git
```

## 4. Mac のサーバーを止めて、セーブを預ける（Mac で）
Mac の Claude に「**サーバーをデスクトップに引っ越す準備して**」と言う。
自分でやるなら、Mac のターミナルで：
```
bash tools/move_server_out.sh
```
「✅ Mac 側の準備ができました」と出たらOK。
※ ここから手順5が終わるまで、ゲームは「接続中」になります。

## 5. デスクトップをサーバーにする（デスクトップで）
```
cd ~\mononokatari-server
powershell -ExecutionPolicy Bypass -File tools\windows\install_server.ps1
```
「✅ このパソコンがゲームのサーバーになりました！」と出たらOK。
1分くらいして、次のコマンドで「公開しました」と出ていれば完了です。
```
Get-Content tools\keep_online.log -Tail 5
```

**デスクトップの約束**
- 電源は切らない。スリープもしない（自動で設定済み）
- 再起動したら、**ログインまですれば**自動でサーバーが始まる
- 止めたいとき：`powershell -ExecutionPolicy Bypass -File tools\windows\install_server.ps1 -Remove`

## 5.5 外出先でも安心にする（おすすめ）
**自動ログイン**（停電や自動アップデートで再起動しても、勝手にサーバーが始まる）
1. `Win + R` を押して `netplwiz` と入れて Enter
2. 「ユーザーがこのコンピューターを使うには、ユーザー名とパスワードの入力が必要」の✔を外す → OK → パスワードを入れる
   （✔の項目が出ないときは：設定 → アカウント → サインイン オプション →「Windows Hello サインインのみを許可する」をオフにしてから、もう一度）

**外から家のデスクトップを操作する**（何かあっても外からなおせる）
1. デスクトップの Chrome で https://remotedesktop.google.com/access を開き、Google アカウントでログイン
2. 「リモート アクセスの設定」→ ダウンロード → インストール → 名前と6けた以上の暗証番号を決める
3. 外では、Mac やスマホで同じページ（スマホは「Chrome リモート デスクトップ」アプリ）を開けば、家の画面を動かせる

## 6. デスクトップでも Claude でゲームを作る
```
irm https://claude.ai/install.ps1 | iex
```
入ったら、ターミナルを開き直して：
```
cd ~\MyGame
claude
```
Mac と**同じアカウント**でログインする。あとは Mac と同じように話しかけてOK。

**絵（images フォルダ）**は GitHub に置いていないので、Mac の `MyGame/images` を
USB メモリか OneDrive で、デスクトップの `MyGame\images` にコピーする（絵を変えるときだけ必要）。

---

## ふだんの使い方（Mac でもデスクトップでも同じ）
1. 作業を始めるとき：Claude に「**最新にして**」（もう1台で変えた分を取りこむ）
2. ゲームを直してもらう
3. 終わったら：Claude に「**更新して**」（`bash update.sh`）
   → GitHub に公開されて、1分ほどでデスクトップのサーバーが気づき、
   **メンテナンス → 新しい版で再起動 → メンテナンス終了**まで自動でやります。

## こまったとき
- 「接続中」のまま：デスクトップがついているか、`tools\keep_online.log` を見る
- Mac をまたサーバーにしたいとき：デスクトップで `-Remove` してから、
  Mac で `echo DATA_REPO=xlwsp/nakama-data > tools/server.conf` と `bash tools/install_keep_online.sh`

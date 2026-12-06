# デスクトップ（Windows）でも、ゲームを GitHub に送ったら mononokatari.com（ゲームコレクション）が自動でそろうようにする
# 実行（PowerShell に貼りつけて Enter）：
#   irm https://raw.githubusercontent.com/xlwsp/mononokatari-hyakki-yako/main/tools/windows/portal.ps1 -OutFile $env:TEMP\mk3.ps1; powershell -ExecutionPolicy Bypass -File $env:TEMP\mk3.ps1
$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8; $OutputEncoding = [Text.Encoding]::UTF8
$Owner = 'xlwsp'
function Step($m) { Write-Host ''; Write-Host "▶ $m" -ForegroundColor Cyan }
function Info($m) { Write-Host "   $m" }
function Warn($m) { Write-Host "   $m" -ForegroundColor Yellow }
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
$Git = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $Git) { $Git = "$env:ProgramFiles\Git\cmd\git.exe" }
$Bash = "$env:ProgramFiles\Git\bin\bash.exe"
$ok = $true

# GitHub に保存するときの名前（まだ決めていなければ。メールアドレスは公開されない GitHub 用のものを使う）
if (-not (& $Git config --global user.name)) { & $Git config --global user.name $Owner }
if (-not (& $Git config --global user.email)) { & $Git config --global user.email "$Owner@users.noreply.github.com" }

Step 'ゲームコレクション（mononokatari.com）をダウンロードしています'
$P = Join-Path $HOME 'game-portal'
if (Test-Path (Join-Path $P '.git')) {
  & $Git -C $P pull -q --rebase origin main *> $null
  Info '✔ game-portal（最新にしました）'
} else {
  # 改行の形を変えない（Mac と Windows で同じ中身にするため）
  & $Git -c core.autocrlf=false clone -q "https://github.com/$Owner/mononokatari-games.git" $P
  if (Test-Path (Join-Path $P '.git')) { & $Git -C $P config core.autocrlf false; Info '✔ game-portal' } else { Warn '✖ ダウンロードできませんでした'; $ok = $false }
}

Step 'ゲームを GitHub に送ったら、mononokatari.com もそろうようにしています'
$games = @(
  @{ dir = 'MyGame2'; repo = "$Owner/mononokatari"; name = '天下統一' },
  @{ dir = 'MyGame3'; repo = "$Owner/mononokatari-yokai-tower-battle"; name = 'モノの塔（タワーバトル）' },
  @{ dir = 'MyGame'; repo = "$Owner/mononokatari-hyakki-yako"; name = '百鬼夜行' }
)
foreach ($g in $games) {
  $d = Join-Path $HOME $g.dir
  if (-not (Test-Path (Join-Path $d '.git'))) { & $Git clone -q "https://github.com/$($g.repo).git" $d }
  if (-not (Test-Path (Join-Path $d '.git'))) { Warn "✖ $($g.name)：フォルダがありません"; $ok = $false; continue }
  & $Git -C $d pull -q --rebase origin main *> $null
  if (Test-Path (Join-Path $d '.githooks')) { & $Git -C $d config core.hooksPath .githooks }
  Info "✔ $($g.name)"
}

Step 'ためしに動かしています'
if (Test-Path $Bash) {
  foreach ($g in $games) {
    $d = Join-Path $HOME $g.dir
    if (Test-Path (Join-Path $d 'tools\sync_portal.sh')) {
      $out = & $Bash -lc "cd '$($d -replace '\\','/')' && bash tools/sync_portal.sh" 2>&1 | Out-String
      Info ($out.Trim())
      if ($out -match '⚠️') { $ok = $false }
    }
  }
} else { Warn 'Git Bash が見つかりません'; $ok = $false }

Write-Host ''
if ($ok) {
  Write-Host ' ✅ できました！デスクトップから GitHub に送っても、mononokatari.com が自動でそろいます' -ForegroundColor Green
} else {
  Write-Host ' ⚠️ うまくいかないところがありました。この画面の文字を Claude に貼ってね' -ForegroundColor Yellow
}
Read-Host 'Enter で閉じます'

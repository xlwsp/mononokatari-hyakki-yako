# デスクトップ（Windows）を、ゲームのサーバー＋ゲーム作りのPCにする（ぜんぶ自動）
# 実行（PowerShell に貼りつけて Enter）：
#   irm https://raw.githubusercontent.com/xlwsp/mononokatari-hyakki-yako/main/tools/windows/setup.ps1 -OutFile $env:TEMP\mk.ps1; powershell -ExecutionPolicy Bypass -File $env:TEMP\mk.ps1
$ErrorActionPreference = 'Continue'
$Owner = 'xlwsp'
$GameRepo = "$Owner/mononokatari-hyakki-yako"
$DataRepo = "$Owner/nakama-data"
$SrvDir = Join-Path $HOME 'mononokatari-server'
$DevDir = Join-Path $HOME 'MyGame'

function Step($m) { Write-Host ''; Write-Host "▶ $m" -ForegroundColor Cyan }
function Info($m) { Write-Host "   $m" }
function Warn($m) { Write-Host "   $m" -ForegroundColor Yellow }
function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
function Find-Exe($names, $extra) {
  foreach ($n in $names) { $c = Get-Command $n -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { return $c.Source } }
  foreach ($p in $extra) { if ($p -and (Test-Path $p)) { return $p } }
  return $null
}
$PyExtra = @("$env:LOCALAPPDATA\Programs\Python\Launcher\py.exe", "$env:windir\py.exe", "$env:LOCALAPPDATA\Programs\Python\Python313\python.exe", "$env:ProgramFiles\Python313\python.exe")

Write-Host '=============================================' -ForegroundColor Green
Write-Host ' モノノカタリ デスクトップのじゅんび（自動）' -ForegroundColor Green
Write-Host ' 途中で「はい／いいえ」の画面が出たら「はい」を押してね' -ForegroundColor Green
Write-Host '=============================================' -ForegroundColor Green

# ---------- 1. ソフト ----------
Step '必要なソフトを入れています（数分かかります）'
if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
  Warn 'winget が見つかりません。Microsoft Store で「アプリ インストーラー」を更新してから、もう一度実行してね'
  Read-Host 'Enter で終わります'; exit 1
}
$apps = @(
  @{ id = 'Git.Git'; ok = { Find-Exe @('git') @("$env:ProgramFiles\Git\cmd\git.exe") } },
  @{ id = 'Python.Python.3.13'; ok = { Find-Exe @('py') $PyExtra } },
  @{ id = 'OpenJS.NodeJS.LTS'; ok = { Find-Exe @('node') @("$env:ProgramFiles\nodejs\node.exe") } },
  @{ id = 'GitHub.cli'; ok = { Find-Exe @('gh') @("$env:ProgramFiles\GitHub CLI\gh.exe") } },
  @{ id = 'Cloudflare.cloudflared'; ok = { Find-Exe @('cloudflared') @("${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe", "$env:ProgramFiles\cloudflared\cloudflared.exe") } }
)
foreach ($a in $apps) {
  if (& $a.ok) { Info "✔ $($a.id)（入っています）"; continue }
  Info "… $($a.id) を入れています"
  winget install --id $a.id -e --silent --accept-source-agreements --accept-package-agreements | Out-Null
  Refresh-Path
  if (& $a.ok) { Info "✔ $($a.id)" } else { Warn "✖ $($a.id) を入れられませんでした" }
}
Refresh-Path
$Git = Find-Exe @('git') @("$env:ProgramFiles\Git\cmd\git.exe")
$Gh = Find-Exe @('gh') @("$env:ProgramFiles\GitHub CLI\gh.exe")
if (-not ($Git -and $Gh)) { Warn 'ソフトが足りないので止めます。この画面の文字を Claude に貼ってね'; Read-Host 'Enter で終わります'; exit 1 }

# ---------- 2. GitHub にログイン ----------
Step 'GitHub にログイン'
& $Gh auth status *> $null
if ($LASTEXITCODE -ne 0) {
  Info 'これからブラウザが開きます。'
  Info '1) この画面に出る「XXXX-XXXX」の8文字をおぼえる（コピーされます）'
  Info '2) Enter を押す → ブラウザで GitHub にログインして、8文字を入れて「Authorize」'
  & $Gh auth login --hostname github.com --git-protocol https --web
  & $Gh auth status *> $null
  if ($LASTEXITCODE -ne 0) { Warn 'ログインできませんでした。もう一度このコマンドを実行してね'; Read-Host 'Enter で終わります'; exit 1 }
}
Info '✔ ログインできています'
& $Gh auth setup-git *> $null

# ---------- 3. ゲームをダウンロード ----------
Step 'ゲームをダウンロードしています'
foreach ($d in @($SrvDir, $DevDir)) {
  if (Test-Path (Join-Path $d '.git')) { Push-Location $d; & $Git pull -q --rebase origin main *> $null; Pop-Location; Info "✔ $d（最新にしました）" }
  else { & $Git clone -q "https://github.com/$GameRepo.git" $d; Info "✔ $d" }
}
# 元の絵（公開していないので、非公開の保管場所から）
if (-not (Test-Path (Join-Path $DevDir 'images'))) {
  $tmp = Join-Path $env:TEMP 'mk-data'
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
  & $Git clone -q --depth 1 "https://github.com/$DataRepo.git" $tmp
  if (Test-Path (Join-Path $tmp 'images')) { Copy-Item (Join-Path $tmp 'images') (Join-Path $DevDir 'images') -Recurse; Info '✔ 絵（images）' }
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}

# ---------- 4. サーバーにする ----------
Step 'このパソコンをゲームのサーバーにしています'
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $SrvDir 'tools\windows\install_server.ps1')
$srvOk = ($LASTEXITCODE -eq 0)

# ---------- 5. Claude Code ----------
Step 'Claude Code を入れています'
if (-not (Find-Exe @('claude') @("$HOME\.local\bin\claude.exe"))) {
  try { Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression } catch { Warn "Claude Code を入れられませんでした: $_" }
  Refresh-Path
}
# デスクトップに「ゲームを作る」ボタン（ダブルクリックで Claude が MyGame で開く）
$lnk = Join-Path ([Environment]::GetFolderPath('Desktop')) 'モノノカタリを作る.cmd'
Set-Content -Path $lnk -Encoding Default -Value @"
@echo off
cd /d "%USERPROFILE%\MyGame"
git pull -q --rebase origin main
set PATH=%USERPROFILE%\.local\bin;%PATH%
claude
"@
Info '✔ デスクトップに「モノノカタリを作る」ができました'

# ---------- 6. 公開されたか確認 ----------
if ($srvOk) {
  Step '公開されるのを待っています（1〜2分）'
  $log = Join-Path $SrvDir 'tools\keep_online.log'
  $done = $false
  for ($i = 0; $i -lt 36; $i++) {
    Start-Sleep 5
    if ((Test-Path $log) -and (Select-String -Path $log -Pattern '公開しました' -Quiet)) { $done = $true; break }
  }
  if ($done) { Info '✔ 公開されました！' } else { Warn 'まだ公開されていません。少し待ってからゲームを開いてみてね' }
}

Write-Host ''
Write-Host '=============================================' -ForegroundColor Green
if ($srvOk) {
  Write-Host ' ✅ ぜんぶ終わりました！' -ForegroundColor Green
  Write-Host '  ・このパソコンがゲームのサーバーです（電源は切らないでね）'
  Write-Host '  ・ゲームを作るとき：デスクトップの「モノノカタリを作る」をダブルクリック'
  Write-Host '    （はじめての時だけ、Claude のログインがあります）'
} else {
  Write-Host ' ⚠️ サーバーの設定でとまりました。この画面の文字を Claude に貼ってね' -ForegroundColor Yellow
}
Write-Host '=============================================' -ForegroundColor Green
Read-Host 'Enter で閉じます'

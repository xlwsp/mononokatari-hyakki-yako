# デスクトップに、ほかのゲーム（天下統一・タワーバトル）も入れて、Claude でいじれるようにする
# 実行（PowerShell に貼りつけて Enter）：
#   irm https://raw.githubusercontent.com/xlwsp/mononokatari-hyakki-yako/main/tools/windows/games.ps1 -OutFile $env:TEMP\mk2.ps1; powershell -ExecutionPolicy Bypass -File $env:TEMP\mk2.ps1
$ErrorActionPreference = 'Continue'
$Owner = 'xlwsp'
$DataRepo = "$Owner/nakama-data"
function Step($m) { Write-Host ''; Write-Host "▶ $m" -ForegroundColor Cyan }
function Info($m) { Write-Host "   $m" }
function Warn($m) { Write-Host "   $m" -ForegroundColor Yellow }
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
$Git = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $Git) { $Git = "$env:ProgramFiles\Git\cmd\git.exe" }

# フォルダ名, GitHub のリポジトリ, デスクトップのボタンの名前（ボタンの中身は英数字だけにする）
$games = @(
  @{ dir = 'MyGame2'; repo = "$Owner/mononokatari"; btn = '天下統一を作る' },
  @{ dir = 'MyGame3'; repo = "$Owner/mononokatari-yokai-tower-battle"; btn = 'タワーバトルを作る' }
)

Step 'ゲームをダウンロードしています'
foreach ($g in $games) {
  $d = Join-Path $HOME $g.dir
  if (Test-Path (Join-Path $d '.git')) { Push-Location $d; & $Git pull -q --rebase origin main *> $null; Pop-Location; Info "✔ $($g.dir)（最新にしました）" }
  else { & $Git clone -q "https://github.com/$($g.repo).git" $d; if (Test-Path $d) { Info "✔ $($g.dir)" } else { Warn "✖ $($g.dir) をダウンロードできませんでした" } }
}

# GitHub に置いていない絵（非公開の保管場所から）
Step '絵をコピーしています'
$tmp = Join-Path $env:TEMP 'mk-data'
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
& $Git clone -q --depth 1 "https://github.com/$DataRepo.git" $tmp
$src = Join-Path $tmp 'other-games\MyGame3\images'
$dst = Join-Path $HOME 'MyGame3\images'
if ((Test-Path $src) -and -not (Test-Path $dst)) { Copy-Item $src $dst -Recurse; Info '✔ MyGame3 の絵' } else { Info '✔ MyGame3 の絵（入っています）' }
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue

# デスクトップのボタン（ダブルクリックで、最新にしてから Claude が開く）
Step 'デスクトップにボタンを作っています'
$desk = [Environment]::GetFolderPath('Desktop')
foreach ($g in $games) {
  Set-Content -Path (Join-Path $desk "$($g.btn).cmd") -Encoding Default -Value @"
@echo off
cd /d "%USERPROFILE%\$($g.dir)"
git pull -q --rebase
set PATH=%USERPROFILE%\.local\bin;%PATH%
claude
"@
  Info "✔ $($g.btn)"
}

# どのゲームでも Claude が守る約束（日本語でやさしく・2台で同じゲームをいじる）
$cm = Join-Path $HOME '.claude\CLAUDE.md'
if (-not (Test-Path $cm)) {
  New-Item -ItemType Directory -Force -Path (Split-Path $cm) | Out-Null
  [IO.File]::WriteAllText($cm, @"
# いつもの約束
- 返事はいつも日本語で、やさしく。英語の専門用語は使わないか、かならず言いかえる。
- このユーザーは Mac とこの Windows のデスクトップの2台で、同じゲームをいじる（GitHub で共有）。
  - 作業を始める前に、そのゲームのフォルダで git pull --rebase をして、もう1台で変えた分を取りこむ。
  - 区切りがついたら、コミットして GitHub に push しておく（もう1台で続きができるように）。
  - そのフォルダに CLAUDE.md や更新用のスクリプトがあれば、そちらの決まりを優先する。
"@, (New-Object Text.UTF8Encoding($false)))
  Info '✔ Claude への約束メモ'
}

Write-Host ''
Write-Host ' ✅ 終わりました！デスクトップの「天下統一を作る」「タワーバトルを作る」をダブルクリックしてね' -ForegroundColor Green
Read-Host 'Enter で閉じます'

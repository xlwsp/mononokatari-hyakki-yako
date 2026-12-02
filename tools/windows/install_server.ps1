# デスクトップ（Windows）をゲームのサーバーにする。1回だけ実行すればOK
#   登録:  powershell -ExecutionPolicy Bypass -File tools\windows\install_server.ps1
#   解除:  powershell -ExecutionPolicy Bypass -File tools\windows\install_server.ps1 -Remove
# このフォルダは「サーバー専用」。ゲーム作りは別のフォルダでやる（ここは自動で最新版に書きかわるため）
param([switch]$Remove)
$ErrorActionPreference = 'Continue'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $Root
$Task = 'MononokatariServer'
$Port = 8765
$Startup = Join-Path ([Environment]::GetFolderPath('Startup')) 'MononokatariServer.cmd'
$Watch = Join-Path $Root 'tools\windows\keep_online.ps1'

function Find-Exe($names, $extra) {
  foreach ($n in $names) { $c = Get-Command $n -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { return $c.Source } }
  foreach ($p in $extra) { if ($p -and (Test-Path $p)) { return $p } }
  return $null
}
$Gh = Find-Exe @('gh') @("$env:ProgramFiles\GitHub CLI\gh.exe")
$Py = Find-Exe @('py', 'python') @("$env:LOCALAPPDATA\Programs\Python\Launcher\py.exe", "$env:windir\py.exe", "$env:LOCALAPPDATA\Programs\Python\Python313\python.exe", "$env:ProgramFiles\Python313\python.exe")

function Stop-All {
  Unregister-ScheduledTask -TaskName $Task -Confirm:$false -ErrorAction SilentlyContinue
  Remove-Item $Startup -ErrorAction SilentlyContinue
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -like '*keep_online.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  $c = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($c) {
    New-Item -Path (Join-Path $Root 'tools\stop') -ItemType File -Force | Out-Null   # セーブを書き出してから止まる
    for ($i = 0; $i -lt 30; $i++) { Start-Sleep -Milliseconds 500; if (-not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) { break } }
    $c = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($c) { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue }
  }
  Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
}

if ($Remove) {
  Stop-All
  if ($Py) { & $Py tools\set_server_url.py '' | Out-Null }   # 「止まっている」と書く
  Remove-Item (Join-Path $Root 'tools\tunnel_url') -ErrorAction SilentlyContinue
  Write-Host 'サーバーを止めて、自動起動を外しました（セーブはデータ用リポジトリに預けてあります）'
  exit 0
}

# ---------- 必要なソフトがそろっているか ----------
$need = @()
if (-not (Find-Exe @('git') @("$env:ProgramFiles\Git\cmd\git.exe"))) { $need += 'winget install --id Git.Git -e' }
if (-not $Py) { $need += 'winget install --id Python.Python.3.13 -e' }
if (-not (Find-Exe @('node') @("$env:ProgramFiles\nodejs\node.exe"))) { $need += 'winget install --id OpenJS.NodeJS.LTS -e' }
if (-not $Gh) { $need += 'winget install --id GitHub.cli -e' }
if (-not (Find-Exe @('cloudflared') @("${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe", "$env:ProgramFiles\cloudflared\cloudflared.exe"))) { $need += 'winget install --id Cloudflare.cloudflared -e' }
if ($need.Count) {
  Write-Host '足りないソフトがあります。下のコマンドを1行ずつ実行して、PowerShell を開き直してから、もう一度これを実行してね：' -ForegroundColor Yellow
  $need | ForEach-Object { Write-Host "  $_" }
  exit 1
}
& $Gh auth status *> $null
if ($LASTEXITCODE -ne 0) { Write-Host '先に GitHub にログインしてね：  gh auth login' -ForegroundColor Yellow; exit 1 }

# ---------- 設定ファイル（秘密は書かない。GitHub にも上げない） ----------
$owner = (& $Gh api user --jq .login | Out-String).Trim()
Set-Content -Path (Join-Path $Root 'tools\github.conf') -Value "REPO=$owner/mononokatari-hyakki-yako" -Encoding ASCII
if (-not (Test-Path (Join-Path $Root 'tools\server.conf'))) {
  Set-Content -Path (Join-Path $Root 'tools\server.conf') -Value "DATA_REPO=$owner/nakama-data" -Encoding ASCII
}

# ---------- ほかのPC（Mac）のサーバーがまだ動いていないか ----------
# 動いたままこちらを始めると、セーブが二重になってしまう
try {
  $info = (& $Gh api "repos/$owner/mononokatari-hyakki-yako/contents/server.json?ref=server" --jq .content | Out-String).Trim()
  $info = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($info -replace '\s', ''))) | ConvertFrom-Json
  if ($info.ws -and -not (Get-Process cloudflared -ErrorAction SilentlyContinue)) {
    $u = $info.ws -replace '^wss://', 'https://' -replace '/ws$', '/'
    $alive = $false
    try { $alive = (Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 10).StatusCode -eq 200 } catch {}
    if ($alive) {
      Write-Host 'ほかのPC（Mac）のサーバーがまだ動いています。' -ForegroundColor Yellow
      Write-Host '先に Mac で  bash tools/move_server_out.sh  を実行して、セーブを預けてから、もう一度これを実行してね。'
      exit 1
    }
  }
} catch {}

# ---------- 電源：つないでいる間はスリープ・休止しない ----------
powercfg /change standby-timeout-ac 0 | Out-Null
powercfg /change hibernate-timeout-ac 0 | Out-Null

# ---------- ログインしたら自動で見張りを始める ----------
Stop-All
$arg = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$Watch`""
$ok = $false
try {
  $act = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $arg -WorkingDirectory $Root
  # ログインしたとき ＋ 5分ごと（見張りが何かで止まっても起こし直す。動いている間は何もしない）
  $trg = @(
    (New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"),
    (New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5))
  )
  $set = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) `
    -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
  Register-ScheduledTask -TaskName $Task -Action $act -Trigger $trg -Settings $set -Force -ErrorAction Stop | Out-Null
  Start-ScheduledTask -TaskName $Task
  $ok = $true
} catch {
  # タスクを登録できない設定のPCでは、スタートアップに置く
  Set-Content -Path $Startup -Value "@start `"`" /min powershell.exe $arg" -Encoding ASCII
  Start-Process powershell.exe -ArgumentList $arg -WindowStyle Hidden
  $ok = $true
}

Write-Host ''
Write-Host '✅ このパソコンがゲームのサーバーになりました！' -ForegroundColor Green
Write-Host '   ・パソコンにログインしている間、サーバーと公開URLを自動で保ちます'
Write-Host '   ・GitHub に新しい版が来たら、メンテナンスして自動で更新します'
Write-Host '   ・記録： tools\keep_online.log（1分ほどで「公開しました」と出ればOK）'
Write-Host '   ・止めるとき： powershell -ExecutionPolicy Bypass -File tools\windows\install_server.ps1 -Remove'
exit 0

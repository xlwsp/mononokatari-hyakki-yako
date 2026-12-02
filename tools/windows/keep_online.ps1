# モノノカタリ サーバーの見張り（Windows のデスクトップ用）
#   - サーバー（server.py）が止まっていたら起動
#   - 公開URL（Cloudflare）が切れていたら作り直して、GitHub の server.json を書きかえる
#   - GitHub に新しい版が来たら：メンテナンス開始 → ページの反映を待つ → 新しい版で起動し直す → メンテナンス終了
#   - このスクリプトが動いている間は、パソコンがスリープしないようにする
# 登録・解除は tools\windows\install_server.ps1。記録は tools\keep_online.log
$ErrorActionPreference = 'Continue'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $Root
$Port = 8765
$LogF = Join-Path $Root 'tools\keep_online.log'
$MaintF = Join-Path $Root 'tools\maintenance'
$StopF = Join-Path $Root 'tools\stop'

function Say($m) {
  $line = '{0} {1}' -f (Get-Date -Format 'MM/dd HH:mm:ss'), $m
  try { Add-Content -Path $LogF -Value $line -Encoding UTF8 } catch {}
}

# 2つ同時に動かない
$mtx = New-Object System.Threading.Mutex($false, 'Local\MononokatariKeepOnline')
if (-not $mtx.WaitOne(0)) { exit 0 }

# スリープさせない（このスクリプトが動いている間だけ）
Add-Type -Namespace MKO -Name Power -MemberDefinition @'
[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);
[DllImport("kernel32.dll")] public static extern bool SetConsoleCtrlHandler(System.IntPtr h, bool add);
'@
[MKO.Power]::SetThreadExecutionState([uint32]2147483649) | Out-Null   # ES_CONTINUOUS | ES_SYSTEM_REQUIRED
# Ctrl+C の合図が（ほかのプログラムから）飛んできても止まらない
[MKO.Power]::SetConsoleCtrlHandler([IntPtr]::Zero, $true) | Out-Null

function Find-Exe($names, $extra) {
  foreach ($n in $names) { $c = Get-Command $n -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { return $c.Source } }
  foreach ($p in $extra) { if ($p -and (Test-Path $p)) { return $p } }
  return $null
}
$Py = Find-Exe @('py') @("$env:LOCALAPPDATA\Programs\Python\Launcher\py.exe", "$env:windir\py.exe"); $PyArgs = @('-3')
if (-not $Py) { $Py = Find-Exe @('python') @("$env:LOCALAPPDATA\Programs\Python\Python313\python.exe", "$env:ProgramFiles\Python313\python.exe"); $PyArgs = @() }
# server.py が Node.js を見つけられるように
$Node = Find-Exe @('node') @("$env:ProgramFiles\nodejs\node.exe")
if ($Node) { $env:Path = (Split-Path $Node) + ';' + $env:Path }
$Gh = Find-Exe @('gh') @("$env:ProgramFiles\GitHub CLI\gh.exe")
$Cf = Find-Exe @('cloudflared') @("${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe", "$env:ProgramFiles\cloudflared\cloudflared.exe", (Join-Path $Root 'tools\bin\cloudflared.exe'))
$Git = Find-Exe @('git') @("$env:ProgramFiles\Git\cmd\git.exe")
if (-not ($Py -and $Gh -and $Cf -and $Git)) { Say "必要なソフトが足りません（python=$Py gh=$Gh cloudflared=$Cf git=$Git）"; exit 1 }

function Conf($file, $key) {
  $p = Join-Path $Root "tools\$file"
  if (-not (Test-Path $p)) { return '' }
  foreach ($l in Get-Content $p -Encoding UTF8) { if ($l -match "^$key=(.*)$") { return $Matches[1].Trim().Trim('"') } }
  return ''
}
$Repo = Conf 'github.conf' 'REPO'
$DataRepo = Conf 'server.conf' 'DATA_REPO'

function Run-Py($argList) { & $Py @PyArgs @argList 2>&1 | Out-Null }

# ---------- サーバー ----------
function Server-Pid {
  $c = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($c) { return $c.OwningProcess } else { return $null }
}
function Start-Server {
  if (Server-Pid) { return }
  $env:PYTHONUTF8 = '1'
  $env:PYTHONIOENCODING = 'utf-8'
  # セーブ等は非公開のデータ用リポジトリにも預ける（起動時に読み込み、数分おきに書き戻す）
  if ($DataRepo) { $env:DATA_REPO = $DataRepo; $env:DATA_TOKEN = (& $Gh auth token 2>$null | Out-String).Trim() }
  Start-Process -FilePath $Py -ArgumentList ($PyArgs + @('server.py', "$Port")) -WorkingDirectory $Root -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $Root 'tools\server.log') -RedirectStandardError (Join-Path $Root 'tools\server.err.log') | Out-Null
  for ($i = 0; $i -lt 40; $i++) { Start-Sleep -Milliseconds 500; if (Server-Pid) { break } }
  if (Server-Pid) { Say 'サーバーを起動しました' } else { Say 'サーバーが起動しません（tools\server.err.log を見てね）' }
}
# セーブを書き出してから止める（tools\stop を置く）。止まらなければ強制終了
function Stop-Server {
  $sp = Server-Pid
  if (-not $sp) { return }
  New-Item -Path $StopF -ItemType File -Force | Out-Null
  for ($i = 0; $i -lt 30; $i++) { Start-Sleep -Milliseconds 500; if (-not (Server-Pid)) { break } }
  $sp = Server-Pid
  if ($sp) { Stop-Process -Id $sp -Force -ErrorAction SilentlyContinue; Start-Sleep 1 }
  Remove-Item $StopF -ErrorAction SilentlyContinue
}

# ---------- 公開URL ----------
$script:Url = $null
function Url-Ok($u) {
  if (-not $u) { return $false }
  try { return (Invoke-WebRequest -Uri "$u/" -UseBasicParsing -TimeoutSec 10).StatusCode -eq 200 } catch { return $false }
}
function Tunnel-Ok { return [bool](Get-Process cloudflared -ErrorAction SilentlyContinue) -and (Url-Ok $script:Url) }
function Start-Tunnel {
  Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep 1
  $tl = Join-Path $Root 'tools\tunnel.log'
  Remove-Item $tl, "$tl.out" -ErrorAction SilentlyContinue
  $tp = Start-Process -FilePath $Cf -ArgumentList @('tunnel', '--no-autoupdate', '--url', "http://127.0.0.1:$Port") -WindowStyle Hidden `
    -RedirectStandardError $tl -RedirectStandardOutput "$tl.out" -PassThru
  $script:Url = $null
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep 1
    try {
      $fs = [System.IO.File]::Open($tl, 'Open', 'Read', 'ReadWrite')
      try { $txt = (New-Object System.IO.StreamReader($fs)).ReadToEnd() } finally { $fs.Dispose() }
      $m = [regex]::Matches($txt, 'https://[a-z0-9-]+\.trycloudflare\.com') | ForEach-Object { $_.Value } | Where-Object { $_ -notmatch '//api\.' } | Select-Object -First 1
      if ($m) { $script:Url = $m; break }
    } catch {}
    if ($tp.HasExited) { break }
  }
  if (-not $script:Url) {
    Say '公開URLを作れませんでした（ネットにつながっていないか、作り直しすぎで少し待つ必要があるかも）'
    Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    return $false
  }
  for ($i = 0; $i -lt 20; $i++) { if (Url-Ok $script:Url) { break }; Start-Sleep 2 }
  Run-Py @('tools\set_server_url.py', ('wss://' + $script:Url.Substring(8) + '/ws'))
  Set-Content -Path (Join-Path $Root 'tools\tunnel_url') -Value $script:Url -Encoding ASCII
  Say "公開しました: $($script:Url)"
  return $true
}

# ---------- 新しい版が来たら自動で更新 ----------
function Check-Update {
  & $Git fetch -q origin main 2>&1 | Out-Null
  $h = (& $Git rev-parse HEAD 2>$null | Out-String).Trim()
  $o = (& $Git rev-parse origin/main 2>$null | Out-String).Trim()
  if (-not $o -or $h -eq $o) { return }
  $changed = & $Git diff --name-only $h $o 2>$null
  $onlyDocs = -not ($changed | Where-Object { $_ -notmatch '\.md$' })
  if ($onlyDocs) { & $Git reset -q --hard $o 2>&1 | Out-Null; Say "説明書きだけ更新: $($o.Substring(0,7))"; return }
  Say "新しい版を見つけました（$($o.Substring(0,7))）。メンテナンスして更新します"
  New-Item -Path $MaintF -ItemType File -Force | Out-Null
  # 遊んでいる人のページ（GitHub Pages）に新しい版が反映されるまで待つ（最大4分）
  if ($Repo) {
    for ($i = 0; $i -lt 48; $i++) {
      $st = (& $Gh api "repos/$Repo/pages/builds/latest" --jq .status 2>$null | Out-String).Trim()
      $cm = (& $Gh api "repos/$Repo/pages/builds/latest" --jq .commit 2>$null | Out-String).Trim()
      if ($st -eq 'built' -and $cm -eq $o) { break }
      Start-Sleep 5
    }
  }
  Stop-Server
  & $Git reset -q --hard $o 2>&1 | Out-Null
  Start-Server
  Start-Sleep 3
  Remove-Item $MaintF -ErrorAction SilentlyContinue
  Say '更新が終わりました（メンテナンス終了）'
}

# ---------- はじめ ----------
Remove-Item $MaintF -ErrorAction SilentlyContinue
$prev = Join-Path $Root 'tools\tunnel_url'
if ((Test-Path $prev) -and (Get-Process cloudflared -ErrorAction SilentlyContinue)) {
  $u = (Get-Content $prev -ErrorAction SilentlyContinue | Out-String).Trim()
  if (Url-Ok $u) { $script:Url = $u }
}
Say ('見張りを始めました' + $(if ($script:Url) { "（今の公開URLを引きつぎ: $($script:Url)）" } else { '' }))

$fail = 0; $wait = 0; $back = 60; $tick = 0
# 止まったときは記録に残す（原因を調べられるように）。止まっても Windows の予約が5分以内に起こし直す
try {
while ($true) {
  try {
    Start-Server
    Check-Update   # 30秒ごとに、新しい版が来ていないか見る
    if (Tunnel-Ok) { $fail = 0 } else { $fail++ }
    # 2回つづけてダメなら作り直す。失敗したら少しずつ間をあける（作り直しすぎると断られるため）
    if ((-not $script:Url) -or $fail -ge 2) {
      if ($wait -le 0) {
        if (Start-Tunnel) { $fail = 0; $back = 60 } else { $wait = $back; $back = [Math]::Min(900, $back * 2) }
      }
    }
    $wait -= 30
  } catch { Say "エラー: $_" }
  $tick++
  Start-Sleep 30
}
} finally { Say '見張りが止まりました（5分以内に自動でまた始まります）' }

# Redesign v4, the unattended loop (owner direction 19): a fresh orchestrator session for every step,
# each with an empty context. This script does the waiting, the dev-server check and lint, tsc and unit,
# so no model session spends tokens on them. One loop at a time.
# Start, detached:  Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-File','docs/redesign-v4/loop/run-loop.ps1'
# Stop:             create docs/redesign-v4/captures/loop/STOP (any text); the loop ends before its next session.
# Read:             docs/redesign-v4/captures/loop/loop.log and STOP (why it ended).
param([int]$Max = 40, [double]$BudgetUsd = 20, [int]$MaxWaitHours = 6)

$root = 'C:\Users\alexx\Documents\portfolio3.0'
Set-Location -LiteralPath $root
$dir = Join-Path $root 'docs\redesign-v4\captures\loop'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$stop = Join-Path $dir 'STOP'
$lock = Join-Path $dir 'LOCK'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }  # an agent's report is UTF-8; the default code page garbles it
function Log($m) { Add-Content -LiteralPath (Join-Path $dir 'loop.log') -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $m) }
function Halt($why) { Set-Content -LiteralPath $stop -Value $why; Log "STOP: $why" }

# runs still alive: this loop's own, and those an earlier session started with captures/run-d/launch.ps1
function Live {
  $n = 0
  foreach ($r in Get-ChildItem $dir -Filter *.running) {
    $d = Join-Path $dir ($r.BaseName + '.done.txt')
    $procId = Get-Content $r.FullName | Select-Object -Skip 1 -First 1
    if (Test-Path $d) { Remove-Item $r.FullName; continue }
    $dead = if ($procId) { -not (Get-Process -Id $procId -ErrorAction SilentlyContinue) } else { $r.LastWriteTime -lt (Get-Date).AddMinutes(-2) }
    if ($dead) { Set-Content -LiteralPath $d -Value ('DIED without a report ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')); Remove-Item $r.FullName; Log "$($r.BaseName) died"; continue }
    $n++
  }
  foreach ($p in Get-ChildItem (Join-Path $root 'docs\redesign-v4\captures\run-d') -Filter *.pid.txt -ErrorAction SilentlyContinue) {
    $name = $p.Name -replace '\.pid\.txt$', ''
    if (-not (Test-Path (Join-Path $p.DirectoryName "$name.done.txt")) -and (Get-Process -Id (Get-Content $p.FullName).Trim() -ErrorAction SilentlyContinue)) { $n++ }
  }
  $n
}

function Checks {
  $lines = @("CHECKS " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + " at " + (git rev-parse --short HEAD) + ", " + @(git status --porcelain).Count + " changed paths in the tree")
  foreach ($c in @(@('LINT', 'npm run lint'), @('TSC', 'npx tsc --noEmit'), @('UNIT', 'npm run test:unit'))) {
    $o = cmd.exe /c "$($c[1]) 2>&1"
    $lines += "== $($c[0]) exit $LASTEXITCODE"
    $lines += @($o | Select-Object -Last 25)
  }
  Set-Content -LiteralPath (Join-Path $dir 'checks.txt') -Value $lines
}

if (Test-Path $lock) { $old = Get-Content $lock; if (Get-Process -Id $old -ErrorAction SilentlyContinue) { throw "a loop is already running (pid $old)" } }
Set-Content -LiteralPath $lock -Value $PID
# starting is a deliberate act: an earlier STOP is kept as history, not obeyed
if (Test-Path $stop) { Move-Item -LiteralPath $stop -Destination (Join-Path $dir ('STOP.' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.txt')) }
Log "loop started: at most $Max sessions, $BudgetUsd USD each"

# the orchestrator session's grants: documents and Git only; it cannot write product code
$allowed = @('Read', 'Grep', 'Glob',
  'Edit(docs/redesign-v4/**)', 'Write(docs/redesign-v4/**)', 'Edit(CLAUDE.md)', 'Edit(DESIGN.md)',
  'Bash(powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 *)',
  'Bash(git status*)', 'Bash(git --no-pager status*)', 'Bash(git diff *)', 'Bash(git --no-pager diff *)', 'Bash(git log *)', 'Bash(git --no-pager log *)', 'Bash(git --no-pager show *)', 'Bash(git rev-parse *)',
  'Bash(git add *)', 'Bash(git commit *)', 'Bash(git restore *)', 'Bash(git apply *)',
  'Bash(ls *)', 'Bash(cat *)', 'Bash(grep *)', 'Bash(tail *)', 'Bash(head *)', 'Bash(wc *)', 'Bash(tasklist*)', 'Bash(curl *)')
$denied = @('Bash(git push*)', 'Bash(git add -A*)', 'Bash(git add .*)', 'Bash(git add *agent-handoff*)', 'Bash(git add *portfolio-approvals*)', 'Bash(git commit -a*)', 'Bash(git commit *--amend*)',
  'Edit(docs/redesign-v4/rubric.md)', 'Write(docs/redesign-v4/rubric.md)', 'Edit(docs/redesign-v4/loop/**)', 'Write(docs/redesign-v4/loop/**)',
  'Edit(docs/redesign-v4/owner-direction-*)', 'Write(docs/redesign-v4/owner-direction-*)')

try {
  for ($i = 1; $i -le $Max; $i++) {
    $since = Get-Date
    while (-not (Test-Path $stop) -and (Live) -gt 0) {
      # shortcut: a reused process id can hold this wait; the hour limit ends it, he reads STOP
      if ((Get-Date) -gt $since.AddHours($MaxWaitHours)) { Halt "a run has been alive for $MaxWaitHours hours" } else { Start-Sleep -Seconds 20 }
    }
    if (Test-Path $stop) { break }
    try { $up = (Invoke-WebRequest 'http://localhost:3000/' -UseBasicParsing -TimeoutSec 60).StatusCode -eq 200 } catch { $up = $false }
    if (-not $up) { Halt 'the dev server does not answer on http://localhost:3000 (the owner starts it; never an agent)'; break }
    Checks
    $head = git rev-parse HEAD
    $session = [guid]::NewGuid().ToString()
    $tag = 'orch-{0:d3}' -f $i
    $out = Join-Path $dir "$tag.out.json"
    Log "$tag session $session starts at $($head.Substring(0, 7))"
    $prompt = "You are session $i of the unattended Redesign v4 loop (owner direction 19). Read docs/redesign-v4/WORKFLOW.md and do exactly one step as it says, then end."
    & claude -p $prompt --agent portfolio-orchestrator-loop --session-id $session --output-format json --max-budget-usd $BudgetUsd --allowedTools $allowed --disallowedTools $denied 1> $out 2> (Join-Path $dir "$tag.err.txt")
    $code = $LASTEXITCODE
    $j = $null
    try { $j = Get-Content -Raw -Encoding UTF8 -LiteralPath $out | ConvertFrom-Json; $j.result | Set-Content -Encoding UTF8 -LiteralPath (Join-Path $dir "$tag.report.md") } catch { }
    Log "$tag exit $code, head now $((git rev-parse --short HEAD))"
    if ($code -ne 0 -or ($j -and $j.is_error)) { Halt "$tag failed (exit $code): read $tag.out.json and $tag.err.txt"; break }
    if (Test-Path $stop) { break }
    if ((git rev-parse HEAD) -eq $head -and (Live) -eq 0) { Halt "$tag committed nothing and launched nothing: read $tag.report.md"; break }
  }
  if ($i -gt $Max) { Halt "the limit of $Max sessions is reached; start the loop again to go on" }
}
finally { Remove-Item -LiteralPath $lock -ErrorAction SilentlyContinue; Log 'loop ended' }

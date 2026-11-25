# Redesign v4 loop (owner direction 19): start ONE run, detached, and return at once.
# run-loop.ps1 waits for it, so no model session spends tokens waiting.
# From the repository root, never after a cd:
#   powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 -Lane <design|scene|stage|review> -Name <id> -Brief docs/redesign-v4/briefs/<file>.md [-Writes docs/redesign-v4/<file>.md]
#   powershell -NoProfile -File docs/redesign-v4/loop/launch-agent.ps1 -Lane job -Name <id> -Job <gate|build|round> [-Round round-14]
# Results, in docs/redesign-v4/captures/loop/ (local, not tracked):
#   <id>.done.txt   EXIT n and the time        <id>.report.md  the agent's last message
#   <id>.model.txt  models from its session log, then OK or MISMATCH    <id>.out.txt  a job's output
# No permission bypass flag: a tool call outside a lane's list is denied and the agent reports it.
param(
  [Parameter(Mandatory = $true)][ValidateSet('design', 'scene', 'stage', 'review', 'job')][string]$Lane,
  [Parameter(Mandatory = $true)][ValidatePattern('^[a-z0-9][a-z0-9-]*$')][string]$Name,
  [ValidatePattern('^docs/redesign-v4/briefs/[A-Za-z0-9._-]+\.md$')][string]$Brief,
  [ValidatePattern('^docs/redesign-v4/[A-Za-z0-9._/-]+\.md$')][string]$Writes,
  [ValidateSet('gate', 'build', 'round')][string]$Job,
  [ValidatePattern('^[a-z0-9][a-z0-9-]*$')][string]$Round,
  [switch]$Worker
)

$root = 'C:\Users\alexx\Documents\portfolio3.0'
Set-Location -LiteralPath $root
$dir = Join-Path $root 'docs\redesign-v4\captures\loop'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$running = Join-Path $dir "$Name.running"
$done = Join-Path $dir "$Name.done.txt"

if (-not $Worker) {
  $ErrorActionPreference = 'Stop'
  if ((Test-Path $running) -or (Test-Path $done)) { throw "the name '$Name' is used: every run takes a new name" }
  if ($Lane -eq 'job') {
    if (-not $Job) { throw '-Job is required with -Lane job' }
    if ($Job -eq 'round' -and -not $Round) { throw '-Round is required with -Job round' }
  }
  elseif (-not $Brief -or -not (Test-Path -LiteralPath $Brief)) { throw "no brief at '$Brief'" }
  # the design lead writes one document and nothing else; never the rubric, his words, this loop or the evidence
  if ($Lane -eq 'design' -and (-not $Writes -or $Writes -match '\.\.|rubric\.md$|owner-direction|/loop/|/captures/')) { throw '-Writes must name the one document the design lead writes' }
  # one writer per lane; a job (gate, build, round) runs with no engineer and no other job beside it
  $busy = @(Get-ChildItem $dir -Filter *.running | ForEach-Object { Get-Content $_.FullName -TotalCount 1 })
  if ($Lane -eq 'job' -and ($busy | Where-Object { $_ -in 'scene', 'stage', 'job' })) { throw 'a job runs alone: an engineer or another job is running' }
  if ($Lane -in 'scene', 'stage' -and ($busy | Where-Object { $_ -in $Lane, 'job' })) { throw "lane '$Lane' has a writer already, or a job is running" }
  Set-Content -LiteralPath $running -Value $Lane
  $pass = @('-NoProfile', '-File', $PSCommandPath, '-Worker', '-Lane', $Lane, '-Name', $Name)
  foreach ($k in 'Brief', 'Writes', 'Job', 'Round') { $v = Get-Variable $k -ValueOnly; if ($v) { $pass += "-$k", $v } }
  $p = Start-Process powershell -ArgumentList $pass -WindowStyle Hidden -PassThru
  Add-Content -LiteralPath $running -Value $p.Id
  "launched $Name ($Lane) pid $($p.Id)"
  exit 0
}

# ---- the worker: one run, then its evidence ----
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }  # an agent's report is UTF-8; the default code page garbles it
$code = 1
try {
  if ($Lane -eq 'job') {
    $out = Join-Path $dir "$Name.out.txt"
    switch ($Job) {
      'gate' { cmd.exe /c "node docs/redesign-v4/capture-v4.cjs gate --only=GATE > `"$out`" 2>&1" }
      'build' { $env:NEXT_PUBLIC_SITE_URL = 'https://www.alexxiong.me'; cmd.exe /c "npm run build > `"$out`" 2>&1" }
      'round' { cmd.exe /c "node docs/redesign-v4/capture-v4.cjs $Round --allow-absent > `"$out`" 2>&1" }
    }
    $code = $LASTEXITCODE
  }
  else {
    $read = @('Read', 'Grep', 'Glob')
    # the same lists as captures/run-d/launch.ps1 (Run D), which ran both engineers
    $bash = @(
      'Bash(npm run lint*)', 'Bash(npm run test:unit*)', 'Bash(npx tsc *)', 'Bash(npx eslint *)',
      'Bash(node *)', 'Bash(cmd.exe *)', 'Bash(curl *)',
      'Bash(git apply *)', 'Bash(git status*)', 'Bash(git diff *)', 'Bash(git --no-pager diff *)', 'Bash(git --no-pager status*)', 'Bash(git --no-pager log *)',
      'Bash(mkdir *)', 'Bash(rmdir *)', 'Bash(sleep *)', 'Bash(cp *)',
      'Bash(ls *)', 'Bash(cat *)', 'Bash(grep *)', 'Bash(tail *)', 'Bash(head *)', 'Bash(wc *)', 'Bash(sort *)', 'Bash(uniq *)', 'Bash(tasklist*)', 'Bash(echo *)'
    )
    switch ($Lane) {
      'design' { $agent = 'portfolio-design'; $expect = 'claude-fable-5-2'; $allowed = $read + @("Edit($Writes)", "Write($Writes)") }
      'review' { $agent = 'portfolio-reviewer'; $expect = 'claude-gpt-6.1-sol'; $allowed = $read }
      'scene' { $agent = 'portfolio-engineer'; $expect = 'claude-fable-5-2'; $allowed = $read + $bash + @('Edit(components/feed/scene/**)', 'Edit(components/feed/contract.ts)', 'Edit(public/v4/**)', 'Edit(docs/redesign-v4/spikes/**)', 'Edit(docs/redesign-v4/captures/**)') }
      'stage' { $agent = 'portfolio-engineer-astra'; $expect = 'claude-gpt-6-astra'; $allowed = $read + $bash + @('Edit(components/feed/stage/**)', 'Edit(components/notes/**)', 'Edit(app/**)', 'Edit(tests/unit/**)', 'Edit(docs/redesign-v4/capture-v4.cjs)', 'Edit(docs/redesign-v4/capture-v4/**)', 'Edit(docs/redesign-v4/spikes/capture-d03c-chrome.cjs)', 'Edit(docs/redesign-v4/captures/**)') }
    }
    $session = [guid]::NewGuid().ToString()
    Set-Content -LiteralPath (Join-Path $dir "$Name.session.txt") -Value $session
    $out = Join-Path $dir "$Name.out.json"
    $prompt = "Read $Brief whole and carry it out, in its order, under its rules. It is your whole brief. Never cd: run every command from the repository root. No heredoc. End with the short report it asks for."
    & claude -p $prompt --agent $agent --session-id $session --output-format json --allowedTools $allowed --disallowedTools 'Bash(git push*)' 1> $out 2> (Join-Path $dir "$Name.err.txt")
    $code = $LASTEXITCODE
    try { (Get-Content -Raw -Encoding UTF8 -LiteralPath $out | ConvertFrom-Json).result | Set-Content -Encoding UTF8 -LiteralPath (Join-Path $dir "$Name.report.md") } catch { }
    # which model actually ran, from the session log and not from the agent's own word
    $log = Join-Path $env:USERPROFILE ".claude\projects\c--Users-alexx-Documents-portfolio3-0\$session.jsonl"
    $models = @()
    if (Test-Path -LiteralPath $log) {
      $models = @(Select-String -LiteralPath $log -Pattern '"model":"([^"]+)"' -AllMatches | ForEach-Object { $_.Matches } | ForEach-Object { $_.Groups[1].Value } | Where-Object { $_ -ne '<synthetic>' } | Group-Object | ForEach-Object { "$($_.Count) $($_.Name)" })
    }
    $ok = $models.Count -gt 0 -and -not ($models | Where-Object { ($_ -split ' ', 2)[1] -notlike "$expect*" })
    Set-Content -LiteralPath (Join-Path $dir "$Name.model.txt") -Value (@($models) + $(if ($ok) { "OK: only $expect" } else { "MISMATCH: expected only $expect" }))
  }
}
finally {
  Set-Content -LiteralPath $done -Value ("EXIT $code " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))
  Remove-Item -LiteralPath $running -ErrorAction SilentlyContinue
}

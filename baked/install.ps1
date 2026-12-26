# Installs the global instructions for Claude Code, Codex and Antigravity on this computer,
# and the time-signal plugin for Claude Code.
# Run in PowerShell:
#   irm https://raw.githubusercontent.com/prucsakos/claude-code-tools/main/baked/install.ps1 | iex
# Every file that gets replaced is first copied to ~/.claude/backup-<time>.
& {
  $ErrorActionPreference = 'Stop'
  $url = 'https://raw.githubusercontent.com/prucsakos/claude-code-tools/main'
  $claude = Join-Path $HOME '.claude'
  $codex = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME '.codex' }
  $gemini = Join-Path $HOME '.gemini'
  $backup = Join-Path $claude "backup-$(Get-Date -Format yyyyMMdd-HHmmss)"
  $new = Join-Path $backup 'new'
  New-Item -ItemType Directory -Force $new | Out-Null

  # Target is replaced when its Requires folder exists, so a tool that is not installed is skipped.
  $files = @(
    @{ Name = 'claude-CLAUDE.md'; Source = 'baked/CLAUDE.md'; Target = "$claude/CLAUDE.md"; Requires = $claude }
    @{ Name = 'claude-explain.md'; Source = 'commands/explain.md'; Target = "$claude/commands/explain.md"; Requires = $claude }
    @{ Name = 'claude-explain-simple.md'; Source = 'commands/explain-simple.md'; Target = "$claude/commands/explain-simple.md"; Requires = $claude }
    @{ Name = 'codex-AGENTS.md'; Source = 'baked/CLAUDE.md'; Target = "$codex/AGENTS.md"; Requires = $codex }
    @{ Name = 'codex-explain-SKILL.md'; Source = 'skills/explain/SKILL.md'; Target = "$codex/skills/explain/SKILL.md"; Requires = "$codex/skills/explain" }
    @{ Name = 'codex-explain-simple-SKILL.md'; Source = 'skills/explain-simple/SKILL.md'; Target = "$codex/skills/explain-simple/SKILL.md"; Requires = "$codex/skills/explain-simple" }
    @{ Name = 'antigravity-GEMINI.md'; Source = 'baked/CLAUDE.md'; Target = "$gemini/GEMINI.md"; Requires = $gemini }
    @{ Name = 'antigravity-explain-SKILL.md'; Source = 'skills/explain/SKILL.md'; Target = "$gemini/config/skills/explain/SKILL.md"; Requires = "$gemini/config/skills/explain" }
    @{ Name = 'antigravity-explain-simple-SKILL.md'; Source = 'skills/explain-simple/SKILL.md'; Target = "$gemini/config/skills/explain-simple/SKILL.md"; Requires = "$gemini/config/skills/explain-simple" }
  ) | Where-Object { Test-Path $_.Requires }

  # Download everything before the first replacement, so a network error changes nothing.
  foreach ($file in $files) {
    Invoke-WebRequest -UseBasicParsing "$url/$($file.Source)" -OutFile (Join-Path $new $file.Name)
  }

  foreach ($file in $files) {
    $source = Join-Path $new $file.Name
    $state = 'created'
    if (Test-Path $file.Target) {
      $same = (Get-FileHash $file.Target).Hash -eq (Get-FileHash $source).Hash
      $state = if ($same) { 'already current' } else { 'replaced, old copy saved' }
      if (-not $same) { Copy-Item $file.Target (Join-Path $backup $file.Name) }
    }
    if ($state -ne 'already current') {
      New-Item -ItemType Directory -Force (Split-Path $file.Target) | Out-Null
      Copy-Item $source $file.Target -Force
    }
    Write-Host "$($file.Target): $state"
  }

  # These files are read as well and could contradict the new rules.
  $others = "$codex/AGENTS.override.md", "$gemini/AGENTS.md", "$gemini/config/AGENTS.md", "$gemini/config/GEMINI.md"
  foreach ($other in $others) {
    if (Test-Path $other) { Write-Warning "$other is loaded too. Check it for older rules." }
  }

  Write-Host "Backup folder: $backup"

  # Each command also succeeds when its step was done before.
  if (Get-Command claude -ErrorAction SilentlyContinue) {
    $steps = @(
      @('marketplace', 'add', 'prucsakos/claude-code-tools'),
      @('marketplace', 'update', 'prucsakos-tools'),
      @('install', 'time-signal@prucsakos-tools')
    )
    foreach ($step in $steps) {
      claude plugin @step
      if ($LASTEXITCODE -ne 0) { throw "The files are installed, but this failed: claude plugin $step" }
    }
  } else {
    Write-Warning 'The claude command was not found, so the time-signal plugin was not installed.'
  }

  Write-Host 'Installed. Restart Claude Code, Codex and Antigravity.'
}

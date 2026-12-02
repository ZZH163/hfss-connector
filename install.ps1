param([string]$RunRoot = (Join-Path $env:LOCALAPPDATA 'HFSS-Runs/MCP'))
$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe -ErrorAction Stop).Source
$codex = (Get-Command codex -ErrorAction Stop).Source
$root = $env:ANSYSEM_ROOT241
if (!$root -or !(Test-Path -LiteralPath (Join-Path $root 'ansysedt.exe'))) {
    throw 'Install Ansys Electronics Desktop 2024 R1 and set ANSYSEM_ROOT241 to its Win64 directory.'
}
$RunRoot = [IO.Path]::GetFullPath($RunRoot)
if ($RunRoot -match '[^\x00-\x7F]') { throw 'Pass -RunRoot with an ASCII-only directory for AEDT 2024 R1.' }
& $codex mcp get hfss 2>$null | Out-Null
if ($LASTEXITCODE -eq 0) { throw 'An MCP server named hfss is already registered. Keep it or remove it explicitly before reinstalling.' }
& $codex mcp add hfss --env "HFSS_RUN_ROOT=$RunRoot" --env "HFSS_POWERSHELL=$PSHOME\pwsh.exe" --env "ANSYSEM_ROOT241=$root" -- $node (Join-Path $PSScriptRoot 'scripts/server.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Could not register hfss MCP server.' }
& $codex mcp get hfss

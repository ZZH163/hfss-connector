param([string]$ProjectRoot = (Get-Location).Path, [string]$RunRoot)
$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe -ErrorAction Stop).Source
$project = (Resolve-Path -LiteralPath $ProjectRoot).Path
if (!$RunRoot) { $RunRoot = Join-Path $project 'runs/mcp' }
$root = $env:ANSYSEM_ROOT241
if (!$root -or !(Test-Path -LiteralPath (Join-Path $root 'ansysedt.exe'))) {
    throw 'Install Ansys Electronics Desktop 2024 R1 and set ANSYSEM_ROOT241 to its Win64 directory.'
}
$RunRoot = [IO.Path]::GetFullPath($RunRoot)
if ($RunRoot -match '[^\x00-\x7F]') { throw 'Pass -RunRoot with an ASCII-only directory for AEDT 2024 R1.' }
function TomlPath([string]$value) { ConvertTo-Json ($value.Replace('\','/')) -Compress }
$dir = Join-Path $project '.codex'
$config = Join-Path $dir 'config.toml'
if ((Test-Path -LiteralPath $config) -and
    ([IO.File]::ReadAllText($config) -match '(?m)^\s*\[\s*mcp_servers\s*\.\s*["'']?hfss\b')) {
    throw 'This project already defines an hfss MCP server.'
}
$section = @(
    ''
    '[mcp_servers.hfss]'
    ('command = ' + (TomlPath $node))
    ('args = [' + (TomlPath (Join-Path $PSScriptRoot 'scripts/server.mjs')) + ']')
    ''
    '[mcp_servers.hfss.env]'
    ('ANSYSEM_ROOT241 = ' + (TomlPath $root))
    ('HFSS_POWERSHELL = ' + (TomlPath (Join-Path $PSHOME 'pwsh.exe')))
    ('HFSS_RUN_ROOT = ' + (TomlPath $RunRoot))
    ''
)
[IO.Directory]::CreateDirectory($dir) | Out-Null
[IO.File]::AppendAllText($config, ($section -join [Environment]::NewLine))
Write-Output "Added hfss to $config. Use a new Codex chat in the trusted project."

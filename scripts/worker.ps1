param([string]$Script, [string]$Output, [string]$Status)
$ErrorActionPreference = 'Stop'
try {
    & "$PSScriptRoot/run.ps1" -Script $Script -Output $Output | Out-Null
    $state = 'succeeded'
} catch {
    [Console]::Error.WriteLine($_.ToString())
    $state = 'failed'
}
$tempStatus = "$Status.tmp"
[IO.File]::WriteAllText($tempStatus, $state)
[IO.File]::Move($tempStatus, $Status)

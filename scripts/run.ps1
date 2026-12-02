param([Parameter(Mandatory)][string]$Script,[Parameter(Mandatory)][string]$Output)
$ErrorActionPreference='Stop'
$source=(Resolve-Path -LiteralPath $Script).Path
$dir=[IO.Path]::GetFullPath($Output)
if(Test-Path -LiteralPath $dir){throw "Choose a new output directory: $dir"}
[IO.Directory]::CreateDirectory($dir) | Out-Null
$destination=$dir
if($dir -match '[^\x00-\x7F]'){
    $stagingRoot=$env:HFSS_RUN_ROOT
    if(!$stagingRoot){$stagingRoot=Join-Path $env:LOCALAPPDATA 'HFSS-Runs/MCP'}
    if($stagingRoot -match '[^\x00-\x7F]'){throw 'Set HFSS_RUN_ROOT to a writable ASCII path.'}
    $dir=Join-Path $stagingRoot ([guid]::NewGuid().ToString('N'))
    [IO.Directory]::CreateDirectory($dir) | Out-Null
}
Copy-Item -LiteralPath $source -Destination (Join-Path $dir 'model.py')
$bootstrap=@"
# -*- coding: utf-8 -*-
import os, traceback, codecs
OUT = u'$($dir.Replace('\','/').Replace("'","\'"))'
try:
    import ScriptEnv
    ScriptEnv.Initialize("Ansoft.ElectronicsDesktop")
    execfile(os.path.join(OUT, 'model.py'), globals())
    open(os.path.join(OUT,'completed.ok'),'w').close()
except:
    with codecs.open(os.path.join(OUT,'error.txt'),'w','utf-8') as f:
        f.write(traceback.format_exc())
"@
$entry=Join-Path $dir 'run.py'
[IO.File]::WriteAllText($entry,$bootstrap)
$exe=Join-Path $env:ANSYSEM_ROOT241 'ansysedt.exe'
$p=Start-Process $exe -ArgumentList ('-Iconic -RunScriptAndExit "'+$entry+'"') -WindowStyle Hidden -PassThru
$p.WaitForExit()
if ($dir -ne $destination) {
    Get-ChildItem -LiteralPath $dir -Force | Copy-Item -Destination $destination -Recurse -ErrorAction Stop
}
if(Test-Path "$dir/error.txt"){throw (Get-Content "$dir/error.txt" -Raw)}
if($p.ExitCode -ne 0 -or !(Test-Path "$dir/completed.ok")){throw "AEDT failed (exit $($p.ExitCode)); see $dir"}
Write-Output $destination

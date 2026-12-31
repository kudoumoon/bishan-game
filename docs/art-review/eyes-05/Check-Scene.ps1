# Make an isolated UE 5.6 test project. No writes to the main game's Content or Config.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$EngineRoot,
    [string]$OutputRoot = (Join-Path ([IO.Path]::GetTempPath()) ('BishanArt_' + [guid]::NewGuid().ToString('N')))
)
$ErrorActionPreference = 'Stop'
$editor = Join-Path $EngineRoot 'Engine/Binaries/Win64/UnrealEditor-Cmd.exe'
$version = Get-Content -LiteralPath (Join-Path $EngineRoot 'Engine/Build/Build.version') -Raw | ConvertFrom-Json
if ($version.MajorVersion -ne 5 -or $version.MinorVersion -ne 6) {
    throw 'This standalone check was prepared for UE 5.6. Keep the game project separate.'
}
if (-not (Test-Path -LiteralPath $editor)) { throw "Missing editor: $editor" }
$OutputRoot = [IO.Path]::GetFullPath($OutputRoot)
$project = Join-Path $OutputRoot 'SeaCheck'
if (Test-Path -LiteralPath $project) { throw 'Choose a new output folder to keep prior checks intact.' }
[void][IO.Directory]::CreateDirectory((Join-Path $project 'Content'))
[void][IO.Directory]::CreateDirectory((Join-Path $project 'Config'))
$uproject = Join-Path $project 'SeaCheck.uproject'
$ini = Join-Path $project 'Config/DefaultEngine.ini'
$script = Join-Path $project 'check.py'
$utf8 = [Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllText($uproject, @'
{
  "FileVersion": 3,
  "EngineAssociation": "5.6",
  "Category": "Games",
  "Description": "Standalone art check",
  "Plugins": [
    {"Name": "PythonScriptPlugin", "Enabled": true, "TargetAllowList": ["Editor"]},
    {"Name": "EditorScriptingUtilities", "Enabled": true, "TargetAllowList": ["Editor"]}
  ]
}
'@, $utf8)
[IO.File]::WriteAllText($ini, @'
[/Script/EngineSettings.GameMapsSettings]
EditorStartupMap=/Engine/Maps/Entry
GameDefaultMap=/Engine/Maps/Entry

[/Script/Engine.RendererSettings]
r.DefaultFeature.AutoExposure=False
r.DefaultFeature.MotionBlur=False
r.DynamicGlobalIlluminationMethod=0
r.ReflectionMethod=0
r.Shadow.Virtual.Enable=0
r.Nanite.ProjectEnabled=False
r.RayTracing=False
r.AllowStaticLighting=True
'@, $utf8)
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'ue_check.py') -Destination $script
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Joinery.fbx') -Destination $OutputRoot
$oldIn = $env:UE_SEA_INPUT
$oldOut = $env:UE_SEA_OUTPUT
try {
    $env:UE_SEA_INPUT = $OutputRoot
    $env:UE_SEA_OUTPUT = $OutputRoot
    & $editor $uproject -run=pythonscript "-script=$script" -Unattended -NoP4 -NoSound -NoSplash -NoAnalytics -NoLogTimes -NoCrashDialog -NoLiveCoding -RenderOffscreen -NoLoadingScreen -AllowCommandletRendering -d3d11 "-abslog=$OutputRoot/check.log"
    if ($LASTEXITCODE -ne 0) { throw "Engine exited with code $LASTEXITCODE. Check $OutputRoot/check.log." }
    foreach ($name in 'engine-import.json','UEProof.png','UEJoinery.png') {
        $path = Join-Path $OutputRoot $name
        if ((Get-Item -LiteralPath $path).Length -eq 0) { throw "Empty output $path" }
    }
    Write-Output "Inspection complete: $OutputRoot"
} finally {
    $env:UE_SEA_INPUT = $oldIn
    $env:UE_SEA_OUTPUT = $oldOut
}
